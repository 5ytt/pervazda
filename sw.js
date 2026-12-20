// Ağ öncelikli önbellek: çevrimdışıyken son sürüm açılır.
const CACHE = 'sakinsular-v2';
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
