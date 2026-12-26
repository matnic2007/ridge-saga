// Newest version when online, the last saved copy when offline. Saved progress lives in localStorage, not here.
const CACHE = 'ridge-saga-2', FILES = ['./', 'style.css', 'app.js', 'world.js', 'hero.js', 'body.js', 'moves.js', 'game.js', 'sound.js', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ridge-saga') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const mine = new URL(e.request.url).origin === location.origin;
  e.respondWith(caches.open(CACHE).then(async c => {
    try {
      const r = await fetch(e.request, mine && e.request.mode !== 'navigate' ? { cache: 'no-cache' } : undefined);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone()));
      return r;
    } catch { return await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }) || Response.error(); }
  }));
});
