// Newest version when online, the last saved copy when offline. Saved progress lives in localStorage, not here.
const CACHE = 'ridge-saga', FILES = ['./', 'style.css', 'game.js', 'art.js', 'figure.js', 'app.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try {
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone()));
      return r;
    } catch { return await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }) || Response.error(); }
  }));
});
