const CACHE = 'sera-hasat-takip-v30';
const FILES = ['./', 'index.html', 'app.js', 'seed.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const appFiles = new Map(FILES.map(file => {
  const url = new URL(file, self.location.href);
  return [url.pathname, new Request(url.href, {method: 'GET'})];
}));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sera-hasat-takip-')).map(k => caches.delete(k))))); self.clients.claim(); });
// Önce ağ, olmazsa önbellek: güncellemeler hemen gelir, internet yokken de açılır.
self.addEventListener('fetch', e => {
  // Yalnızca uygulama paketindeki yollar; aynı origin'deki diğer API'ler ve dış köprü istekleri ağda kalır.
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const cacheRequest = appFiles.get(url.pathname);
  if (!cacheRequest) return;
  e.respondWith(fetch(e.request).then(async r => {
    if (r.ok) {
      try { const c = await caches.open(CACHE); await c.put(cacheRequest, r.clone()); } catch (err) { /* Kota/disk hatası ağ yanıtını etkilemez. */ }
    }
    return r;
  }).catch(async () => {
    try { const c = await caches.open(CACHE); const r = await c.match(cacheRequest); if (r) return r; } catch (err) {}
    return Response.error();
  }));
});
