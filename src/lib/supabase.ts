import type { Diagnosis } from './types.ts';
import { RemoteError, type Remote } from './sync.ts';

export interface SupabaseConfig { url: string; anonKey: string }
export interface KeyValue { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
interface Session { access_token: string; refresh_token: string; expires_at: number }

/** Rechaza claves secretas: en el navegador solo debe usarse la clave pública. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  try {
    const payload = key.split('.')[1];
    if (!payload) return false;
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role';
  } catch { return false; }
}

export const toRow = (d: Diagnosis) => ({
  id: d.id, device_type: d.deviceType, brand: d.brand, model: d.model, problem_id: d.problemId,
  answers: d.answers, causes: d.causes, alerts: d.alerts, resolved: d.resolved,
  created_at: d.createdAt, updated_at: d.updatedAt,
});

export const fromRow = (r: any): Diagnosis => ({
  id: r.id, deviceType: r.device_type, brand: r.brand, model: r.model, problemId: r.problem_id,
  answers: r.answers, causes: r.causes, alerts: r.alerts, resolved: r.resolved,
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
  deleted: false, syncStatus: 'synced',
});

/**
 * Cliente mínimo de Supabase por su API REST:
 * autenticación anónima (Auth) y tabla "diagnoses" (PostgREST) protegida con RLS.
 */
export function supabaseRemote(config: SupabaseConfig, storage: KeyValue, fetcher: typeof fetch = (...a) => fetch(...a)): Remote {
  const base = config.url.replace(/\/+$/, '');
  const SESSION_KEY = `techcare.session.${base}`;

  async function request(path: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await fetcher(base + path, { ...init, signal: controller.signal });
    } catch {
      throw new RemoteError('No se pudo contactar al servidor', true);
    } finally { clearTimeout(timer); }
  }

  const readSession = (): Session | null => {
    try { return JSON.parse(storage.getItem(SESSION_KEY) ?? 'null'); } catch { return null; }
  };

  async function auth(path: string, body: unknown): Promise<Response> {
    return request(path, { method: 'POST', headers: { apikey: config.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }

  async function saveSession(res: Response): Promise<string> {
    const data = await res.json();
    if (!data.access_token) throw new RemoteError('Supabase no devolvió una sesión', true);
    const session: Session = {
      access_token: data.access_token, refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    };
    storage.setItem(SESSION_KEY, JSON.stringify(session));
    return session.access_token;
  }

  async function token(forceRefresh = false): Promise<string> {
    const s = readSession();
    if (s && !forceRefresh && s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    if (s?.refresh_token) {
      const res = await auth('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token });
      if (res.ok) return saveSession(res);
      // Solo se descarta la sesión si el servidor la declara inválida.
      if (![400, 401, 403].includes(res.status)) throw new RemoteError(`No se pudo renovar la sesión (${res.status})`, true);
      storage.removeItem(SESSION_KEY);
    }
    const res = await auth('/auth/v1/signup', { data: {} });
    if (!res.ok) throw new RemoteError(`No se pudo iniciar sesión anónima (${res.status}). Revisa que esté activada en Supabase.`, true);
    return saveSession(res);
  }

  async function rest(path: string, init: RequestInit, retry = true): Promise<Response> {
    const access = await token();
    const res = await request(`/rest/v1/${path}`, {
      ...init,
      headers: { apikey: config.anonKey, Authorization: `Bearer ${access}`, 'Content-Type': 'application/json', ...init.headers },
    });
    if (res.status === 401 && retry) { await token(true); return rest(path, init, false); }
    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      // 400, 409 y 422 son errores de un registro concreto; el resto afecta a toda la sincronización.
      throw new RemoteError(detail.message ?? `Error ${res.status} del servidor`, ![400, 409, 422].includes(res.status));
    }
    return res;
  }

  return {
    async upsert(item) {
      await rest('diagnoses?on_conflict=user_id,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(toRow(item)),
      });
    },
    async remove(id) { await rest(`diagnoses?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); },
    async list() {
      const res = await rest('diagnoses?select=*&order=created_at.desc&limit=200', { method: 'GET' });
      return ((await res.json()) as unknown[]).map(fromRow);
    },
  };
}
