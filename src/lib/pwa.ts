/** Registro del Service Worker, actualización e instalación de la PWA. */
interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

export interface PwaState {
  canInstall: boolean;
  installed: boolean;
  updateReady: boolean;
  offlineReady: boolean;
  supported: boolean;
  error: string;
}

const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
let state: PwaState = { canInstall: false, installed: standalone(), updateReady: false, offlineReady: false, supported: 'serviceWorker' in navigator, error: '' };
let prompt: InstallPrompt | null = null;
let registration: ServiceWorkerRegistration | undefined;
let updateRequested = false;
const listeners = new Set<() => void>();
const set = (patch: Partial<PwaState>) => { state = { ...state, ...patch }; listeners.forEach((fn) => fn()); };

export const getPwaState = () => state;
export function subscribePwa(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e as InstallPrompt; set({ canInstall: true }); });
window.addEventListener('appinstalled', () => { prompt = null; set({ canInstall: false, installed: true }); });

export async function install() {
  if (!prompt) return;
  const current = prompt; prompt = null; set({ canInstall: false });
  await current.prompt();
  await current.userChoice;
}

export async function registerServiceWorker(onSyncRequest: () => void) {
  if (!state.supported) return;
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Solo se recarga al actualizar, no en la primera instalación.
    if ((hadController || updateRequested) && !reloading) { reloading = true; location.reload(); }
  });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'SYNC_REQUEST') onSyncRequest(); });
  try {
    registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const reg = registration;
    if (reg.waiting && navigator.serviceWorker.controller) set({ updateReady: true });
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) set({ updateReady: true });
      });
    });
    await navigator.serviceWorker.ready;
    set({ offlineReady: true });
    setInterval(() => { if (navigator.onLine) void reg.update().catch(() => {}); }, 60 * 60 * 1000);
  } catch (e) {
    set({ error: e instanceof Error ? e.message : String(e) });
  }
}

export function applyUpdate() {
  updateRequested = true;
  registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}
export async function checkForUpdate() { await registration?.update(); }
