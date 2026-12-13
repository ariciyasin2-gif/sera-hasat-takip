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
    window.api = { save, done, restoreState, get state(){return S}, get ready(){return ready} };
  `);

async function boot({ raw = JSON.stringify(state('local')), store = new Map([[key, raw]]),
                      fail = '', cloud = false } = {}) {
  const nodes = {}, notices = [], writes = [], downloads = [];
  const node = () => ({ classList: { add: noop, remove: noop, toggle: noop }, style: {},
    append: noop, remove: noop, setAttribute: noop, addEventListener: noop, querySelector: node });
  const document = {
    querySelector: q => q === '.toast' || q === '.dlg' ? null : nodes[q] ??= node(),
    querySelectorAll: () => [], createElement: node, addEventListener: noop,
    body: { append: t => notices.push(t.innerHTML) }
  };
  let listen;
  const db = {
    doc: p => ({
      onSnapshot: fn => { if (p === 'state/main') listen = fn; },
      set: async data => writes.push({ p, data })
    }),
    collection: () => ({ onSnapshot: noop })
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
    Blob, URL: { createObjectURL(blob) { downloads.push(blob); return 'blob:test'; } },
    setTimeout: noop, clearTimeout: noop, setInterval: noop, addEventListener: noop },
    { filename: 'app.js' });
  await tick();
  return {
    api: window.api, store, nodes, notices, writes, downloads,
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
