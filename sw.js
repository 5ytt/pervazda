// Ağ öncelikli önbellek: çevrimdışıyken son sürüm açılır.
const CACHE = 'sakinsular-v5';
// İlk ziyarette tüm dosyaları önbelleğe al: internet olmadan da açılsın.
const FILES = ["./","index.html","manifest.webmanifest","icon.svg","icon-180.png","icon-192.png","icon-512.png","css/style.css","js/ambience.js","js/audio.js","js/books.js","js/data.js","js/decor.js","js/fish.js","js/focus.js","js/game.js","js/games.js","js/main.js","js/music.js","js/netradio.js","js/power.js","js/quotes.js","js/room.js","js/scenes.js","js/seasonal.js","js/settings.js","js/tank.js","js/tour.js","js/ui.js","js/util.js","js/weather.js"];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // yalnızca kendi dosyalarımız: radyo yayınları ve hava API'si doğrudan ağdan
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (e.request.headers.has('range')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});

// Bildirime dokununca uygulamayı öne getir; düğmeler sayacı yönetir.
self.addEventListener('notificationclick', (e) => {
  const act = e.action;
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = list[0];
    if (act === 'toggle' || act === 'skip') {
      if (c) c.postMessage({ type: act === 'toggle' ? 'focus-toggle' : 'focus-skip' });
      else await self.clients.openWindow('./');
      return;
    }
    if (c) return c.focus();
    return self.clients.openWindow('./');
  })());
});
