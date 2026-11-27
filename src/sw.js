/* Service Worker de TechCare.
 * scripts/build.mjs reemplaza __VERSION__ y __PRECACHE__ al compilar.
 *
 * Estrategias de caché:
 *  - Archivos de la app (shell): precarga + "cache first".
 *  - config.js: "network first" (permite cambiar la configuración sin recompilar).
 *  - APIs externas: "network first" con copia de respaldo.
 *  - version.json y Supabase: solo red (nunca se cachean).
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const SCOPE_ID = self.registration.scope;
const SHELL = `techcare-shell-${VERSION}`;
const API = 'techcare-api-v1';
const API_HOSTS = ['api.open-meteo.com', 'geocoding-api.open-meteo.com', 'es.wikipedia.org'];
const API_LIMIT = 40;

const absolute = (path) => new URL(path, SCOPE_ID).href;

self.addEventListener('install', (event) => {
  // "reload" evita precargar archivos antiguos desde la caché HTTP.
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(PRECACHE.map((p) => new Request(absolute(p), { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('techcare-shell-') && n !== SHELL).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// La nueva versión solo se activa cuando el usuario pulsa "Actualizar".
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// Background Sync: pide a las ventanas abiertas que envíen lo pendiente.
self.addEventListener('sync', (event) => {
  if (event.tag !== 'techcare-sync') return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((list) => list.forEach((c) => c.postMessage({ type: 'SYNC_REQUEST' }))),
  );
});

async function shellMatch(request) {
  const cache = await caches.open(SHELL);
  return cache.match(request, { ignoreSearch: true, ignoreVary: true });
}

async function cacheFirst(request) {
  return (await shellMatch(request)) ?? fetch(request);
}

async function configFirstFromNetwork(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok) (await caches.open(SHELL)).put(absolute('config.js'), response.clone());
    return response;
  } catch {
    return (await shellMatch(request)) ?? Response.error();
  }
}

async function apiNetworkFirst(request) {
  const cache = await caches.open(API);
  try {
    const response = await fetch(request);
    if (response.ok) {
      const headers = new Headers(response.headers);
      headers.set('x-techcare-saved', new Date().toISOString());
      const copy = response.clone();
      await cache.put(request, new Response(await copy.blob(), { status: copy.status, headers }));
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - API_LIMIT)).map((k) => cache.delete(k)));
      return response;
    }
    return (await cache.match(request)) ?? response;
  } catch {
    return (await cache.match(request)) ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (API_HOSTS.includes(url.hostname)) { event.respondWith(apiNetworkFirst(request)); return; }
  if (url.origin !== self.location.origin || !url.href.startsWith(SCOPE_ID)) return;
  // Se usa pathname: ni la consulta (?x) ni el fragmento (#/ruta) forman parte del archivo.
  const path = url.pathname.slice(new URL(SCOPE_ID).pathname.length);

  if (path === 'version.json' || path.startsWith('rest/') || path.startsWith('auth/')) return;
  if (path === 'config.js') { event.respondWith(configFirstFromNetwork(request)); return; }
  if (request.mode === 'navigate' && (path === '' || path === 'index.html')) {
    event.respondWith(cacheFirst(new Request(absolute('index.html'))));
    return;
  }
  event.respondWith(cacheFirst(request));
});
