const CACHE = 'sera-hasat-takip-v36';
const FILES = ['./', 'index.html', 'app.js', 'seed.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const appFiles = new Map(FILES.map(file => {
  const url = new URL(file, self.location.href);
  return [url.pathname, new Request(url.href, {method: 'GET'})];
}));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sera-hasat-takip-')).map(k => caches.delete(k))))); self.clients.claim(); });
// Önce ağ, olmazsa önbellek. Ağ 4 saniyede cevap vermezse kayıtlı kopya açılır; yeni sürüm arkadan inip sonraki açılışta gelir.
const BEKLE = 4000;
self.addEventListener('fetch', e => {
  // Yalnızca uygulama paketindeki yollar; aynı origin'deki diğer API'ler ve dış köprü istekleri ağda kalır.
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const cacheRequest = appFiles.get(url.pathname);
  if (!cacheRequest) return;
  const cached = async () => { try { const c = await caches.open(CACHE); return await c.match(cacheRequest); } catch (err) { return undefined; } };
  const net = fetch(e.request).then(async r => {
    /* Sunucu geçici hata verirse (404, 503) hata sayfası yerine telefondaki kopya açılır. */
    if (!r.ok) return await cached() || r;
    try { const copy = r.clone(), c = await caches.open(CACHE); await c.put(cacheRequest, copy); } catch (err) { /* Kota/disk hatası ağ yanıtını etkilemez. */ }
    return r;
  });
  if (e.waitUntil) e.waitUntil(net.then(() => {}, () => {}));
  let timer;
  const slow = new Promise(resolve => { timer = setTimeout(async () => { const r = await cached(); if (r) resolve(r); }, BEKLE); });
  e.respondWith(Promise.race([net, slow]).catch(async () => await cached() || Response.error()).finally(() => clearTimeout(timer)));
});
