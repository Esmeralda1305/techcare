import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Diagnosis } from '../lib/types.ts';
import { getSyncState, listDiagnoses, store, subscribe } from '../lib/app.ts';
import { getPwaState, subscribePwa } from '../lib/pwa.ts';

export const useSyncState = () => useSyncExternalStore(subscribe, getSyncState);
export const usePwa = () => useSyncExternalStore(subscribePwa, getPwaState);

/** Ruta basada en "#/", compatible con cualquier hosting estático y sin conexión. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    (fn) => { addEventListener('hashchange', fn); return () => removeEventListener('hashchange', fn); },
    () => location.hash,
  );
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean);
}

/**
 * navigator.onLine solo indica si hay red local, por eso además se pide
 * version.json (que el Service Worker nunca cachea) para comprobar internet.
 */
export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    let active = true;
    let next: ReturnType<typeof setTimeout>;
    const report = (value: boolean) => {
      if (!active) return;
      setOnline(value);
      clearTimeout(next);
      // Sin conexión se vuelve a comprobar más seguido para recuperarse rápido.
      next = setTimeout(probe, value ? 20000 : 4000);
    };
    const probe = async () => {
      if (!navigator.onLine) return report(false);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
        report(res.ok);
      } catch { report(false); }
      finally { clearTimeout(timer); }
    };
    const offline = () => report(false);
    addEventListener('online', probe);
    addEventListener('offline', offline);
    void probe();
    return () => { active = false; clearTimeout(next); removeEventListener('online', probe); removeEventListener('offline', offline); };
  }, []);
  return online;
}

export function useDiagnoses() {
  const [items, setItems] = useState<Diagnosis[] | null>(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setItems(await listDiagnoses());
      setPending((await store.all()).filter((d) => d.syncStatus !== 'synced').length);
    } catch { setError('No se pudo abrir el almacenamiento local del navegador.'); setItems([]); }
  }, []);
  useEffect(() => { void load(); return subscribe(() => void load()); }, [load]);
  return { items, pending, error };
}
