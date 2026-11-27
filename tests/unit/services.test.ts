import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromRow, isSecretKey, supabaseRemote, toRow } from '../../src/lib/supabase.ts';
import { RemoteError } from '../../src/lib/sync.ts';
import { getArticle, getWeather, DEFAULT_CITY, weatherAdvice } from '../../src/lib/api.ts';
import type { Diagnosis } from '../../src/lib/types.ts';

const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.firma`;
const sample: Diagnosis = {
  id: 'a', deviceType: 'tablet', brand: 'Apple', model: 'iPad', problemId: 'sonido', answers: { a: 'b' }, causes: [], alerts: [], resolved: false,
  createdAt: '2026-03-01T10:00:00.000Z', updatedAt: '2026-03-01T10:00:00.000Z', deleted: false, syncStatus: 'synced',
};
const storage = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test('detecta claves secretas y acepta las públicas', () => {
  assert.ok(isSecretKey('sb_secret_abc'));
  assert.ok(isSecretKey(jwt('service_role')));
  assert.ok(!isSecretKey(jwt('anon')));
  assert.ok(!isSecretKey('sb_publishable_abc'));
});

test('conversión local <-> fila de la base de datos', () => {
  assert.deepEqual(fromRow(toRow(sample)), sample);
});

test('crea sesión anónima una sola vez y envía el token', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const remote = supabaseRemote({ url: 'https://x.supabase.co/', anonKey: 'pk' }, storage(), (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return url.includes('/auth/') ? json({ access_token: 't1', refresh_token: 'r1', expires_in: 3600 }) : new Response(null, { status: 201 });
  }) as typeof fetch);
  await remote.upsert(sample);
  await remote.upsert(sample);
  assert.equal(calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length, 1);
  assert.equal((calls[1]!.init.headers as Record<string, string>).Authorization, 'Bearer t1');
  assert.match(calls[1]!.url, /on_conflict=user_id,id/);
});

test('si el servidor falla al renovar, conserva la sesión (no crea otra cuenta)', async () => {
  const s = storage();
  s.setItem('techcare.session.https://x.supabase.co', JSON.stringify({ access_token: 'viejo', refresh_token: 'r', expires_at: 0 }));
  const urls: string[] = [];
  const remote = supabaseRemote({ url: 'https://x.supabase.co', anonKey: 'pk' }, s, (async (url: string) => { urls.push(url); return json({}, 503); }) as typeof fetch);
  await assert.rejects(remote.list(), RemoteError);
  assert.ok(!urls.some((u) => u.endsWith('/signup')));
  assert.ok(s.getItem('techcare.session.https://x.supabase.co'));
});

test('clasifica errores: 400 afecta un registro, 500 detiene todo', async () => {
  for (const [status, fatal] of [[400, false], [500, true]] as const) {
    const remote = supabaseRemote({ url: 'https://x.supabase.co', anonKey: 'pk' }, storage(), (async (url: string) =>
      url.includes('/auth/') ? json({ access_token: 't', refresh_token: 'r' }) : json({ message: 'x' }, status)) as typeof fetch);
    await assert.rejects(remote.upsert(sample), (e: RemoteError) => e.fatal === fatal);
  }
});

test('APIs: interpreta la respuesta y marca datos de caché', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ current: { temperature_2m: 31, relative_humidity_2m: 80 } }), { headers: { 'x-techcare-saved': '2026-01-01T00:00:00Z' } }));
  const w = await getWeather(DEFAULT_CITY);
  assert.deepEqual(w.data, { temperature: 31, humidity: 80 });
  assert.equal(w.savedAt, '2026-01-01T00:00:00Z');
  assert.equal(weatherAdvice(w.data).length, 2);
});

test('APIs: errores comprensibles', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('network'); });
  await assert.rejects(getArticle('Wifi'), /No hay conexión/);
});
