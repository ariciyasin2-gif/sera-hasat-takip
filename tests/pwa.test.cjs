const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

async function boot({fetcher = async () => new Response('network'), cached = new Map(), putFails = false, slowNow = false} = {}) {
  const listeners = {}, puts = [], matches = [];
  const cache = {
    async put(req, res) { puts.push(req.url); if (putFails) throw Error('QuotaExceededError'); cached.set(req.url, res); },
    async match(req) { matches.push(req.url); return cached.get(req.url) || null; },
    async addAll() {}
  };
  const self = {location: new URL('https://app.test/sera/sw.js'), addEventListener: (n, fn) => listeners[n] = fn,
    skipWaiting() {}, clients: {claim() {}}};
  const caches = {open: async () => cache, keys: async () => [], delete: async () => true};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), {self, caches, fetch: fetcher, URL, Request, Response, Promise, setTimeout: slowNow ? fn => setTimeout(fn, 5) : setTimeout, clearTimeout});
  return {async request(url, method = 'GET') {
    const e = {request: new Request(url, {method}), respondWith(p) { this.response = p; }};
    listeners.fetch(e);
    return {handled: !!e.response, response: e.response ? await e.response : null};
  }, puts, matches, cached};
}

test('Yalnızca FILES yolları işlenir; dış köprü ve uygulama dışı aynı-origin GET ağda kalır', async () => {
  const b = await boot();
  assert.equal((await b.request('https://app.test/sera/api/data')).handled, false);
  assert.equal((await b.request('https://other.test/exec')).handled, false);
  assert.equal((await b.request('https://app.test/sera/app.js', 'POST')).handled, false);
});

test('Query string ile alınan uygulama dosyası kanonik URL ile cache edilir ve çevrimdışı bulunur', async () => {
  const b = await boot({fetcher: async () => new Response('fresh app')});
  const first = await b.request('https://app.test/sera/app.js?v=25');
  assert.equal(await first.response.text(), 'fresh app');
  assert.deepEqual(b.puts, ['https://app.test/sera/app.js']);
  const offline = await boot({fetcher: async () => { throw Error('offline'); }, cached: b.cached});
  const second = await offline.request('https://app.test/sera/app.js?other=1');
  assert.equal(await second.response.text(), 'fresh app');
  assert.deepEqual(offline.matches, ['https://app.test/sera/app.js']);
});

test('Cache kota hatası başarılı ağ yanıtını bozmaz', async () => {
  const b = await boot({putFails: true, fetcher: async () => new Response('still available')});
  const r = await b.request('https://app.test/sera/seed.js?ver=1');
  assert.equal(await r.response.text(), 'still available');
  assert.deepEqual(b.puts, ['https://app.test/sera/seed.js']);
});

test('Ağ ve önbellek yoksa HTML fallback yerine hata yanıtı verir', async () => {
  const b = await boot({fetcher: async () => { throw Error('offline'); }});
  const r = await b.request('https://app.test/sera/app.js');
  assert.equal(r.response.type, 'error');
  assert.deepEqual(b.matches, ['https://app.test/sera/app.js']);
});

test('Ağ cevap vermeden beklerse kayıtlı kopya açılır; kopya yoksa ağ beklenir', async () => {
  const u = 'https://app.test/sera/app.js';
  const b = await boot({slowNow: true, fetcher: () => new Promise(() => {}), cached: new Map([[u, new Response('kayıtlı')]])});
  assert.equal(await (await b.request(u)).response.text(), 'kayıtlı');
  const c = await boot({slowNow: true, fetcher: () => new Promise(r => setTimeout(() => r(new Response('geç ağ')), 40))});
  assert.equal(await (await c.request(u)).response.text(), 'geç ağ');
});

test('Sunucu 503 ya da 404 verirse telefondaki kopya açılır, kopya bozulmaz', async () => {
  const u = 'https://app.test/sera/app.js';
  for (const status of [503, 404]) {
    const b = await boot({fetcher: async () => new Response('hata', {status}), cached: new Map([[u, new Response('kayıtlı')]])});
    assert.equal(await (await b.request(u)).response.text(), 'kayıtlı'); assert.deepEqual(b.puts, []);
  }
  assert.equal((await (await boot({fetcher: async () => new Response('x', {status: 503})})).request(u)).response.status, 503);
});
