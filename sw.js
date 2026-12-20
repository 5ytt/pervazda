// Ağ öncelikli önbellek: çevrimdışıyken son sürüm açılır.
const CACHE = 'sakinsular-v4';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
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
      .catch(() => caches.match(e.request))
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
