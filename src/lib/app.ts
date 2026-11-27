/** Une el almacenamiento local, la base remota y la interfaz. */
import type { Diagnosis } from './types.ts';
import { indexedDbStore } from './store.ts';
import { synchronize, type SyncReport } from './sync.ts';
import { isSecretKey, supabaseRemote } from './supabase.ts';

declare global { interface Window { TECHCARE_CONFIG?: { supabaseUrl?: string; supabaseAnonKey?: string } } }

export const store = indexedDbStore();

const cfg = window.TECHCARE_CONFIG ?? {};
export const configError = cfg.supabaseAnonKey && isSecretKey(cfg.supabaseAnonKey)
  ? 'config.js contiene una clave secreta. Usa la clave pública (anon o publishable).' : '';
export const remote = cfg.supabaseUrl && cfg.supabaseAnonKey && !configError
  ? supabaseRemote({ url: cfg.supabaseUrl, anonKey: cfg.supabaseAnonKey }, localStorage) : null;

export interface SyncState { running: boolean; lastAt: string | null; lastError: string }
let state: SyncState = { running: false, lastAt: localStorage.getItem('techcare.lastSync'), lastError: '' };
const listeners = new Set<() => void>();
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('techcare') : null;

export const getSyncState = () => state;
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
const emit = () => listeners.forEach((fn) => fn());
function changed() { emit(); channel?.postMessage('changed'); }
channel?.addEventListener('message', emit);

let queued = false;
export async function syncNow(): Promise<void> {
  if (!remote || !navigator.onLine) return;
  if (state.running) { queued = true; return; }
  state = { ...state, running: true }; emit();
  let report: SyncReport;
  try {
    const job = () => synchronize(store, remote);
    // Web Locks evita que dos pestañas sincronicen a la vez.
    report = navigator.locks ? await navigator.locks.request('techcare-sync', job) : await job();
  } catch (e) {
    report = { uploaded: 0, deleted: 0, downloaded: 0, failed: 0, error: e instanceof Error ? e.message : String(e) };
  }
  const error = report.error ?? (report.failed ? `${report.failed} registro(s) fueron rechazados por el servidor` : '');
  const lastAt = error ? state.lastAt : new Date().toISOString();
  if (!error) localStorage.setItem('techcare.lastSync', lastAt!);
  state = { running: false, lastAt, lastError: error };
  changed();
  if (queued) { queued = false; await syncNow(); }
}

/** Pide Background Sync cuando el navegador lo soporta (Chrome y Edge). */
async function requestBackgroundSync() {
  try {
    const reg: any = await navigator.serviceWorker?.getRegistration();
    await reg?.sync?.register('techcare-sync');
  } catch { /* opcional: también se sincroniza con el evento "online" */ }
}

export async function listDiagnoses(): Promise<Diagnosis[]> {
  return (await store.all()).filter((d) => !d.deleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveDiagnosis(item: Diagnosis): Promise<void> {
  await store.put({ ...item, updatedAt: new Date().toISOString(), syncStatus: 'pending', syncError: undefined });
  changed();
  void requestBackgroundSync();
  void syncNow();
}

export async function deleteDiagnosis(item: Diagnosis): Promise<void> {
  // Sin base remota configurada no hay nada que avisar al servidor.
  if (!remote && item.syncStatus !== 'synced') { await store.remove(item.id); changed(); return; }
  await saveDiagnosis({ ...item, deleted: true });
}
