/* CCFS Phase 6: static shell only. No API, user data, auth tokens, or AI responses cached. */
const CACHE = '__CCFS_CACHE_NAME__';
const PRECACHE = __CCFS_PRECACHE__;
const STATIC = new Set(PRECACHE.map(x => new URL(x, self.location.origin).pathname));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)));
  // Deliberately do NOT skipWaiting: the client controls when updates activate.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('ccfs-shell-v6-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'CCFS_ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname === '/api') return;
  if (request.mode === 'navigate') {
    // Public, static HTML shell; no authenticated documents are stored by this worker.
    event.respondWith(fetch(request).catch(async () => (await caches.match('/index.html')) || Response.error()));
    return;
  }
  if (!STATIC.has(url.pathname)) return;
  event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
});
