// Çalıştırma: node --test tests/storage.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const key = 'seraTakip.v1', backups = 'seraTakip.yedekler';
const state = id => ({
  v: 1, active: 's1', seasons: [{ id: 's1', name: 'Test' }], settings: {},
  harvests: [{ id, season: 's1', date: '2026-01-01', kg: 1 }],
  payments: [], expenses: [], invoices: []
});
const noop = () => {};
const tick = () => new Promise(resolve => setImmediate(resolve));
// Gerçek uygulama koduna yalnızca VM içinde erişim sağla. Sayfa çizimi ve
// harici servisler yerine test ortamını kullan. Bildirimleri gerçek toast üretir.
const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8')
  .replace(/^render\(\);\s*$/m, `
    render = () => {};
    window.api = { resolveConflict, get clashes(){return clashes}, get lastCloud(){return lastCloud}, save, done, restoreState, merge3, driveBackup, bkSave, CNT, sameInv, importInvoice, known, get ayriList(){return ayri}, get state(){return S}, set state(v){S=v}, get ready(){return ready}, get conflict(){return conflict} };
  `);

async function boot({ raw = JSON.stringify(state('local')), store = new Map([[key, raw]]),
                      fail = '', cloud = false, withGet = false } = {}) {
  const nodes = {}, notices = [], writes = [], downloads = [];
  const node = () => ({ classList: { add: noop, remove: noop, toggle: noop }, style: {},
    append: noop, remove: noop, setAttribute: noop, addEventListener: noop, querySelector: node });
  const document = {
    querySelector: q => q === '.toast' || q === '.dlg' ? null : nodes[q] ??= node(),
    querySelectorAll: () => [], createElement: node, addEventListener: noop,
    body: { append: t => notices.push(t.innerHTML) }
  };
  let listen, ayriListen, dbFail = fail; const docs = new Map(), calls = [];
  const db = {
    doc: p => ({
      onSnapshot: fn => { if (p === 'state/main') listen = fn; },
      set: async data => { if (dbFail === 'db:' + p.split('/')[0]) throw new Error('yazılamadı'); writes.push({ p, data }); docs.set(p, JSON.parse(JSON.stringify(data))); },
      ...(withGet ? { get: async () => ({ exists: docs.has(p), data: () => JSON.parse(JSON.stringify(docs.get(p))) }) } : {})
    }),
    collection: n => ({ onSnapshot: fn => { if (n === 'ayri') ayriListen = fn; } }),
    callTool: async (srv, tool, args) => { calls.push({ tool, args }); return { payload: { id: 'x', files: [{ id: 'f' }] } }; }
  };
  const window = { SEED: state('seed'), addEventListener: noop };
  if (cloud) window.claude = { use: async () => db };
  const localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem(k, v) {
      if (k === fail) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
    removeItem: k => store.delete(k)
  };
  vm.runInNewContext(source, { window, document, localStorage, navigator: {}, location: {},
    Blob, crypto: require('node:crypto').webcrypto, URL: { createObjectURL(blob) { downloads.push(blob); return 'blob:test'; } },
    setTimeout: noop, clearTimeout: noop, setInterval: noop, addEventListener: noop },
    { filename: 'app.js' });
  await tick();
  return {
    api: window.api, store, nodes, notices, writes, downloads, docs, calls, failDb: x => { dbFail = x; }, ayri: list => ayriListen({ docs: list.map(x => ({ data: () => x })) }),
    status: () => nodes['#sync'].textContent,
    saved: () => JSON.parse(store.get(key)).harvests[0].id,
    async snapshot(data, metadata = {}) {
      assert.equal(typeof listen, 'function');
      await listen({ exists: !!data, data: () => data, metadata });
      await tick();
    }
  };
}

for (const raw of ['{broken', '{}', '', '{"seasons":[]}']) {
  test('Bozuk kayıt aynen korunur ve kurtarma ekranı açılır ' + JSON.stringify(raw), async () => {
    const b = await boot({ raw, cloud: true });
    assert.equal(b.store.get(key), raw);
    assert.match(b.nodes['#view'].innerHTML, /kurtarma/i);
    assert.equal(await b.downloads[0].text(), raw);
    assert.equal(b.api, undefined);
    assert.deepEqual(b.writes, []);
  });
}

test('Yalnızca kayıt yokken başlangıç verisi yazılır', async () => {
  const b = await boot({ store: new Map() });
  assert.equal(b.saved(), 'seed');
});

test('Kota hatası başarı bildirimi üretmez ve yedekleri silmez', async () => {
  const b = await boot({ fail: key });
  b.store.set(backups, '[{"id":"keep"}]');
  b.api.state.harvests[0].id = 'change';
  b.api.done('Kaydedildi');
  assert.equal(b.saved(), 'local');
  assert.equal(b.store.get(backups), '[{"id":"keep"}]');
  assert.match(b.status(), /kaydedilemedi/i);
  assert.doesNotMatch(b.notices.join(' '), /kaydedildi/i);
  assert.match(b.notices.join(' '), /kaydedilemedi/i);
});

test('Güvenlik yedeği başarısızsa bellekteki ve diskteki veriler değişmez', async () => {
  const b = await boot({ fail: backups });
  assert.equal(await b.api.restoreState(state('file'), 'Test', 'Yüklendi'), false);
  assert.equal(b.api.state.harvests[0].id, 'local');
  assert.equal(b.saved(), 'local');
  assert.doesNotMatch(b.notices.join(' '), /Yüklendi/);
});

test('Başarılı yükleme önce eski veriyi yedekler', async () => {
  const b = await boot();
  assert.equal(await b.api.restoreState(state('file'), 'Test', 'Yüklendi'), true);
  assert.equal(b.saved(), 'file');
  assert.equal(JSON.parse(b.store.get(backups))[0].state.harvests[0].id, 'local');
});

test('Yedek alındıktan sonra ana kayıt yazılamazsa önceki durum korunur', async () => {
  const b = await boot({ fail: key });
  assert.equal(await b.api.restoreState(state('file'), 'Test', 'Yüklendi'), false);
  assert.equal(b.api.state.harvests[0].id, 'local');
  assert.equal(b.saved(), 'local');
  assert.equal(JSON.parse(b.store.get(backups))[0].state.harvests[0].id, 'local');
});

test('Yedekleme sırasında değişen kayıt geri yüklemeyle ezilmez', async () => {
  const b = await boot();
  const result = b.api.restoreState(state('file'), 'Test', 'Yüklendi');
  b.api.state.harvests[0].id = 'new';
  b.api.save();
  assert.equal(await result, false);
  assert.equal(b.saved(), 'new');
  assert.equal(b.api.state.harvests[0].id, 'new');
});

test('Bulut verisi diske yazılamazsa yerel durum korunur ve eşitleme durur', async () => {
  const b = await boot({ cloud: true, fail: key });
  await b.snapshot(state('server'));
  assert.equal(b.api.ready, false);
  assert.equal(b.api.state.harvests[0].id, 'local');
  assert.equal(b.saved(), 'local');
  assert.deepEqual(b.writes, []);
});

test('Önbellek ve bekleyen bulut yazısı yok sayılır, sunucu verisi alınır', async () => {
  const b = await boot({ cloud: true });
  for (const metadata of [{ fromCache: true }, { hasPendingWrites: true }]) {
    await b.snapshot(state('old'), metadata);
    assert.equal(b.saved(), 'local');
    assert.equal(b.api.ready, false);
  }
  await b.snapshot(state('server'));
  assert.equal(b.saved(), 'server');
  assert.equal(JSON.parse(b.store.get(key + '.beforeSync')).state.harvests[0].id, 'local');
  assert.equal(b.api.ready, true);
});

test('İlk eşitleme yedeği yazılamazsa mevcut cihaz verisi korunur', async () => {
  const b = await boot({ cloud: true, fail: key + '.beforeSync' });
  await b.snapshot(state('server'));
  assert.equal(b.saved(), 'local');
  assert.equal(b.api.state.harvests[0].id, 'local');
  assert.equal(b.api.ready, false);
  assert.deepEqual(b.writes, []);
});

for (const reload of [false, true]) {
  test('Bekleyen yerel değişiklik çakışmada korunur' + (reload ? ' (yeniden açılış)' : ''), async () => {
    let b = await boot({ cloud: true });
    b.api.state.harvests[0].id = 'pending';
    b.api.save();
    assert.equal(b.saved(), 'pending');
    assert.deepEqual(b.writes, []);
    if (reload) b = await boot({ cloud: true, store: b.store });
    await b.snapshot(state('server'));
    assert.equal(b.saved(), 'pending');
    assert.equal(b.api.state.harvests[0].id, 'pending');
    assert.equal(b.api.ready, false);
    assert.match(b.status(), /çakış|farklı|uyuşm/i);
    assert.ok(!b.writes.some(w => w.p === 'state/main'));
  });
}

test('Yerel ve uzak kayıt eşitse bağlantı açılır, sonraki değişiklik gönderilir', async () => {
  const b = await boot({ cloud: true });
  b.api.save();
  await b.snapshot(JSON.parse(b.store.get(key)));
  assert.equal(b.api.ready, true);
  b.api.state.harvests[0].id = 'later';
  b.api.save();
  await tick();
  assert.equal(b.writes.filter(w => w.p === 'state/main').at(-1).data.harvests[0].id, 'later');
});

/* ---------- Kayıt bazlı eşitleme ---------- */
const two = (...ids) => ({ ...state(ids[0]), harvests: ids.map(id => ({ id, season: 's1', date: '2026-01-01', kg: 1 })) });
async function synced(opts = {}) {
  const b = await boot({ cloud: true, withGet: true, raw: JSON.stringify(two('h1')), ...opts });
  await b.snapshot(two('h1'));
  assert.equal(b.api.ready, true);
  return b;
}
const ids = x => x.harvests.map(h => h.id).sort().join(',');

test('İki cihazın farklı kayıtları birleşir, hiçbiri kaybolmaz', async () => {
  const b = await synced();
  b.failDb('db:state');                               // internet yok: gönderilemedi, bekliyor
  b.api.state.harvests.push({ id: 'h2', season: 's1', date: '2026-01-02', kg: 2 });
  b.api.save('Yerel'); await tick(); await tick();
  b.failDb('');
  b.docs.set('state/main', two('h1', 'h3'));
  await b.snapshot(two('h1', 'h3'));
  await tick(); await tick(); await tick();
  assert.equal(ids(b.api.state), 'h1,h2,h3');
  assert.equal(b.api.conflict, false);
  assert.equal(ids(b.writes.filter(w => w.p === 'state/main').at(-1).data), 'h1,h2,h3');
});

test('Aynı kayıt iki cihazda farklı değiştiyse birleştirilmez, eşitleme durur', async () => {
  const b = await synced();
  b.failDb('db:state');
  b.api.state.harvests[0].kg = 5;
  const n = b.writes.length;
  b.api.save(); await tick(); await tick();
  b.failDb('');
  const other = two('h1'); other.harvests[0].kg = 7; b.docs.set('state/main', other);
  await b.snapshot(other);
  assert.equal(b.api.conflict, true);
  assert.equal(b.api.state.harvests[0].kg, 5);
  assert.ok(!b.writes.slice(n).some(w => w.p === 'state/main'));
});

test('Yazmadan önce buluta bakılır, arada gelen başka cihaz kaydı ezilmez', async () => {
  const b = await synced();
  b.docs.set('state/main', two('h1', 'h3'));        // diğer cihaz yazdı, bildirim henüz gelmedi
  b.api.state.harvests.push({ id: 'h2', season: 's1', date: '2026-01-02', kg: 2 });
  b.api.save();
  await tick(); await tick(); await tick();
  assert.equal(ids(b.docs.get('state/main')), 'h1,h2,h3');
  assert.equal(ids(b.api.state), 'h1,h2,h3');
});

test('Bir cihazda silinen, diğerinde dokunulmayan kayıt silinmiş kalır', async () => {
  const b = await synced({ raw: JSON.stringify(two('h1', 'h2')) });
  await b.snapshot(two('h1', 'h2'));
  b.failDb('db:state');
  b.api.state.harvests = b.api.state.harvests.filter(h => h.id !== 'h2');
  b.api.save(); await tick(); await tick();
  b.failDb('');
  b.docs.set('state/main', two('h1', 'h2', 'h4'));
  await b.snapshot(two('h1', 'h2', 'h4'));
  await tick(); await tick(); await tick();
  assert.equal(ids(b.api.state), 'h1,h4');
});

test('Toplu silmede güvenlik yedeği alınamazsa bulut güncellenmez', async () => {
  const b = await synced({ raw: JSON.stringify(two('h1', 'h2', 'h3')), fail: 'db:backups' });
  await b.snapshot(two('h1', 'h2', 'h3'));
  const n = b.writes.length;
  b.api.state.harvests = [b.api.state.harvests[0]];
  b.api.save();
  await tick(); await tick();
  assert.ok(!b.writes.slice(n).some(w => w.p === 'state/main'));
  assert.match(b.status(), /yedeği alınamadı/i);
  assert.equal(b.api.state.harvests.length, 1);
});

test('Toplu silmede yedek doğrulanınca bulut güncellenir', async () => {
  const b = await synced({ raw: JSON.stringify(two('h1', 'h2', 'h3')) });
  await b.snapshot(two('h1', 'h2', 'h3'));
  b.api.state.harvests = [b.api.state.harvests[0]];
  b.api.save();
  await tick(); await tick(); await tick();
  const bk = b.writes.find(w => w.p.startsWith('backups/k'));
  assert.equal(bk.data.state.harvests.length, 3);
  assert.equal(b.writes.filter(w => w.p === 'state/main').at(-1).data.harvests.length, 1);
});

test('Drive yedeği ayrı alıcı faturaları yüklenmeden gönderilmez', async () => {
  const b = await synced();
  await b.api.driveBackup(true);
  assert.equal(b.calls.filter(c => c.tool === 'create_file').length, 0);
  assert.match(b.notices.join(' '), /yükleniyor/i);
  b.ayri([{ no: 'T1', lines: [], deductions: [] }]);
  await b.api.driveBackup(true);
  await tick(); await tick();
  const f = b.calls.find(c => c.tool === 'create_file' && c.args.textContent);
  assert.ok(f);
  assert.equal(JSON.parse(f.args.textContent).ayriFaturalar.length, 1);
});

/* ---------- 6-8 ---------- */
test('Sadece giden kasa ya da ikinci alıcı kaydı olan cihaz da yedeklenir', async () => {
  const b = await boot();
  const onlyShip = { ...state('x'), harvests: [], shipments: [{ id: 'g1', date: '2026-01-01', kasa: 10, to: 'ana' }] };
  const onlyAyri = { ...state('x'), harvests: [], ayriKayit: [{ no: 'T1', lines: [], deductions: [] }] };
  assert.equal(b.api.CNT(onlyShip), 1);
  assert.equal(b.api.CNT(onlyAyri), 1);
  assert.equal(await b.api.bkSave('g2026-01-01', onlyShip, 'Test'), 'g2026-01-01');
  assert.equal(await b.api.bkSave('g2026-01-02', onlyAyri, 'Test'), 'g2026-01-02');
  assert.equal(JSON.parse(b.store.get(backups)).length, 2);
});

test('Farklı firmaların aynı numaralı faturaları ayrı sayılır, aynı fatura tekrar eklenmez', async () => {
  const b = await boot();
  const inv = (vkn, uuid, no = 'ABC2026000000001') => ({ no, uuid, vkn, date: '2026-01-05', lines: [{ item: 'KABAK', qty: '10', price: '20', amount: '200' }], deductions: [], gross: '200', payable: '180' });
  assert.equal(b.api.sameInv(inv('111', 'u1'), inv('222', 'u2')), false);
  assert.equal(b.api.sameInv(inv('111', null), inv('222', null)), false);
  assert.equal(b.api.sameInv(inv('111', 'U1'), inv('111', 'u1')), true);
  assert.equal(b.api.sameInv(inv('111', null), inv('111', null)), true);
  assert.equal(b.api.importInvoice(inv('111', 'u1')), true);
  assert.equal(b.api.importInvoice(inv('222', 'u2')), true);
  assert.equal(b.api.importInvoice(inv('111', 'u1')), false);
  assert.equal(b.api.state.invoices.length, 2);
  assert.equal(b.api.known(inv('333', 'u3')), false);
  assert.equal(b.api.known(inv('222', 'u2')), true);
});

test('Güncellemede yalnızca uygulamanın kendi eski önbellekleri silinir', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  const on = {}, deleted = [];
  const keys = ['sera-hasat-takip-v1', 'sera-hasat-takip-v2', 'baska-uygulama-v3', 'workbox-precache'];
  const self = { addEventListener: (n, f) => on[n] = f, skipWaiting: noop, clients: { claim: noop }, location: { origin: 'https://x' } };
  const caches = { keys: async () => keys, delete: async k => { deleted.push(k); return true; }, open: async () => ({ addAll: async () => {} }) };
  vm.runInNewContext(src, { self, caches, fetch: noop, URL });
  const cur = src.match(/'(sera-hasat-takip-v\d+)'/)[1];
  keys.push(cur);
  let wait; on.activate({ waitUntil: p => wait = p });
  await wait;
  assert.deepEqual(deleted.sort(), ['sera-hasat-takip-v1', 'sera-hasat-takip-v2']);
});

test('Çakışmada yalnızca çakışan kayıt sorulur; çakışma sırasında girilen kayıt seçimden sonra buluta gider', async () => {
  const b = await synced();
  b.failDb('db:state');
  b.api.state.harvests[0].kg = 5;
  b.api.save(); await tick(); await tick();
  b.failDb('');
  const other = two('h1', 'h9'); other.harvests[0].kg = 7; b.docs.set('state/main', other);
  await b.snapshot(other);
  assert.equal(b.api.conflict, true);
  assert.equal(b.api.clashes.map(x => x.id).join(), 'harvests:h1');
  b.api.state.harvests.push({ id: 'h777', season: 's1', date: '2026-01-03', kg: 3 });
  b.api.save(); await tick(); await tick();
  assert.equal(b.api.conflict, true);
  const id = b.api.clashes[0].id;
  assert.equal(await b.api.resolveConflict({ [id]: 'mine' }, b.api.lastCloud, 'eski'), false); // ekran açıldıktan sonra değişen kayıt varsa uygulanmaz
  const canon = d => JSON.stringify(d, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
  assert.equal(await b.api.resolveConflict({ [id]: 'mine' }, b.api.lastCloud, canon(b.api.state)), true);
  await tick(); await tick(); await tick();
  assert.equal(b.api.conflict, false);
  assert.equal(ids(b.api.state), 'h1,h777,h9');
  assert.equal(b.api.state.harvests.find(h => h.id === 'h1').kg, 5);
  const cloud = b.docs.get('state/main');
  assert.equal(ids(cloud), 'h1,h777,h9');
  assert.equal(cloud.harvests.find(h => h.id === 'h1').kg, 5);
  assert.ok([...b.docs.keys()].some(k => k.startsWith('backups/cakisma-bulut-')));
});

test('Çakışmada buluttaki seçilirse o kayıt buluttaki gibi olur, diğer yeni kayıtlar kalır', async () => {
  const b = await synced();
  b.failDb('db:state');
  b.api.state.harvests[0].kg = 5;
  b.api.state.harvests.push({ id: 'h2', season: 's1', date: '2026-01-02', kg: 2 });
  b.api.save(); await tick(); await tick();
  b.failDb('');
  const other = two('h1'); other.harvests[0].kg = 7; b.docs.set('state/main', other);
  await b.snapshot(other);
  const canon = d => JSON.stringify(d, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
  assert.equal(await b.api.resolveConflict('theirs', b.api.lastCloud, canon(b.api.state)), true);
  await tick(); await tick(); await tick();
  assert.equal(b.api.state.harvests.find(h => h.id === 'h1').kg, 7);
  assert.equal(ids(b.docs.get('state/main')), 'h1,h2');
});

test('Art arda iki geri yüklemede ilk önceki hal de bulutta kalır', async () => {
  const b = await synced();
  await b.api.restoreState(two('h5'), 'Test 1', 'ok');
  await b.api.restoreState(two('h6'), 'Test 2', 'ok');
  const prev = [...b.docs.keys()].filter(k => k.startsWith('backups/onceki-'));
  assert.equal(prev.length, 2);
  assert.deepEqual(prev.map(k => ids(b.docs.get(k).state)).sort(), ['h1', 'h5']);
});
