// Newest version when online, the last saved copy when offline. Saved progress lives in localStorage, not here.
const CACHE = 'ridge-saga-17', FILES = ['./', 'style.css', 'app.js', 'world.js', 'hero.js', 'body.js', 'people.js', 'models/people.json', 'models/people.bin', 'models/skin0.jpg', 'models/skin1.jpg', 'models/eye-brown.jpg', 'models/eye-blue.jpg', 'models/short02.jpg', 'models/short03.jpg', 'models/short04.jpg', 'models/long01.jpg', 'models/bob01.jpg', 'models/braid01.jpg', 'models/ponytail01.jpg', 'models/brows.jpg', 'models/browsF.jpg', 'models/lashes.jpg', 'moves.js', 'motion.js', 'recorded.js', 'woods.js', 'music.js', 'music/camp.m4a', 'music/fight.m4a', 'music/boss.m4a', 'music/up.m4a', 'music/won.m4a', 'music/climb.m4a', 'story.js', 'scenery.js', 'lens.js', 'score.js', 'wolf.js', 'map.js', 'peaks.js', 'peaks-lines.js', 'base.js', 'build.js', 'homestead.js', 'game.js', 'sound.js', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'manifest.webmanifest', 'icon-192.png', ...'tunnel sulphur norquay cascade rundle victoria babel castle temple assiniboine'.split(' ').flatMap(k => ['a', 'm', 'b', 'c'].map(f => `peaks/${k}-${f}.jpg`))];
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
