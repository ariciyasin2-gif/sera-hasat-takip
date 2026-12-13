const CACHE = 'sera-hasat-takip-v21';
const FILES = ['./', 'index.html', 'app.js', 'seed.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sera-hasat-takip-')).map(k => caches.delete(k))))); self.clients.claim(); });
// Önce ağ, olmazsa önbellek: güncellemeler hemen gelir, internet yokken de açılır.
self.addEventListener('fetch', e => {
  // Sadece uygulamanın kendi dosyaları; Gmail köprüsü gibi dış adreslere karışılmaz.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
});
