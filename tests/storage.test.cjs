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
    window.v20 = {invoiceDocId, ui, submitH, calcH, resolveTab, tabMerge, cache, canonical, buildXlsx, anaCard, vMasraf, vAyri, matchAyriShips, ayarOku, remove, undoRemoved, deleteShip, collectPayment, undoCollected, restoreTrash, setAyri: ayriSet, set cloud(d){lastCloud=d}, get base(){return seenRaw},
      submitS, submitT, exportBackup, parse, vHasat,
      stubExcel(fn){buildXlsx=fn}, exportXlsx, kopruDrive, setFetch(fn){globalThis.fetch=fn}};
    { const al = f => { try { return f(); } catch (e) { return undefined; } };
      window.v26 = {lbkSave: al(() => lbkSave), lbkList: al(() => lbkList), harvestFromLines: al(() => harvestFromLines), invSeason: al(() => invSeason), csvCell: al(() => csvCell), haftalar: al(() => haftalar), gidisCard: al(() => gidisCard), aylikListe: al(() => aylikListe), vKurulum: al(() => vKurulum), submitP: al(() => submitP), submitE: al(() => submitE), submitS: al(() => submitS), ornekSil: al(() => ornekSil), matchAyriShips: al(() => matchAyriShips), canonical: al(() => canonical), resolveTab: al(() => resolveTab), hasadaBagla: al(() => hasadaBagla), yeniEkle: al(() => yeniEkle), ui: al(() => ui), taslakYeri: al(() => taslakYeri), lbkYaz: al(() => lbkYaz), dueBanner: al(() => dueBanner), TL: al(() => TL)}; }
    window.api = { resolveConflict, get clashes(){return clashes}, get lastCloud(){return lastCloud}, save, done, restoreState, merge3, driveBackup, bkSave, CNT, sameInv, importInvoice, known, get ayriList(){return ayri}, get state(){return S}, set state(v){S=v}, get ready(){return ready}, get conflict(){return conflict}, restoreMissing, waiting, fullBackup, verifiedBackup, linkShip, shipInvs, toOpenSeason, restoreProblem, ornekVeri, unShip, mergeSeasons, chkBanner, invKey, openSeason, kopruCheck, importInbox, ayarAlan, vSezon, kopruAnahtar, kopruKopyala, get gm(){return gm}, set inbox(v){inbox=v}, vTahsilat, otherShare, acikSatir, hasatAday, hasadaBagla, tabloyaEkle, faturaliAyni, checkInv, kontrol, bkBanner, exportBackup };
  `);

async function boot({ raw = JSON.stringify(state('local')), store = new Map([[key, raw]]),
                      fail = '', cloud = false, withGet = false, transactions = true, lease = null, now = () => Date.now() } = {}) {
  const events = {}, nodes = {}, notices = [], writes = [], downloads = [];
  const node = () => ({ classList: { add: noop, remove: noop, toggle: noop }, style: {},
    append: noop, remove: noop, setAttribute: noop, addEventListener(name, fn) { if (this.className === 'dlg') this[name] = fn; }, querySelector: node, querySelectorAll: () => [] });
  const document = {
    querySelector: q => q === '.toast' || q === '.dlg' || q === '#fa' ? null : nodes[q] ??= node(),
    querySelectorAll: () => [], createElement: node, addEventListener: noop,
    body: { append(t) {
      notices.push(t.innerHTML);
      if (t.className === 'dlg') {
        nodes.dialog = t;
        t.querySelector = q => nodes[q] ??= node();
        t.remove = () => { t.removed = true; };
      }
    } }
  };
  let listen, ayriListen, ayriError, dbFail = fail; const docs = new Map(), calls = [];
  const db = {
    ...(transactions ? { async runTransaction(fn) {
      for (let i = 0; i < 6; i++) {
        const before = docs.get('state/main');
        let staged;
        const result = await fn({
          get: async ref => ({ exists: !!before, data: () => structuredClone(before) }),
          set: (ref, value) => { staged = () => ref.set(value); }
        });
        if (docs.get('state/main') !== before) continue;
        if (staged) await staged();
        return result;
      }
      throw Error('Eşzamanlı yazma');
    }} : {}),
    doc: p => ({
      onSnapshot: fn => { if (p === 'state/main') listen = fn; },
      set: async data => { if (dbFail === 'db:' + p.split('/')[0]) throw new Error('yazılamadı'); writes.push({ p, data }); docs.set(p, JSON.parse(JSON.stringify(data))); },
      ...(withGet ? { get: async () => ({ exists: docs.has(p), data: () => JSON.parse(JSON.stringify(docs.get(p))) }) } : {}),
      ...(lease ? { acquire: async o => { calls.push({ tool: 'acquire', args: o, p }); const got = await lease(); return got && typeof got === 'object' ? got : { acquired: got }; } } : {})
    }),
    collection: n => ({ onSnapshot: (fn, err) => { if (n === 'ayri') { ayriListen = fn; ayriError = err; } } }),
    callTool: async (srv, tool, args) => { calls.push({ tool, args }); return { payload: { id: 'x', files: [{ id: 'f' }] } }; }
  };
  const window = { SEED: state('seed'), addEventListener: noop, confirm: () => true };
  if (cloud) window.claude = { use: async () => db };
  const localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem(k, v) {
      if (k === fail) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
    removeItem: k => store.delete(k)
  };
  class TestDate extends Date { static now() { return now(); } }
  vm.runInNewContext(source, { window, document, localStorage, navigator: {}, location: {}, Date: TestDate, btoa, TextEncoder, URLSearchParams,
    Blob, crypto: require('node:crypto').webcrypto, URL: { createObjectURL(blob) { downloads.push(blob); return 'blob:test'; } },
    setTimeout: noop, clearTimeout: noop, setInterval: noop, addEventListener: (k, fn) => { events[k] = fn; } },
    { filename: 'app.js' });
  await tick();
  return {
    api: window.api, store, nodes, notices, writes, downloads, docs, calls, failDb: x => { dbFail = x; }, ayri: list => ayriListen({ docs: list.map(x => ({ data: () => x })) }),
    status: () => nodes['#sync'].textContent, ayriError: () => ayriError(),
    v:window.v20, v26:window.v26, storageEvent: () => events.storage({key, newValue:store.get(key)}),
    saved: () => JSON.parse(store.get(key)).harvests[0].id,
    async snapshot(data, metadata = {}) {
      assert.equal(typeof listen, 'function');
      if (data && !metadata.fromCache && !metadata.hasPendingWrites) docs.set('state/main', structuredClone(data));
      await listen({ exists: !!data, data: () => data, metadata });
      await tick();
    }
  };
}

// Kararlı V24 (e6f0ff3). Köprü değişiklikleri, sıradan güncellemelerden ayrı incelenir.
test('V24 Gmail ve Drive köprüsü ile adres ve anahtar korumaları birebir aynı kalır', () => {
  const code = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8').replaceAll('\r', '');
  const blocks = [
    ['const KOPRU =', 'async function gmailCheck', 'c19d293a7d7447d471dfa6d7796ef1e64211f9dbff7014b72a7d8e8aeda6c725'],
    ['async function kopruDrive', 'function bkBanner()', '9a49449389722cca7c91301dd87c79982dee49e472e50aad6fda8c8f54b33cd0'],
    ['function preserveBridge', 'function restoreProblem', '2a3a41ce387045da833dfd6a793337d80b4f371dcd962581abeb4a84e038702c'],
    ['function bridgeChanged', 'const payShare', '16174ecc90b1386513608d2dae7dc6bfb9fb67a9e8a59e0e13f5aaefa4dbef78'],
    // Sürüm 25.7 ile aynı: fatura okuma, Gmail/Drive denetimi, köprü ayar kutuları ve adres/anahtar kaydetme kuralları
    ['const GM =', '/* Eski numara anahtarlı', '21e6b37bb9e1b60a8043e4db1921741415896311ecd3b4bac3150fa438f26d18'],
    ['async function gmailCheck', '(async () => {', 'aa2f9a81d6cc45b5cf1446c1129a41f291fd274d7854710bc9c52c4e3b6ff869'],
    ['async function driveBackup', 'async function kopruDrive', '2b958c6baadc3a6e993c58fd8d7bdcf490ecff1973426f85e79056d64d5bf12d'],
    ['  <label for="k-kopru">', 'function ayarOku', '8ee50686c380630ac56fdb2e9864a203edb05dc04a5299c9c96023eb8e0786b6'],
    ['  const kp = g(', 'function vKurulum', 'f77ff6587152d1a900e44ac69fd37e38945e5260c603f179bdaf85bd27fa3685']
  ];
  for (const [start, end, hash] of blocks) {
    const a = code.indexOf(start), b = code.indexOf(end, a);
    assert.ok(a >= 0 && b > a, start);
    assert.equal(require('node:crypto').createHash('sha256').update(code.slice(a,b)).digest('hex'), hash, start);
  }
});

test('İki sekme birleştirmesi mevcut köprüyü karşı tarafla değiştirmez', async () => {
  const raw = JSON.stringify({...state('local'), settings:{kopru:'https://script.google.com/macros/s/TEST/exec',kopruAnahtar:'TEST-KEY'}});
  const a = await boot({raw}), b = await boot({store:a.store});
  const other = JSON.parse(raw); other.settings = {};
  a.store.set(key, JSON.stringify(other)); b.storageEvent();
  assert.equal(b.api.state.settings.kopru, 'https://script.google.com/macros/s/TEST/exec');
  assert.match(b.status(), /köprüsü korunuyor/i);
});

test('Lease API yoksa kilitsiz bulut yazımı yapılmaz', async () => {
  const b = await synced({transactions:false, lease:null});
  b.api.state.harvests.push({id:'A',season:'s1',kg:1}); b.api.save(); await tick();
  assert.equal(ids(b.docs.get('state/main')), 'h1');
  assert.match(b.status(), /kilit API/i);
});

test('Claude kilidinin gerçek cevabıyla (bitiş tarih metni) yazılır; gecikerek tükenen kilit yazımı engeller', async () => {
  const real = await synced({transactions:false, lease:() => ({acquired:true,expiresAt:new Date(Date.now()+6000).toISOString(),holder:'x'})});
  real.api.state.harvests.push({id:'A',season:'s1',kg:1}); real.api.save(); for (let i = 0; i < 4; i++) await tick();
  assert.equal(ids(real.docs.get('state/main')), 'A,h1');
  let time = Date.now();
  const slow = await synced({transactions:false, now:() => time, lease:() => { time += 6100; return {acquired:true}; }});
  slow.api.state.harvests.push({id:'B',season:'s1',kg:1}); slow.api.save(); await tick();
  assert.equal(ids(slow.docs.get('state/main')), 'h1');
});

test('JSON ayriEksik uyarısı kayıt yüklemesini engeller', async () => {
  const b = await boot();
  assert.equal(await b.api.restoreState({...state('file'),ayriEksik:true},'test','Yüklendi'), false);
  assert.equal(b.saved(), 'local');
  assert.match(b.notices.join(' '), /eksik/i);
});

test('Bulut yedeği okuma API yoksa geri yükleme yapılmaz', async () => {
  const b = await boot({cloud:true});
  assert.equal(await b.api.restoreState(state('file'),'test','Yüklendi'), false);
  assert.equal(b.saved(), 'local');
  assert.match(b.notices.join(' '), /Güvenlik yedeği alınamadı/i);
});

test('Bulut yedeği doğrulaması tüm içeriği karşılaştırır', async () => {
  const b = await boot();
  b.api.state.ayriEksik = true;
  assert.ok(b.api.verifiedBackup());
  b.api.state.harvests[0].kg = 99;
  assert.equal(JSON.parse(b.api.verifiedBackup()).harvests[0].kg, 99);
});

test('Hızlı geri al ve silme kaydı yazılamazsa bellekteki durum korunur', async () => {
  const b = await boot({fail:key}), original = JSON.stringify(b.api.state);
  b.v.remove('h','local');
  assert.equal(JSON.stringify(b.api.state), original);
  const gone = {...state('gone').harvests[0]};
  b.api.state = {...state('local'),harvests:[],trash:[{t:'h',at:'t1',item:gone}]};
  const deleted = JSON.stringify(b.api.state);
  assert.equal(b.v.undoRemoved('h',gone,'t1',0), false);
  assert.equal(JSON.stringify(b.api.state), deleted);
});

test('Giden kasa silme ve çek tahsil işlemleri yazma hatasında rollback yapar', async () => {
  const b = await boot({fail:key});
  const ship = {id:'ship',season:'s1',date:'2026-01-01',kasa:3,to:'ana'};
  const pay = {id:'pay',season:'s1',date:'2026-01-01',type:'cheque',status:'pending',amount:10};
  b.api.state.shipments=[ship]; b.api.state.payments=[pay];
  const before = JSON.stringify(b.api.state);
  assert.equal(b.v.deleteShip('ship'), false);
  assert.equal(JSON.stringify(b.api.state), before);
  assert.equal(b.v.collectPayment('pay'), false);
  assert.equal(JSON.stringify(b.api.state), before);
  assert.equal(b.v.undoCollected({...pay,status:'collected'}), false);
  assert.equal(JSON.stringify(b.api.state), before);
});

test('Silinenler listesi sıra değişince eski satır yerine başka kaydı getirmez', async () => {
  const b = await boot();
  const one={t:'e',at:'one',item:{id:'e1',date:'2026-01-01'}}, two={t:'e',at:'two',item:{id:'e2',date:'2026-01-02'}};
  b.api.state.trash=[one,two];
  b.api.state.trash.shift();
  assert.equal(b.v.restoreTrash(one.t,one.at,one.item.id), false);
  assert.equal(b.api.state.expenses.length, 0);
  assert.equal(b.api.state.trash[0].item.id,'e2');
});

test('Bulut köprüsü değişmez; kurulum, yeni dağıtım adresi ve onaylı yeni çift çalışır', async () => {
  const b = await boot();
  const values = { 'k-kes':'12.8','k-don':'','k-hvkn':'','k-avkn':'','k-gfrom':'','k-ggun':'','k-kopru':'https://script.google.com/macros/s/NEW/exec','k-kanahtar':'0123456789abcdef','k-ad':'','k-urun':'','k-halci':'','k-area':'','k-ayri':'','k-gkonu':'' };
  const root={querySelector(q){return {value:values[q.slice(1)] || ''};}};
  assert.equal(b.v.ayarOku(root), '');
  b.api.state={...state('local'),settings:{kopru:'https://script.google.com/macros/s/OLD/exec',kopruAnahtar:'abcdef0123456789'}};
  values['k-kanahtar']='abcdef0123456789';
  // Google'da "yeni dağıtım" yapılınca adres değişir, anahtar aynı kalır: onayla kaydedilir, anahtar korunur.
  assert.equal(b.v.ayarOku(root),'');
  assert.equal(b.api.state.settings.kopru,'https://script.google.com/macros/s/NEW/exec');
  assert.equal(b.api.state.settings.kopruAnahtar,'abcdef0123456789');
  b.api.state={...state('local'),settings:{kopru:'https://script.google.com/macros/s/OLD/exec',kopruAnahtar:'abcdef0123456789'}};
  values['k-kanahtar']='0123456789abcdef';
  assert.equal(b.v.ayarOku(root),'');
  assert.equal(b.api.state.settings.kopru,'https://script.google.com/macros/s/NEW/exec');
  b.api.state={...state('local'),settings:{kopru:'https://script.google.com/macros/s/OLD/exec',kopruAnahtar:'abcdef0123456789'}};
  b.v.cloud={...state('cloud'),settings:{kopru:'https://script.google.com/macros/s/OLD/exec',kopruAnahtar:'abcdef0123456789'}};
  values['k-kanahtar']='0123456789abcdef';
  assert.match(b.v.ayarOku(root),/korunuyor/i);
  assert.equal(b.api.state.settings.kopru,'https://script.google.com/macros/s/OLD/exec');
  b.v.cloud=null; values['k-kopru']=''; values['k-kanahtar']='abcdef0123456789';
  assert.equal(b.v.ayarOku(root),''); // Köprü kapatma mevcut onay davranışını korur.
});

test('Geçersiz fatura tutarı veya fiyatı kayıtlı hasadı değiştirmez', async () => {
  for (const change of [x => {x.payable=null;}, x => {x.payable='???';}, x => {x.lines[0].price=null;}]) {
    const b=await boot(), S=b.api.state;
    Object.assign(S.harvests[0],{price:20,net:180});
    const before=JSON.stringify(S), raw=inv('BAD','2026-03-02',[{qty:10,price:20}],180);
    change(raw);
    assert.equal(b.api.importInvoice(raw),false);
    assert.equal(JSON.stringify(S),before);
  }
});

test('Açık sezon yoksa fatura kapalı sezona aktarılamaz', async () => {
  const b=await boot(), S=b.api.state;
  S.seasons=[{id:'s0',name:'Arşiv',closed:'2026-01-01'}]; S.active='s0';
  const before=JSON.stringify(S);
  assert.equal(b.api.importInvoice(inv('CLOSED','2026-03-02',[{qty:10,price:20}],180)),false);
  assert.equal(JSON.stringify(S),before);
});

test('Virgüllü fatura değerleri kopyada normalize edilerek doğru tutarla aktarılır', async () => {
  const b=await boot(), raw=inv('COMMA','2026-03-02',[{qty:10,price:2.5}],22.5);
  raw.gross='25,00'; raw.payable='22,50'; raw.lines[0].qty='10,00'; raw.lines[0].price='2,50'; raw.lines[0].amount='25,00';
  assert.equal(b.api.importInvoice(raw),true);
  assert.equal(b.api.state.harvests.at(-1).price,2.5);
  assert.equal(b.api.state.harvests.at(-1).net,22.5);
  assert.equal(raw.lines[0].price,'2,50'); // Kaynaktaki fatura nesnesi değiştirilmez.
});

test('Kısmi fatura eşleşmesinde gross geçersizse mevcut net korunur', async () => {
  const b=await boot(), S=b.api.state;
  S.settings={urun:'kabak'}; Object.assign(S.harvests[0],{kg:10,price:20,net:180});
  const before=JSON.stringify(S), raw=inv('BAD-GROSS','2026-03-02',[{qty:10,price:20},{qty:1,price:5}],180);
  raw.lines[1].item='Domates'; raw.gross='???';
  assert.equal(b.api.importInvoice(raw),false);
  assert.equal(JSON.stringify(S),before);
});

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
  const self = { addEventListener: (n, f) => on[n] = f, skipWaiting: noop, clients: { claim: noop }, location: new URL('https://x/sera/sw.js') };
  const caches = { keys: async () => keys, delete: async k => { deleted.push(k); return true; }, open: async () => ({ addAll: async () => {} }) };
  vm.runInNewContext(src, { self, caches, fetch: noop, URL, Request, Response });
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

test('İki yeni sekme storage olayı ulaşmadan art arda yazarsa ikisi de kalır', async () => {
  const a = await boot(), b = await boot({ store: a.store });
  a.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.state.harvests.push({id:'B',season:'s1',kg:2});
  a.api.save(); b.api.save();
  assert.equal(ids(JSON.parse(a.store.get(key))), 'A,B,local');
});

test('Okuma ile yazma arasında gelen cihaz kaydı işlem tekrarında korunur', async () => {
  const b = await synced();
  b.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.save();
  b.docs.set('state/main', two('h1','B'));
  await tick();
  assert.equal(ids(b.docs.get('state/main')), 'A,B,h1');
  assert.equal(ids(b.api.state), 'A,B,h1');
});

test('İşlem ve okuma desteği yoksa sunucu ezilmez ve yerel değişiklik bekler', async () => {
  const b = await synced({transactions:false, withGet:false});
  b.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.save(); await tick();
  assert.equal(ids(b.docs.get('state/main')), 'h1');
  assert.equal(ids(JSON.parse(b.store.get(key))), 'A,h1');
  assert.ok(b.store.get(key+'.pending'));
  assert.match(b.status(), /bekliyor/);
});

test('Aynı faturadan iki cihazın ürettiği hasat bir kez sayılır, elle girilen kalır', async () => {
  const b = await boot(), base = two('manual');
  const device = id => ({...two('manual'), invoices:[{no:'F',vkn:'111',added:id,links:[]}],
    harvests:[...base.harvests,{id,season:'s1',kg:100,invoiceNo:'F',net:900}]});
  const m = b.api.merge3(base,device('A'),device('B'));
  assert.equal(m.clash.length,0);
  assert.equal(ids(m.data),'B,manual');
  assert.equal(m.data.harvests.reduce((a,h)=>a+(h.net||0),0),900);
  assert.equal(m.data.invoices[0].added,'B');
});

test('Ayrı faturalar okunamadıysa eksik Drive yedeği başarı sayılmaz', async () => {
  const b = await synced();
  b.ayriError();
  await b.api.driveBackup(true);
  assert.ok(!b.calls.some(c => c.tool === 'create_file'));
  assert.ok(!b.api.state.settings.lastDrive);
});

const bill = () => ({no:'F1',vkn:'111',date:'2026-01-02',lines:[{qty:1,price:20,amount:20,item:'Kabak'}],gross:20,payable:18,deductions:[]});
test('Başka alıcıya giden hasat aynı fiyat ve kiloda bile bağlanmaz', async () => {
  const b = await boot(), s = b.api.state;
  s.settings.halci='Ana';
  Object.assign(s.harvests[0],{kime:'Başka',price:20,net:17});
  const before = JSON.stringify(s.harvests[0]);
  assert.ok(b.api.importInvoice(bill()));
  assert.equal(s.invoices[0].links.length,0);
  assert.equal(JSON.stringify(s.harvests[0]),before);
});
for (const price of [10,20]) test('İki olası hasatta elle inceleme beklenir, fiyat '+price, async () => {
  const b = await boot({raw:JSON.stringify(two('A','B'))}), s=b.api.state;
  s.harvests.forEach(h=>Object.assign(h,{price,net:9}));
  const before=JSON.stringify(s.harvests);
  assert.ok(b.api.importInvoice(bill()));
  assert.equal(JSON.stringify(s.harvests),before);
  assert.equal(s.invoices[0].links.length,0);
  assert.equal(s.invoices[0].left.length,1);
});

test('İki cihaz aynı hasadı işlem sırasında farklı güncellerse seçim beklenir', async () => {
  const b = await synced();
  b.api.state.harvests[0].kg = 9;
  b.api.save();
  const other = two('h1'); other.harvests[0].kg = 8;
  b.docs.set('state/main', other);
  await tick();
  assert.equal(b.api.conflict,true);
  assert.equal(b.api.state.harvests[0].kg,9);
  assert.equal(b.docs.get('state/main').harvests[0].kg,8);
});

test('Düzenlenmiş otomatik hasat sessizce atılmaz, seçilen tek tutar kalır', async () => {
  const b = await boot(), base = two('manual');
  const device = (id,net) => ({...base,invoices:[{no:'F',vkn:'111',added:id,links:[]}],
    harvests:[...base.harvests,{id,season:'s1',kg:100,invoiceNo:'F',net,created:'a',updated:id==='A'?'b':'a'}]});
  const a=device('A',910), remote=device('B',900);
  const m=b.api.merge3(base,a,remote);
  assert.equal(m.clash.length,1);
  for (const choice of ['mine','theirs']) {
    const result=b.api.merge3(base,a,remote,{[m.clash[0].id]:choice});
    assert.equal(result.clash.length,0);
    assert.equal(result.data.harvests.length,2);
    const h=result.data.harvests.find(x=>x.id===result.data.invoices[0].added);
    assert.equal(h.net,choice==='mine'?910:900);
  }
});

test('Tek uygun hasat otomatik eşleşmeye devam eder', async () => {
  const b=await boot();
  Object.assign(b.api.state.harvests[0],{price:20,net:18});
  assert.ok(b.api.importInvoice(bill()));
  assert.equal(b.api.state.invoices[0].links[0].harvestIds[0],'local');
  assert.equal(b.api.state.harvests.length,1);
});

test('Tek satır ve toplamı aynı iki satır arasında seçim otomatik yapılmaz', async () => {
  const b=await boot({raw:JSON.stringify(two('a','b','c'))});
  b.api.state.harvests.forEach((h,i)=>Object.assign(h,{price:20,kg:i?0.5:1}));
  b.api.importInvoice(bill());
  assert.equal(b.api.state.invoices[0].links.length,0);
  assert.equal(b.api.state.invoices[0].left.length,1);
  assert.equal(b.api.state.harvests.length,3);
});

test('Geçersiz ayrı fatura Drive yedeğinden sessizce çıkarılmaz', async () => {
  const b=await synced();
  b.ayri([{no:'A'},{}]);
  await b.api.driveBackup(true);
  assert.ok(!b.calls.some(c=>c.tool==='create_file'));
  assert.ok(!b.api.state.settings.lastDrive);
});

test('Aynı kaydı farklı değiştiren iki sekme sessiz seçim yapmaz', async () => {
  const a = await boot(), b = await boot({store:a.store});
  a.api.state.harvests[0].kg = 8;
  b.api.state.harvests[0].kg = 9;
  assert.equal(a.api.save(),true);
  assert.equal(b.api.save(),false);
  assert.equal(JSON.parse(a.store.get(key)).harvests[0].kg,8);
  assert.equal(b.api.state.harvests[0].kg,9);
  assert.match(b.status(),/çakışma/);
});

test('Diğer sekmeyle aynı değişiklik sonrasında yeni düzenleme engellenmez', async () => {
  const a=await boot(), b=await boot({store:a.store});
  a.api.state.harvests[0].kg=8;
  b.api.state.harvests[0].kg=8;
  a.api.save();
  b.storageEvent();
  b.api.state.harvests[0].kg=9;
  assert.equal(b.api.save(),true);
  assert.equal(JSON.parse(a.store.get(key)).harvests[0].kg,9);
});

test('Bulut kimliği aynı numaralı satıcıları ayırır ve eski UUID olmayan kayıtları destekler', async () => {
  const {invoiceDocId:id}= (await boot()).v;
  const a={vkn:'111',no:'F/1'}, b={...a,vkn:'222'};
  assert.notEqual(id(a),id(b));
  assert.ok(!id(a).includes('/'));
  assert.notEqual(id({...a,uuid:'U'}),id({...b,uuid:'U'}));
  assert.equal(id({...a,uuid:'U'}),id({...a,uuid:'u'}));
  assert.notEqual(id({...a,uuid:'U'}),id({...a,uuid:'V'}));
});

test('VKN ve UUID olmayan aynı satıcı-numaralı farklı tarihli faturalar birleşirken ayrı kalır', async () => {
  const b=await boot(), base=state('base'), mine=state('base'), theirs=state('base');
  const invoice = date => ({no:'A-10',date,seller:'Aynı Satıcı',vkn:'',uuid:'',lines:[],gross:'100',payable:'90'});
  mine.invoices=[invoice('2026-01-01')];
  theirs.invoices=[invoice('2026-01-02')];
  const m=b.api.merge3(base,mine,theirs);
  assert.equal(m.clash.length,0);
  assert.equal(m.data.invoices.length,2);
  assert.equal(Array.from(m.data.invoices, i=>i.date).sort().join(','),'2026-01-01,2026-01-02');
});

async function conflictingTabs() {
  const a=await boot(), b=await boot({store:a.store});
  b.v.ui.edit={t:'h',id:'local'};
  a.api.state.harvests[0].kg=8; a.api.save();
  b.storageEvent();
  assert.equal(b.api.state.harvests[0].kg,1);
  b.api.state.harvests[0].kg=9;
  b.api.state.harvests.push({id:'extra',kg:1,season:'s1'});
  assert.equal(b.api.save(),false);
  return b;
}
for(const choice of ['mine','theirs']) test('Sekme seçimi iki yedek ve diğer kayıtları korur '+choice,async()=>{
  const b=await conflictingTabs(), v=b.v;
  assert.ok(v.resolveTab(v.base,v.canonical(b.api.state),b.store.get(key),{'harvests:local':choice}));
  assert.equal(ids(b.api.state),'extra,local');
  assert.equal(JSON.parse(b.store.get(key)).harvests[0].kg,choice==='mine'?9:8);
  assert.deepEqual(JSON.parse(b.store.get(backups)).map(x=>x.state.harvests[0].kg),[9,8]);
});
test('Seçim sırasında diğer sekme yeniden değişirse üzerine yazılmaz', async()=>{
  const b=await conflictingTabs(), v=b.v, old=b.store.get(key);
  b.store.set(key,JSON.stringify(state('new')));
  assert.equal(v.resolveTab(v.base,v.canonical(b.api.state),old,{'harvests:local':'mine'}),false);
  assert.equal(b.saved(),'new');
});
test('Ayar çakışması da seçim gerektirir', async()=>{
  const b=await boot(), a=state('x'), t=state('x');
  a.settings.kesinti=10;t.settings.kesinti=12;
  assert.equal(b.api.merge3(state('x'),a,t,{},true).clash[0].id,'settings:kesinti');
});

function editHarvest(b,kg,price){
  b.v.ui.edit={t:'h',id:'local'};
  for (const [k,v] of Object.entries({date:'2026-02-02',kg,price,area:'Yeni',kime:'',donum:'',kasa:''})) b.nodes['#h-'+k]={value:String(v)};
  b.v.submitH();
}
test('Fatura bağlantısı kilo ve fiyat değişikliklerini durdurur',async()=>{
  const b=await boot(),h=b.api.state.harvests[0];
  Object.assign(h,{price:20,net:17,invoiceNo:'F'});
  const original=JSON.stringify(h);
  editHarvest(b,2,20); assert.equal(JSON.stringify(h),original);
  editHarvest(b,1,21); assert.equal(JSON.stringify(h),original);
  b.v.calcH();assert.match(b.nodes['#h-net'].innerHTML,/17/);
});
test('Eski çok fiyatlı faturada alan düzenlenir ve tutarlar aynen korunur',async()=>{
  const b=await boot(),h=b.api.state.harvests[0];
  Object.assign(h,{kg:'20',net:270,lines:[{amount:300}]});
  editHarvest(b,20,'');
  assert.equal(h.area,'Yeni');assert.equal(h.kg,'20');assert.equal(h.net,270);assert.equal(h.price,undefined);
});
test('Elle girilen hasat miktarı düzenlenebilir',async()=>{
  const b=await boot(); editHarvest(b,2,20);
  assert.equal(b.api.state.harvests[0].kg,2);
  assert.equal(b.api.state.harvests[0].net,34.88);
});
test('Excel üretilemezse JSON başarısı ile Excel hatası birlikte görünür',async()=>{
  const b=await synced();b.ayri([]);b.v.stubExcel(()=>{throw Error()});
  await b.api.driveBackup(true);
  assert.match(b.notices.join(' '),/JSON.*Excel.*alınamadı/);
  assert.ok(b.api.state.settings.lastDrive);assert.ok(!b.api.state.settings.lastDriveXl);
  assert.equal(await b.v.exportXlsx(),false);
  assert.match(b.notices.join(' '),/Excel dosyası hazırlanamadı/);
});
for(const excel of [true,false,undefined]) test('Köprü Excel sonucunu ayrı bildirir '+excel, async()=>{
  const b=await boot();
  b.v.stubExcel(()=>new Blob(['test']));
  b.v.setFetch(async()=>({ok:true,json:async()=>({tamam:true,excel})}));
  await b.v.kopruDrive(true);
  assert.ok(b.api.state.settings.lastDrive);
  assert.equal(!!b.api.state.settings.lastDriveXl,excel===true);
  assert.match(b.notices.join(' '),excel===true?/Excel.*da alındı/:excel===false?/Excel.*alınamadı/:/Excel.*ayrı bildirmiyor/);
});

test('Farklı UUID değerleri aynı numarada dahi birleşmez, eski kayıtta tek eşleşme korunur',async()=>{
  const b=await boot(),base=state('x');
  for(const c of ['invoices','ayriKayit']){
    const a={no:'F1',vkn:'111',uuid:'abc'}, z={...a,uuid:'def'};
    const out=b.api.merge3(base,{...base,[c]:[a]},{...base,[c]:[z]});
    assert.equal(out.data[c].length,2);
    const old={...base,[c]:[{no:'F1',vkn:'111'}]};
    assert.equal(b.api.merge3(old,old,{...base,[c]:[a]}).data[c].length,1);
  }
});

test('Drive yazıldıktan sonra cihaz dolarsa iki dosya sonucu da görülebilir',async()=>{
  const b=await synced({fail:key});b.ayri([]);
  b.v.stubExcel(()=>new Blob(['Excel']));
  await b.api.driveBackup(true);
  assert.match(b.notices.join(' '),/JSON.*Excel.*cihaza kaydedilemedi/);
});

test('İki sekmenin yedeği yazılamazsa seçim depodaki kaydı değiştirmez',async()=>{
  const a=await boot(), b=await boot({store:a.store,fail:backups});
  a.api.state.harvests[0].kg=4;a.api.save();
  b.api.state.harvests[0].kg=6;
  assert.equal(b.v.resolveTab(b.v.base,b.v.canonical(b.api.state),b.store.get(key),{'harvests:local':'mine'}),false);
  assert.equal(JSON.parse(a.store.get(key)).harvests[0].kg,4);
  assert.equal(b.api.state.harvests[0].kg,6);
});

test('Sürüm değişiminde ve eski yedekten dönüşte aynı köprünün anahtarı korunur',async()=>{
  const settings={kopru:'https://script.google.com/macros/s/TEST/exec',kopruAnahtar:'TEST-KEY',halciVkn:'111'};
  const b=await boot({raw:JSON.stringify({...state('x'),settings})});
  assert.equal(b.api.state.settings.kopruAnahtar,'TEST-KEY');
  for(const old of [{halciVkn:'111'},{...settings,kopruAnahtar:'OLD'}]){
    assert.ok(await b.api.restoreState({...state('y'),settings:old},'test','test'));
    assert.equal(b.api.state.settings.kopruAnahtar,'TEST-KEY');
    assert.equal(b.api.state.settings.kopru,settings.kopru);
  }
});
test('Köprü anahtarı farklı adrese, farklı firmaya veya kapatılmış köprüye aktarılmaz',async()=>{
  for(const old of [{kopru:'https://script.google.com/macros/s/OTHER/exec'},{halciVkn:'222'},{halciVkn:'111',kopru:''}]){
    const b=await boot({raw:JSON.stringify({...state('x'),settings:{kopru:'https://script.google.com/macros/s/TEST/exec',kopruAnahtar:'TEST-KEY',halciVkn:'111'}})});
    const before=b.store.get(key);
    assert.equal(await b.api.restoreState({...state('y'),settings:old},'test','test'),false);
    assert.equal(b.store.get(key),before);
    assert.equal(b.api.state.settings.kopruAnahtar,'TEST-KEY');
  }
});

test('Köprüsüz bulut veya örnek veri mevcut köprüyü kaldıramaz',async()=>{
  const settings={kopru:'https://script.google.com/macros/s/TEST/exec',kopruAnahtar:'TEST-KEY'};
  const raw=JSON.stringify({...state('x'),settings});
  const b=await boot({raw,cloud:true});
  await b.snapshot(state('other'));
  assert.equal(b.api.ready,false);
  assert.equal(b.store.get(key),raw);
  assert.equal(await b.api.restoreState({...state('demo'),settings:{ornek:true}},'test','test'),false);
  assert.equal(b.store.get(key),raw);
  assert.equal(b.writes.length,0);
});

test('İşlem yoksa (Claude) kilit alınıp bulut okunur, değişmemişse yazılır', async () => {
  const b = await synced({transactions:false, lease:() => true});
  b.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.save(); await tick(); await tick();
  assert.equal(ids(b.docs.get('state/main')), 'A,h1');
  assert.ok(b.calls.some(c => c.tool === 'acquire' && c.p === 'meta/yazma'));
  assert.ok(!b.store.get(key+'.pending'));
});

test('İşlem yoksa arada başka cihaz yazdıysa ezilmez, birleştirilip yazılır', async () => {
  const b = await synced({transactions:false, lease:() => true});
  b.docs.set('state/main', two('h1','B'));
  b.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.save(); for (let i = 0; i < 6; i++) await tick();
  assert.equal(ids(b.docs.get('state/main')), 'A,B,h1');
  assert.equal(ids(b.api.state), 'A,B,h1');
});

test('Kilit başka cihazdaysa yazılmaz, kayıt bekler', async () => {
  const b = await synced({transactions:false, lease:() => false});
  b.api.state.harvests.push({id:'A',season:'s1',kg:1});
  b.api.save(); await tick(); await tick();
  assert.equal(ids(b.docs.get('state/main')), 'h1');
  assert.ok(b.store.get(key+'.pending'));
  assert.match(b.status(), /Diğer cihaz kaydediyor/);
});

test('Kapalı sezonda açılan uygulama güncel sezona geçer, kayıtlar değişmez', async () => {
  const st = state('h'); st.seasons = [{id:'s0',name:'Eski',closed:'2026-01-01'},{id:'s1',name:'Yeni'}]; st.active = 's0';
  const b = await boot({ raw: JSON.stringify(st) });
  assert.equal(b.api.state.active, 's1');
  assert.equal(b.api.state.harvests.length, 1);
});

function inv(no, date, lines, payable, extra = {}) {
  const gross = lines.reduce((t, l) => t + l.qty * l.price, 0);
  return { no, uuid: 'u-' + no, vkn: '1', date, lines: lines.map(l => ({ item: 'KABAK', qty: String(l.qty), price: String(l.price), amount: String(l.qty * l.price) })),
    deductions: [], gross: String(gross), payable: String(payable), notes: [], ...extra };
}
test('Birden çok hasada bağlanan faturanın gerçek neti hasatlara paylaştırılır', async () => {
  const b = await boot(); const S = b.api.state;
  S.settings = { urun: 'kabak', kesinti: 12.8 };
  S.harvests = [{id:'a',season:'s1',date:'2026-03-01',kg:100,price:20,net:1744},{id:'c',season:'s1',date:'2026-03-02',kg:300,price:20,net:5232}];
  b.api.importInvoice(inv('F1','2026-03-03',[{qty:400,price:20}],7000));
  const n = S.harvests.map(h => h.net);
  assert.equal(n.join(), '1750,5250');
  assert.equal(S.harvests[0].netFrom, 'fatura');
  assert.equal(S.harvests[0].netOld, 1744);
});

test('Eski sezonda bekleyen çekin uyarısı yeni sezonda da görünür', async () => {
  const b = await boot(); const S = b.api.state;
  S.seasons = [{id:'s0',name:'Eski',closed:'2026-01-01'},{id:'s1',name:'Yeni'}];
  S.payments = [{id:'c1',season:'s0',type:'cheque',status:'pending',amount:5000,due:'2026-02-01',date:'2025-12-01'}];
  assert.equal(b.api.waiting().length, 1);
});

test('Faturadaki kap sayısı tutmayan kasa bağlanmaz, tutan bağlanır; emin değilse hiçbiri', async () => {
  const b = await boot(); const S = b.api.state;
  S.settings = { urun: 'kabak', halciVkn: '1' };
  S.shipments = [{id:'k1',season:'s1',date:'2026-03-01',kasa:40,to:'ana',skip:[],no:null},{id:'k2',season:'s1',date:'2026-03-02',kasa:60,to:'ana',skip:[],no:null}];
  b.api.importInvoice(inv('F2','2026-03-03',[{qty:600,price:20}],10000,{notes:['Toplam Kap : 60']}));
  assert.equal(S.shipments.map(s => s.no).join(), ',F2');
  b.api.importInvoice(inv('F3','2026-03-04',[{qty:500,price:20}],9000));
  assert.equal(S.shipments.map(s => s.no).join(), 'F3,F2');   // tek bekleyen kaldı
  S.shipments.push({id:'k3',season:'s1',date:'2026-03-05',kasa:10,to:'ana',skip:[],no:null},{id:'k4',season:'s1',date:'2026-03-06',kasa:20,to:'ana',skip:[],no:null});
  b.api.importInvoice(inv('F4','2026-03-07',[{qty:300,price:20}],5000));
  assert.equal(S.shipments.slice(2).map(s => s.no).join(), ','); // iki kasa, kap yok: sorulur
  assert.ok(b.api.shipInvs(S.shipments[2]).some(i => i.no === 'F4'));
  b.api.linkShip('k3', 'F4');
  assert.equal(S.shipments[2].no, 'F4');
  assert.ok(S.invoices.find(i => i.no === 'F4').ship.includes('k3'));
});

test('İki cihazda farklı değişen ayar sorulur, yedek tarihleri kendiliğinden birleşir', async () => {
  const b = await boot(), o = state('x'), a = state('x'), t = state('x');
  a.settings = {kesinti: 10, lastDrive: '2026-03-05'}; t.settings = {kesinti: 12, lastDrive: '2026-03-04'};
  const m = b.api.merge3(o, a, t);
  assert.equal(m.clash.map(x => x.id).join(), 'settings:kesinti');
  assert.equal(m.data.settings.lastDrive, '2026-03-05');
  assert.equal(b.api.merge3(o, a, t, {'settings:kesinti':'mine'}).data.settings.kesinti, 10);
  assert.equal(b.api.merge3(o, a, t, {'settings:kesinti':'theirs'}).data.settings.kesinti, 12);
});

test('Vergi numarasız eski faturada numara aynı, tarih farklıysa başka fatura sayılır; listeler karışmaz', async () => {
  const b = await boot();
  assert.equal(b.api.sameInv({no:'A1',date:'2026-01-01'}, {no:'A1',vkn:'5',date:'2026-02-01'}), false);
  assert.equal(b.api.sameInv({no:'A1',date:'2026-01-01'}, {no:'A1',vkn:'5',date:'2026-01-01'}), true);
  b.api.state.invoices = [{no:'T1',date:'2026-01-01',lines:[]}];
  assert.equal(b.api.known({no:'T1',vkn:'9',date:'2026-01-01'}, 'ayri'), false);
  assert.equal(b.api.known({no:'T1',vkn:'9',date:'2026-01-01'}, 'ana'), true);
});

test('Eski yedekten gelen "eksik" işareti Drive yedeğini kalıcı olarak durdurmaz', async () => {
  const b = await boot();
  b.api.state.ayriEksik = true;
  assert.ok(!JSON.parse(b.api.fullBackup()).ayriEksik);
  assert.ok(b.api.verifiedBackup());
});

test('Faturalı hasat silinince, silinenler listesi taşsa da faturadan geri eklenmez', async () => {
  const b = await boot(); const S = b.api.state;
  S.settings = { urun: 'kabak' };
  S.harvests = [];
  S.invoices = [{...inv('F9','2026-03-03',[{qty:10,price:20}],170), links:[], left:[], added:'gone', deleted:['gone'], season:'s1'}];
  S.trash = [];
  assert.equal(b.api.restoreMissing(), 0);
  assert.equal(S.harvests.length, 0);
});

test('İçe aktarılan iki fiyatlı faturada 40×9 ve 60×10 neti tam 900 olur', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.harvests = [
    {id:'a',season:'s1',date:'2026-03-01',kg:40,price:9,net:360},
    {id:'b',season:'s1',date:'2026-03-01',kg:60,price:10,net:600}
  ];
  b.api.importInvoice(inv('F20','2026-03-02',[{qty:40,price:10},{qty:60,price:10}],900));
  assert.equal(S.harvests.reduce((t,h)=>t+h.net,0), 900);
  assert.deepEqual(S.harvests.map(h=>h.net), [360,540]);
  b.api.restoreMissing();
  assert.equal(S.harvests.reduce((t,h)=>t+h.net,0), 900);
});

test('Eski fatura bağlı netleri açılışta topluca değiştirilmez', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', kesinti:12.8};
  S.harvests = [{id:'a',season:'s1',kg:100,price:20,net:1744},{id:'b',season:'s1',kg:300,price:20,net:5232}];
  S.invoices = [{...inv('F21','2026-03-03',[{qty:400,price:20}],7000),links:[{line:0,harvestIds:['a','b']}],left:[],added:null,season:'s1'}];
  b.api.restoreMissing();
  assert.deepEqual(S.harvests.map(h=>h.net), [1744,5232]);
});

test('Manuel kasa bağlantısında yanlış alıcı ve kap toplamını aşan seçim reddedilir', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.shipments = [{id:'too-many',season:'s1',date:'2026-03-01',kasa:11,to:'ana',skip:[],no:null}];
  b.api.importInvoice(inv('F22','2026-03-02',[{qty:10,price:20}],180,{notes:['Toplam Kap : 10']}));
  b.api.linkShip('too-many','F22');
  assert.equal(S.shipments[0].no, null);
  S.shipments.push({id:'wrong-party',season:'s1',date:'2026-03-01',kasa:1,to:'ayri',skip:[],no:null});
  b.api.linkShip('wrong-party','F22');
  assert.equal(S.shipments[1].no, null);
});

test('ADL faturasındaki gerçek dışı "Toplam Kap : 1" kasa bağlamayı engellemez', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.harvests = [];
  S.shipments = [{id:'g90',season:'s1',date:'2026-12-12',kasa:90,to:'ana',skip:[],no:null,toVkn:'1'}];
  S.shipments[0].created = 'sonra';
  b.api.importInvoice(inv('F920','2026-12-14',[{qty:920,price:80}],64179.2,{notes:['Toplam Kap    :          1']}));
  const g = S.shipments[0];
  if (!g.no) b.api.linkShip('g90','F920');
  assert.equal(g.no, 'F920');
  const h = S.harvests.find(x => x.kg === 920);
  assert.equal(h && h.kasa, 90);
});

test('İkinci alıcı faturalari ad ve VKN ile ayrılır, kimliksiz eski kayıt korunur ve Excelde yer alır', async () => {
  const b = await boot(), S = b.api.state;
  const a = {...inv('AYNI','2026-03-02',[{qty:10,price:20}],180),uuid:null,vkn:null,seller:'Kooperatif A'};
  const c = {...a,seller:'Kooperatif B'};
  S.settings = {urun:'kabak',ayri:'Kooperatif'};
  S.ayriKayit = [a,c];
  b.v.setAyri([]);
  assert.equal(b.api.sameInv(a,c), false);
  assert.equal(b.api.ayriList.length, 2);
  const bytes = new TextDecoder().decode(await b.v.buildXlsx().arrayBuffer());
  assert.match(bytes, /AYNI/);
  assert.match(bytes, /Kooperatif A/);
  assert.match(bytes, /Kooperatif B/);
});

test('Aynı numara ve tarihte satıcısı belirsiz eski fatura tekrar hasat oluşturmaz', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak',halciVkn:'1'};
  const old = {...inv('OLD2','2026-03-02',[{qty:10,price:20}],180),uuid:null,vkn:null,seller:''};
  S.invoices = [old];
  assert.equal(b.api.importInvoice(inv('OLD2','2026-03-02',[{qty:10,price:20}],180,{seller:'Halci'})), false);
  assert.equal(S.harvests.length, 1);
  assert.equal(b.api.sameInv(old,{...old,seller:'Başka alıcı'}), true); // Eski satıcı bilgisi yoksa güvenli biçimde mükerreri tut.
  assert.match(b.notices.join(' '), /satıcı bilgisi olmayan eski fatura/i);
});

test('Üç satırlı net paylaştırmada kuruş farkı son satıra kalır, elle net korunur', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak',halciVkn:'1'};
  S.harvests = [
    {id:'a',season:'s1',date:'2026-03-01',kg:1,price:1,net:1,netTotal:1},
    {id:'b',season:'s1',date:'2026-03-01',kg:2,price:.5,net:1},
    {id:'c',season:'s1',date:'2026-03-01',kg:3,price:1/3,net:77,netFrom:'manual'}
  ];
  const raw = inv('F30','2026-03-02',[{qty:1,price:1},{qty:2,price:.5},{qty:3,price:1/3}],1);
  raw.gross = '3'; raw.lines.forEach(l => l.amount = '1');
  b.api.importInvoice(raw);
  assert.deepEqual(S.harvests.map(h=>h.net), [0.33,0.33,77]);
  assert.equal(S.harvests[0].netTotal,0.33);
});

test('İkinci alıcı A’dan B’ye geçince fatura, ödeme ve kasa listesi ayrılır', async () => {
  const b = await boot(), S = b.api.state;
  const a = {...inv('SAME-A','2026-03-03',[{qty:10,price:75}],750),vkn:'1111111111',seller:'Kooperatif A'};
  const c = {...inv('SAME-B','2026-03-03',[{qty:10,price:100}],1000),vkn:'2222222222',seller:'Kooperatif B'};
  S.settings = {urun:'kabak',ayri:'Kooperatif B',ayriVkn:'2222222222'};
  S.ayriKayit = [a,c];
  S.tpay = [
    {id:'pa',date:'2026-03-04',amount:300,type:'cash',party:'Kooperatif A',partyVkn:'1111111111'},
    {id:'pb',date:'2026-03-04',amount:100,type:'cash',party:'Kooperatif B',partyVkn:'2222222222'}
  ];
  S.shipments = [
    {id:'sa',season:'s1',date:'2026-03-01',kasa:60,to:'ayri',toName:'Kooperatif A',toVkn:'1111111111',no:null},
    {id:'sb',season:'s1',date:'2026-03-01',kasa:60,to:'ayri',toName:'Kooperatif B',toVkn:'2222222222',no:null},
    {id:'legacy',season:'s1',date:'2026-03-01',kasa:60,to:'ayri',no:null}
  ];
  b.v.setAyri([]);
  const bh = b.v.vAyri();
  assert.match(bh,/900/); // 1,000 fatura − 100 ödeme
  assert.doesNotMatch(bh,/1\.350|1\.450/);
  assert.doesNotMatch(bh,/300/);
  assert.equal(b.api.shipInvs(S.shipments[0]).length,0);
  assert.equal(b.api.shipInvs(S.shipments[1]).map(x=>x.no).join(), 'SAME-B');
  b.v.matchAyriShips();
  assert.equal(S.shipments[2].no,null); // Kimliği belirsiz eski kasa otomatik bağlanmaz.
  assert.equal(b.api.shipInvs(S.shipments[2]).map(x=>x.no).join(), 'SAME-B'); // Elle seçilebilir.
  S.settings.ayri='Kooperatif A'; S.settings.ayriVkn='1111111111';
  const ah = b.v.vAyri();
  assert.match(ah,/450/); // 750 fatura − 300 ödeme
  assert.doesNotMatch(ah,/1\.350|1\.450/);
});

/* ---------- V23 denetim düzeltmeleri ---------- */
test('Bozuk yedek (sayı yerine yazı, eksik satır, olmayan sezon) yüklenmez, kayıtlar aynen kalır', async () => {
  const b = await boot(), before = JSON.stringify(b.api.state);
  const bad = [
    {...state('f'), harvests:[{id:'x',season:'s1',date:'2026-01-01',kg:'çok'}]},
    {...state('f'), invoices:[{no:'F1',date:'2026-01-01',lines:[{qty:1}],deductions:[],links:[{line:5,harvestIds:[]}],left:[]}]},
    {...state('f'), harvests:[{id:'x',season:'yok',date:'2026-01-01',kg:1}]},
    {...state('f'), payments:[{id:'p',season:'s1',date:'2026-01-01',amount:'abc'}]}
  ];
  for (const d of bad) {
    assert.notEqual(b.api.restoreProblem(d), '');
    assert.equal(await b.api.restoreState(d,'test','Yüklendi'), false);
  }
  assert.equal(JSON.stringify(b.api.state), before);
  assert.match(b.notices.join(' '), /bozuk bir .* kaydı var/i);
  assert.equal(b.api.restoreProblem(b.api.ornekVeri ? (typeof b.api.ornekVeri === 'function' ? b.api.ornekVeri() : b.api.ornekVeri) : state('f')), '');
  assert.equal(b.api.restoreProblem(state('f')), '');
});

test('Kayıt telefona yazılamazsa bellekteki durum geri alınır, form açık kalır', async () => {
  const b = await boot({fail:key});
  b.v.ui.edit = {t:'h', id:'local'};
  b.api.state.harvests.push({id:'yeni',season:'s1',date:'2026-01-02',kg:5});
  b.api.done('Hasat kaydedildi');
  assert.equal(b.api.state.harvests.map(h => h.id).join(), 'local');
  assert.equal(b.v.ui.edit.id, 'local');
});

test('Kapalı sezonun faturası yeniden tabloya eklenmez; eski bağlı kayıt sorulur', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.seasons = [{id:'s0',name:'Eski',closed:'2026-01-01'},{id:'s1',name:'Yeni'}];
  S.harvests = [{id:'h0',season:'s0',date:'2025-12-01',kg:10,price:20,net:170}];
  S.invoices = [
    {...inv('KAP','2025-12-02',[{qty:10,price:20}],170), season:'s0', links:[], left:[], added:'silindi'},
    {...inv('ESKI','2026-03-02',[{qty:10,price:20},{qty:5,price:20}],250), season:'s1', links:[{line:0,harvestIds:['h1']}], left:[], added:'kayip'}
  ];
  S.harvests.push({id:'h1',season:'s1',date:'2026-03-01',kg:10,price:20,net:170});
  b.api.restoreMissing();
  assert.equal(S.harvests.length, 2);              // kapalı sezona dokunulmadı, bağlı eski satır kendiliğinden eklenmedi
  const e = S.invoices[1];
  assert.equal(e.added, null);
  assert.ok(e.left.length > 0);                     // "Tabloya ekle" ile sorulur
});

test('Çakışmada güvenlik yedeği doğrulanamazsa seçim yapılmaz', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const body = src.slice(src.indexOf('function resolveConflict'), src.indexOf('\n}\n', src.indexOf('function resolveConflict')));
  assert.match(body, /bkSaveVerified\('cakisma-'/);
  assert.match(body, /bkSaveVerified\('cakisma-bulut-'/);
  assert.doesNotMatch(body, /[^d]bkSave\(/);
});

test('Elle düzeltilen kasa ve tarih, kasa faturadan ayrılınca ezilmez; geri al çalışır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.harvests = [];
  S.shipments = [{id:'k1',season:'s1',date:'2026-03-01',kasa:40,to:'ana',skip:[],no:null}];
  b.api.importInvoice(inv('U1','2026-03-02',[{qty:400,price:20}],7000));
  const h = S.harvests[0];
  assert.equal(h.kasaFrom, 'ship');
  // Kullanıcı kasayı 45 yapar
  b.v.ui.edit = {t:'h', id:h.id};
  const nodes = b.nodes, val = (q, v) => { nodes[q] = {...(nodes[q]||{}), value: v}; };
  val('#h-date', h.date); val('#h-kg', '400'); val('#h-price', '20'); val('#h-area', ''); val('#h-kime', ''); val('#h-donum', ''); val('#h-kasa', '45');
  b.v.submitH();
  assert.equal(h.kasa, 45);
  assert.equal(h.kasaFrom, undefined);
  b.api.unShip('k1');
  assert.equal(S.harvests[0].kasa, 45);
  assert.equal(S.shipments[0].no, null);
});

test('Aynı numaralı iki faturanın uyarısı ayrı kapatılır ve doğru fatura açılır', async () => {
  const b = await boot();
  const a = {no:'F1', vkn:'1', uuid:'a', date:'2026-03-01'}, c = {no:'F1', vkn:'2', uuid:'b', date:'2026-03-01'};
  assert.notEqual(b.api.invKey(a), b.api.invKey(c));
  const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  assert.doesNotMatch(src, /data-(chk|chkok|tinv|addinv|pickinv)="\$\{[^}]*esc\(x?\.?i?\.?no\)/);
  assert.match(src, /data-addinv="\$\{esc\(invKey\(i\)\)\}"/);
});

test('Yeni köprü anahtarı telefona yazılamazsa kod kopyalanmaz', async () => {
  const b = await boot({fail:key});
  assert.equal(b.api.kopruAnahtar(), '');
  assert.ok(!b.api.state.settings.kopruAnahtar);
  await b.api.kopruKopyala();
  assert.match(b.notices.join(' '), /kopyalanmadı/i);
});

test('0 kg ya da 0 TL satırlı fatura alınır; bozuk fatura sayılır ve sonra yeniden denenir', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1', kopru:'https://script.google.com/macros/s/T/exec', kopruAnahtar:'K'};
  S.harvests = [];
  const sifir = inv('Z1','2026-03-02',[{qty:100,price:20},{qty:0,price:20},{qty:5,price:0}],1700);
  assert.equal(b.api.importInvoice(sifir), true);
  assert.equal(S.harvests.length, 1);
  assert.equal(S.harvests[0].kg, 105);
  const xml = (no, kg) => `<Invoice xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"><cbc:ID>${no}</cbc:ID></Invoice>`;
  b.v.setFetch(async () => ({ok:true, json: async () => ({faturalar: []})}));
  await b.api.kopruCheck(true);
  assert.equal(b.api.gm.rej, 0, b.api.gm.state);
  // importInbox: eksik bilgili fatura sayılır, işlenmiş sayılmaz (Claude içinde)
  const c = await synced(); c.api.state.settings = {urun:'kabak', halciVkn:'1'};
  await inboxCheck(c);
});
async function inboxCheck(b) {
  const S = b.api.state;
  b.api.inbox = [{...inv('BOZ','2026-03-05',[{qty:10,price:20}],180), payable:'abc'}];
  b.api.importInbox();
  assert.equal(b.api.gm.rej, 1);
  assert.ok(!S.invoices.some(i => i.no === 'BOZ'));
  b.api.inbox = [inv('BOZ','2026-03-05',[{qty:10,price:20}],180)];
  b.api.importInbox();
  assert.equal(b.api.gm.rej, 0);
  assert.ok(S.invoices.some(i => i.no === 'BOZ'));
}

test('Excel bütün sezonları "Sezon" sütunuyla alır, net toplam her sezonda sıfırlanır', async () => {
  const b = await boot(), S = b.api.state;
  S.seasons = [{id:'s0',name:'Güz 2025',closed:'2026-01-01'},{id:'s1',name:'Bahar 2026'}];
  S.harvests = [{id:'a',season:'s0',date:'2025-11-01',kg:10,net:111},{id:'b',season:'s1',date:'2026-03-01',kg:20,net:222}];
  S.payments = [{id:'p0',season:'s0',date:'2025-11-02',amount:50,type:'cash'}];
  S.expenses = [{id:'e0',season:'s0',date:'2025-11-03',amount:70,cat:'Gübre'}];
  const x = new TextDecoder().decode(await b.v.buildXlsx().arrayBuffer());
  assert.match(x, /Güz 2025/); assert.match(x, /Bahar 2026/);
  assert.match(x, /<v>111<\/v>/); assert.match(x, /<v>222<\/v>/);
  assert.doesNotMatch(x, /<v>333<\/v>/);   // toplam sezonlar arasında devam etmez
  assert.match(x, />Sezon</);
});

test('Kesinti uyarısı silinen/eski ikinci alıcı faturası için çıkmaz', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const body = src.slice(src.indexOf('function chkBanner'), src.indexOf('\n}\n', src.indexOf('function chkBanner')));
  assert.match(body, /unseen\(activeAyri\(\), 'ayri'\)/);
});

test('Ayarlar kesinti oranını yuvarlamadan gösterir', async () => {
  const b = await boot();
  b.api.state.settings = {kesinti: 12.85};
  assert.match(b.api.ayarAlan(), /value="12,85"/);
});

test('İki açık sezon: yeni fatura görüntülenen sezona girer, birleştirme kayıtları taşır', async () => {
  const b = await boot(), S = b.api.state;
  S.seasons = [{id:'s1',name:'A'},{id:'s2',name:'B'}];
  S.active = 's1';
  assert.equal(b.api.openSeason(), 's1');
  S.harvests = [{id:'x',season:'s2',date:'2026-03-01',kg:1}];
  S.payments = [{id:'p',season:'s2',date:'2026-03-01',amount:5,type:'cash'}];
  S.shipments = [{id:'k',season:'s2',date:'2026-03-01',kasa:1,to:'ana',no:null}];
  assert.match(b.api.vSezon(), /2 sezon aynı anda açık/);
  assert.equal(b.api.mergeSeasons('s1'), true);
  assert.equal(S.seasons.map(s => s.id).join(), 's1');
  assert.equal([S.harvests[0].season, S.payments[0].season, S.shipments[0].season].join(), 's1,s1,s1');
  assert.doesNotMatch(b.api.vSezon(), /aynı anda açık/);
});

test('Ana halciye giden kasa, başka VKN’li faturaya bağlanmaz', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.shipments = [{id:'k1',season:'s1',date:'2026-03-01',kasa:10,to:'ana',toVkn:'9999999999',skip:[],no:null}];
  b.api.importInvoice(inv('V1','2026-03-02',[{qty:100,price:20}],1700));
  assert.equal(S.shipments[0].no, null);
  assert.equal(b.api.shipInvs(S.shipments[0]).length, 0);
  S.shipments.push({id:'k2',season:'s1',date:'2026-03-03',kasa:10,to:'ana',toVkn:'1',skip:[],no:null});
  b.api.importInvoice(inv('V2','2026-03-04',[{qty:100,price:20}],1700));
  assert.equal(S.shipments[1].no, 'V2');
});

test('Ana halci hesabı 0,75 ve 0,01 TL farklarını aynı saymaz', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {halci:'ADL'};
  S.invoices = [inv('F1','2026-03-02',[{qty:1,price:10}],10)];
  for (const amount of [9.25, 9.99]) {
    S.harvests = [{id:'h',season:'s1',date:'2026-03-01',kg:1,price:10,net:amount}];
    const html = b.v.anaCard();
    assert.doesNotMatch(html, /faturalarla aynı/);
  }
});

test('Masraf kategori toplamı sayısal tutarları toplar', async () => {
  const b = await boot(), S = b.api.state;
  S.expenses = [
    {id:'e1',season:'s1',date:'2026-03-01',cat:'Mazot',amount:100},
    {id:'e2',season:'s1',date:'2026-03-02',cat:'Mazot',amount:50}
  ];
  assert.match(b.v.vMasraf(), /₺150/);
});

test('Hasat düzenlemesi korur eski kayıtlı neti calcH ve submitH içinde', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {kesinti:15};
  const h = {id:'h1',season:'s1',date:'2026-03-01',kg:100,price:10,net:872};
  S.harvests = [h]; b.v.ui.edit = {t:'h',id:'h1'};
  const val = (q, value) => { b.nodes[q] = {...(b.nodes[q] || {}), value}; };
  val('#h-date','2026-03-01'); val('#h-kg','100'); val('#h-price','10');
  val('#h-area',''); val('#h-kime',''); val('#h-donum',''); val('#h-kasa','');
  b.v.calcH();
  assert.match(b.nodes['#h-net'].innerHTML, /872/);
  b.v.submitH();
  assert.equal(h.net,872);
});

test('Excel çok ürünlü fatura paylaştırır neti ve eski deductions eksik faturayı alır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak'};
  const mixed = inv('M1','2026-03-02',[{qty:10,price:20}],270);
  mixed.lines.push({item:'DOMATES',qty:'5',price:'20',amount:'100'});
  mixed.gross = '300';
  const old = inv('OLD','2026-03-03',[{qty:1,price:10}],9);
  delete old.deductions;
  S.invoices = [mixed,old];
  const xml = new TextDecoder().decode(await b.v.buildXlsx().arrayBuffer());
  assert.match(xml, /<v>180<\/v>/);
  assert.match(xml, /OLD/);
  assert.doesNotMatch(xml, /DOMATES/);
});

/* ---------- Kararlı sürüm ---------- */
test('Aynı numaralı farklı VKN faturalarında kasa kap toplamları ayrı hesaplanır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = { urun: 'kabak' };
  const a = {...inv('ORTAK-1','2026-03-02',[{qty:10,price:20}],180,{vkn:'111',seller:'Halci A',notes:['Toplam Kap : 10']}), links:[], left:[], ship:[]};
  const c = {...inv('ORTAK-1','2026-03-02',[{qty:10,price:20}],180,{vkn:'222',seller:'Halci B',notes:['Toplam Kap : 10']}), links:[], left:[], ship:[]};
  S.invoices = [a,c];
  S.shipments = [
    {id:'ka',season:'s1',date:'2026-03-01',kasa:10,to:'ana',toVkn:'111',skip:[],no:null},
    {id:'kb',season:'s1',date:'2026-03-01',kasa:10,to:'ana',toVkn:'222',skip:[],no:null}
  ];
  b.api.linkShip('ka', b.api.invKey(a));
  b.api.linkShip('kb', b.api.invKey(c));
  assert.deepEqual(S.shipments.map(s => s.no), ['ORTAK-1','ORTAK-1']);
  assert.equal(S.invoices.map(i => i.ship.join()).join('|'), 'ka|kb');
});

test('Halci hesabı farkı rakamıyla açıklar: başka ürün payı ve faturası gelmemiş hasat', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halci:'ADL', halciVkn:'1'};
  S.harvests = [];
  b.api.importInvoice(inv('K1','2026-03-02',[{qty:100,price:20}],1744));
  const mix = inv('K2','2026-03-03',[{qty:100,price:20}],1800); mix.lines.push({item:'SALATALIK',qty:'10',price:'20',amount:'200'}); mix.gross='2200';
  b.api.importInvoice(mix);
  b.api.importInvoice({...inv('K3','2026-03-04',[{qty:50,price:20}],872), lines:[{item:'SALATALIK',qty:'50',price:'20',amount:'1000'}]});
  S.harvests.push({id:'bekle',season:'s1',date:'2026-03-05',kg:10,price:20,net:174.4});
  assert.equal(b.api.otherShare(S.invoices[1]), 163.64);
  const h = b.api.vTahsilat();
  assert.match(h, /Hasat tablosuyla fark/);
  assert.match(h, /kabak dışı ürün payı/);
  assert.match(h, /1\.035,64/);                 // 163,64 + 872
  assert.match(h, /Faturası henüz gelmemiş 1 hasat/);
  assert.doesNotMatch(h, /Açıklanamayan fark/);
});

test('Kapalı sezonda alınmış yedeğe dönülünce güncel sezon açılır', async () => {
  const b = await boot();
  const d = {...state('f'), seasons:[{id:'s0',name:'Eski',closed:'2026-01-01'},{id:'s1',name:'Yeni'}], active:'s0'};
  assert.equal(await b.api.restoreState(d,'test','Yüklendi'), true);
  assert.equal(b.api.state.active, 's1');
  assert.match(b.api.vSezon(), /Görüntülenen/);
});

test('Fatura listesi olmayan eski kayıtta kayıt hatası uygulamayı bozmaz', async () => {
  const raw = JSON.stringify({...state('local'), invoices: undefined});
  const b = await boot({raw, fail:key});
  b.api.state.harvests.push({id:'x',season:'s1',date:'2026-01-02',kg:1});
  assert.equal(b.api.save('x'), false);
  assert.ok(Array.isArray(b.api.state.invoices));
  assert.doesNotThrow(() => b.api.vTahsilat());
});

test('Kota hatasında sekme birleştirmesi bellekte sahte birleşik kayıt bırakmaz', async () => {
  const b = await boot({fail:key});
  const before = JSON.stringify(b.api.state);
  const other = {...state('local'), expenses:[{id:'e-other',season:'s1',date:'2026-01-02',amount:2}]};
  b.store.set(key, JSON.stringify(other));
  assert.equal(b.v.cache(), false);
  assert.equal(JSON.stringify(b.api.state), before);
});

test('Başarısız yerel kayıt önceden bekleyen bulut değişikliğini korur', async () => {
  const store = new Map([[key, JSON.stringify(state('local'))], [key + '.pending', '1']]);
  const b = await boot({fail:key, store});
  b.api.state.harvests.push({id:'quota',season:'s1',date:'2026-01-02',kg:1});
  assert.equal(b.api.save('kota'), false);
  assert.equal(b.store.get(key + '.pending'), '1');
});

test('Geri yükleme doğrulaması bozuk yardımcı alanları ve kayıt kimliklerini reddeder', async () => {
  const b = await boot(), inv = {no:'F1',date:'2026-02-01',lines:[{qty:1}],deductions:[],links:[],left:[],ship:[]};
  const bad = [
    {...state('f'), ayriKayit:[{...inv,deductions:[null]}]},
    {...state('f'), invoices:[{...inv,notes:{text:'bad'}}]},
    {...state('f'), invoices:[{...inv,addedLines:['0']}]},
    {...state('f'), invoices:[{...inv,date:'2026-02-31'}]},
    {...state('f'), ayriFaturalar:[{...inv,deductions:[null]}]},
    {...state('f'), harvests:[{id:'x',season:'s1',kg:1},{id:'x',season:'s1',kg:2}]},
    {...state('f'), trash:[{t:'invoice',at:'2026-02-01T00:00:00.000Z',item:{id:'x'}}]}
  ];
  for (const d of bad) assert.notEqual(b.api.restoreProblem(d), '');
  const legacy = {...state('legacy'), invoices:[{...inv}]};
  assert.equal(b.api.restoreProblem(legacy), '');
});

test('V24 diğer alıcı faturası ve silinen ödemesi yedekten eksiksiz döner', async () => {
  const b = await boot();
  const data = {...state('legacy'), ayriKayit:[inv('A1','2026-02-01',[{qty:10,price:20}],180)],
    trash:[{t:'t',at:'2026-02-01T00:00:00.000Z',item:{id:'t1',date:'2026-01-02',amount:5}}]};
  assert.equal(b.api.restoreProblem(b.api.ornekVeri()), '');
  assert.equal(b.api.restoreProblem(data), '');
  assert.equal(await b.api.restoreState(data, 'Deneme', 'Yüklendi'), true);
  assert.equal(b.api.ayriList[0].no, 'A1');
  assert.equal(JSON.parse(b.api.fullBackup()).trash[0].item.amount, 5);
});

test('Fatura kontrolü eski hasatlara güncel dönüm ve alan ayarını yazmaz', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {donum:2.75, area:'Yeni sera'};
  const before = JSON.stringify(S.harvests);
  b.api.restoreMissing();
  assert.equal(JSON.stringify(S.harvests), before);
  assert.match(b.v.vHasat(), /id="h-donum"[^>]+value="2,75"/);
});

test('Kasa kesirli veya geçersiz olamaz, Türkçe ondalık sayılar doğru okunur', async () => {
  const b = await boot();
  assert.equal(b.v.parse('1.234,56 ₺'), 1234.56);
  assert.equal(b.v.parse('15.25'), 15.25);
  for (const value of ['Infinity','1e309','12.34,50','0x10']) assert.ok(Number.isNaN(b.v.parse(value)));
  for (const [k,v] of Object.entries({date:'2026-01-03',to:'ana',note:''})) b.nodes['#s-'+k] = {value:v};
  for (const value of ['0,4','-1','2.5','Infinity']) {
    b.nodes['#s-kasa'] = {value}; b.v.submitS();
    assert.equal((b.api.state.shipments || []).length, 0);
  }
  b.nodes['#s-kasa'].value = '12'; b.v.submitS();
  assert.equal(JSON.parse(b.store.get(key)).shipments[0].kasa, 12);
});

test('Kota dolduğunda kasa, ödeme ve eşitleme kopyası korunur', async () => {
  const b = await boot({fail:key});
  const base = JSON.stringify(state('base'));
  b.store.set(key+'.base',base);
  for (const [k,v] of Object.entries({'s-date':'2026-01-03','s-to':'ana','s-kasa':'8','s-note':'','t-date':'2026-01-04','t-amt':'100','t-type':'cash','t-note':''})) b.nodes['#'+k] = {value:v};
  b.v.submitS(); b.v.submitT();
  assert.equal((b.api.state.shipments || []).length, 0);
  assert.equal((b.api.state.tpay || []).length, 0);
  assert.equal(b.store.get(key+'.base'),base);
  assert.doesNotMatch(b.notices.join(' '),/kasa kaydedildi|ödeme kaydedildi/i);
});

test('Ana kayıt henüz gelmediyse diğer alıcı hazır olsa da eksik yedek indirilmez', async () => {
  const b = await boot({cloud:true}); b.ayri([]);
  await b.v.exportBackup();
  assert.equal(b.downloads.length, 0);
  assert.match(b.notices.join(' '),/Bulut kayıtları/);
});

test('Excel yedi sayfada sezon gösterir ve diğer alıcıya tahmini sezon atamaz', async () => {
  const b = await boot(), S = b.api.state;
  S.ayriKayit = [inv('A1','2026-02-01',[{qty:10,price:20}],180)];
  S.tpay = [{id:'t1',date:'2026-02-02',amount:10,type:'cash'}];
  b.v.setAyri();
  const xml = new TextDecoder().decode(await b.v.buildXlsx().arrayBuffer());
  assert.equal((xml.match(/>Sezon</g) || []).length, 7);
  assert.match(xml,/Belirtilmemiş/);
  assert.equal(S.tpay[0].season,undefined);
});

test('Fatura geldikten sonra girilen kasa tek uygun faturaya kendiliğinden bağlanır, hasat kasanın gününü alır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.harvests = []; S.shipments = [];
  b.api.importInvoice(inv('F69','2026-12-12',[{qty:695,price:80}],48483.2,{notes:['Toplam Kap : 1']}));
  b.api.importInvoice(inv('F920','2026-12-14',[{qty:920,price:80}],64179.2,{notes:['Toplam Kap : 1']}));
  S.shipments.push({id:'eski',season:'s1',date:'2026-12-11',kasa:69,to:'ana',skip:[],no:null});
  b.api.linkShip('eski','F69');
  const h69 = S.harvests.find(x => x.kg === 695);
  assert.equal(h69.date, '2026-12-11'); assert.equal(h69.dateFrom, 'ship'); assert.equal(h69.kasa, 69);
  for (const [k,v] of Object.entries({date:'2026-12-12',to:'ana',note:'',kasa:'90'})) b.nodes['#s-'+k] = {value:v};
  b.v.submitS();
  const s = S.shipments.find(x => x.kasa === 90), h = S.harvests.find(x => x.kg === 920);
  assert.equal(s.no, 'F920');
  assert.equal(h.kasa, 90); assert.equal(h.date, '2026-12-12'); assert.equal(h.dateFrom, 'ship');
  assert.equal(JSON.parse(b.store.get(key)).shipments.find(x => x.kasa === 90).no, 'F920');
  b.api.unShip(s.id);
  assert.equal(h.date, '2026-12-14'); assert.equal(h.kasa, null);
});

test('Sonradan girilen kasaya uygun iki fatura varsa kendiliğinden bağlanmaz', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.harvests = []; S.shipments = [];
  b.api.importInvoice(inv('A1','2026-12-13',[{qty:500,price:80}],35000));
  b.api.importInvoice(inv('A2','2026-12-14',[{qty:600,price:80}],42000));
  for (const [k,v] of Object.entries({date:'2026-12-12',to:'ana',note:'',kasa:'50'})) b.nodes['#s-'+k] = {value:v};
  b.v.submitS();
  assert.equal(S.shipments[0].no, null);
  assert.ok(S.harvests.every(h => !h.kasa));
});

test('Tahmini para sadece gösterilir: 0 fiyatlı satırı atlar, kayda ve yedeğe girmez', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.harvests = []; S.shipments = [];
  b.api.importInvoice(inv('F1','2026-12-10',[{qty:780,price:70},{qty:0,price:0}],47611.2));
  const h = S.harvests[0]; h.kasa = 78;
  S.shipments.push({id:'g',season:'s1',date:'2026-12-15',kasa:63,to:'ana',skip:[],no:null});
  b.v.vHasat(); b.api.save('test');
  const kayit = b.store.get(key), yedek = b.api.fullBackup(), durum = JSON.stringify(S);
  const html = b.v.vHasat();
  assert.equal(JSON.stringify(S), durum);
  assert.match(html, /Tahmini <small>\(deneysel\)<\/small>: 63 kasa ≈ 630 kg ≈ <b[^>]*>₺38\.455<\/b>/);
  assert.match(html, /₺70\/kg/);
  assert.equal(b.store.get(key), kayit);
  assert.equal(b.api.fullBackup(), yedek);
  assert.doesNotMatch(yedek, /tahmin/i);
});

test('Açıklamalar ⓘ arkasında, boşken açık; kayda girmez', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak'}; S.shipments = [];
  assert.match(b.v.vHasat(), /data-infobox="kasa">Malı götürdüğün/);
  S.shipments.push({id:'g',season:'s1',date:'2026-12-15',kasa:5,to:'ana',skip:[],no:null});
  assert.match(b.v.vHasat(), /data-infobox="kasa" hidden>Malı götürdüğün/);
  assert.match(b.v.vHasat(), /data-info="kasa"/);
});

test('Kasa kilosu herkesin kendi kayıtlarından: 20 kg kasalıda tahmin 20 kg ile yapılır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.harvests = []; S.shipments = [];
  b.api.importInvoice(inv('D1','2026-12-10',[{qty:1000,price:30}],26160));
  S.harvests[0].kasa = 50;
  S.shipments.push({id:'g',season:'s1',date:'2026-12-15',kasa:10,to:'ana',skip:[],no:null});
  assert.match(b.v.vHasat(), /10 kasa ≈ 200 kg ≈ <b[^>]*>₺5\.232<\/b>/);
});

test('Faturası olmayan yeni kullanıcı tahmin için fiyat ve kasa kilosunu yazabilir', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', kesinti:10}; S.harvests = []; S.invoices = []; S.shipments = [{id:'g',season:'s1',date:'2026-12-15',kasa:20,to:'ana',skip:[],no:null}];
  assert.match(b.v.vHasat(), /data-tfiyat="1">Yaz</);
  b.store.set(key + '.tahminFiyat', '50'); b.store.set(key + '.tahminKasaKg', '15');
  const durum = JSON.stringify(S), html = b.v.vHasat();
  assert.match(html, /20 kasa ≈ 300 kg ≈ <b[^>]*>₺13\.500<\/b>/);
  assert.equal(JSON.stringify(S), durum);
});

test('50 kg çuvalla çalışanda faturadaki gerçek kap sayısı kullanılır, ADL tipi "1 kap" yok sayılır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.harvests = [{id:'e',season:'s1',date:'2026-12-01',kg:2500,price:10,net:21800,kasa:50}]; S.shipments = [];
  S.shipments.push({id:'fazla',season:'s1',date:'2026-12-10',kasa:25,to:'ana',skip:[],no:null});
  b.api.importInvoice(inv('P1','2026-12-11',[{qty:1000,price:10}],8720,{notes:['Toplam Kap : 20']}));
  assert.equal(S.shipments[0].no, null);           // 20 çuvallık faturaya 25 çuval bağlanmaz
  b.api.linkShip('fazla','P1');
  assert.equal(S.shipments[0].no, null);
  S.shipments.push({id:'dogru',season:'s1',date:'2026-12-10',kasa:20,to:'ana',skip:[],no:null});
  b.api.linkShip('dogru','P1');
  assert.equal(S.shipments[1].no, 'P1');
});

test('Kilosu hiç tutmayan faturaya kasa kendiliğinden bağlanmaz, elle bağlanabilir', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'}; S.shipments = [];
  S.harvests = [{id:'e',season:'s1',date:'2026-11-01',kg:1000,price:20,net:17440,kasa:100}]; // kasa ≈ 10 kg
  b.api.importInvoice(inv('B1','2026-12-14',[{qty:1500,price:80}],104640));
  for (const [k,v] of Object.entries({date:'2026-12-12',to:'ana',note:'',kasa:'30'})) b.nodes['#s-'+k] = {value:v};
  b.v.submitS();                                    // 30 kasa ≈ 300 kg, fatura 1.500 kg
  assert.equal(S.shipments[0].no, null);
  b.api.linkShip(S.shipments[0].id, 'B1');          // elle seçilirse bağlanır
  assert.equal(S.shipments[0].no, 'B1');
});

test('Fatura gelince tek bekleyen kasa, kilosu tutmuyorsa kendiliğinden bağlanmaz; tutuyorsa bağlanır', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', halciVkn:'1'};
  S.harvests = [{id:'e',season:'s1',date:'2026-11-01',kg:1000,price:20,net:17440,kasa:100}];
  S.shipments = [{id:'k30',season:'s1',date:'2026-12-12',kasa:30,to:'ana',skip:[],no:null}];
  b.api.importInvoice(inv('C1','2026-12-13',[{qty:1500,price:80}],104640));
  assert.equal(S.shipments[0].no, null);
  b.api.importInvoice(inv('C2','2026-12-14',[{qty:310,price:80}],21626));
  assert.equal(S.shipments[0].no, 'C2');
});

for (const cloud of [false, true]) test('Yenilikler yalnızca menüden açılır ve kayıt yazmaz, bulut ' + cloud, async () => {
  const b = await boot({cloud});
  const before = [...b.store], writes = b.writes.length;
  assert.doesNotMatch(b.v.vHasat(), /Yenilikler/);
  b.nodes['#more'].onclick();
  assert.match(b.nodes.dialog.innerHTML, /id="m-yeni"/);
  b.nodes['#m-yeni'].onclick();
  const d = b.nodes.dialog;
  assert.match(d.innerHTML, /Yenilikler/);
  assert.match(d.innerHTML, /data-close>Tamam/);
  d.click({target:{closest: q => q === '[data-close]'}});
  assert.ok(d.removed);
  assert.doesNotMatch(b.v.vHasat(), /Yenilikler/);
  assert.deepEqual([...b.store], before);
  assert.equal(b.writes.length, writes);
  const next = await boot({cloud, store:b.store});
  assert.doesNotMatch(next.v.vHasat(), /Yenilikler/);
});

test('Eski yenilik ayarları iki telefon arasında çakışmadan korunur', async () => {
  const b = await boot(), S = b.api.state;
  S.settings = {urun:'kabak', yeniGoruldu:'25.4'};
  assert.doesNotMatch(b.v.vHasat(), /Uygulama güncellendi/);
  const base = {...state('x'), settings:{}}, mine = {...state('x'), settings:{yeniGoruldu:'25.4'}}, theirs = {...state('x'), settings:{yeniGoruldu:'25.10'}};
  const r = b.api.merge3(base, mine, theirs);
  assert.equal(r.data.settings.yeniGoruldu, '25.10');
  assert.equal(r.clash.length, 0);
});

const cift = async (hs, set = {}) => { const b = await boot(), S = b.api.state; S.settings = {urun:'kabak', halciVkn:'1', halci:'ADL', kesinti:12.8, ...set}; S.shipments = [];
  S.harvests = hs.map(h => ({season:'s1', price:80, net:35000, ...h})); return [b, S]; };
const kgT = S => S.harvests.reduce((t, h) => t + Number(h.kg), 0);
for (const [ad, h] of Object.entries({
  'kilosu biraz farklı': {id:'m', date:'2026-12-14', kg:510, kasa:50}, 'faturası 11 gün sonra gelen': {id:'m', date:'2026-12-05', kg:515, kasa:50},
  'kime alanı farklı': {id:'m', date:'2026-12-14', kg:515, kasa:50, kime:'705'}, 'kapanmış sezondaki': {id:'m', date:'2026-12-14', kg:515, kasa:50, season:'eski'}
})) test('Fatura iki kez yazılmaz, sorulur: ' + ad + ' hasat', async () => {
  const [b, S] = await cift([h]); if (h.season) S.seasons.unshift({id:'eski', name:'Eski', closed:'2026-12-15'});
  assert.ok(b.api.importInvoice(inv('C1', '2026-12-16', [{qty:515, price:80}], 35926.4)));
  const i = S.invoices[0], once = JSON.stringify(S.harvests);
  assert.equal(S.harvests.length, 1); assert.equal(i.added, null);
  assert.match(b.v.vHasat(), /Bu, elle girdiğin hasat mı/);
  const [a] = b.api.hasatAday(i); assert.equal(a.h.id, 'm'); assert.equal(JSON.stringify(S.harvests), once);
  b.api.hasadaBagla(i, a.h, a.ks);
  assert.equal(S.harvests.length, 1); assert.equal(kgT(S), 515); assert.equal(S.harvests[0].net, 35926.4);
  assert.equal(S.harvests[0].date, h.date); assert.equal(S.harvests[0].kasa, 50);
  assert.equal(i.season, h.season || 's1'); assert.equal(b.api.acikSatir(i).length, 0);
  assert.doesNotMatch(b.v.vHasat(), /cevabını bekliyor/);
});
test('Sorulan fatura ayrı hasat olarak da eklenebilir; ilgisiz ya da Tarsus hasadı sorulmaz', async () => {
  const [b, S] = await cift([{id:'m', date:'2026-12-14', kg:510}]);
  b.api.importInvoice(inv('C2', '2026-12-16', [{qty:515, price:80}], 35926.4));
  assert.ok(b.api.tabloyaEkle(S.invoices[0])); assert.equal(kgT(S), 1025); assert.equal(b.api.tabloyaEkle(S.invoices[0]), false); assert.equal(S.harvests.length, 2);
  const [c, T] = await cift([{id:'x', date:'2026-12-14', kg:300}, {id:'t', date:'2026-12-14', kg:515, kime:'Tarsus'}, {id:'e', date:'2026-11-20', kg:510}], {ayri:'Tarsus'});
  c.api.importInvoice(inv('C3', '2026-12-16', [{qty:500, price:80}], 34880));
  assert.equal(T.harvests.length, 4); assert.equal(c.api.acikSatir(T.invoices[0]).length, 0);
});
test('Çok satırlı fatura toplam kilosu tutan tek hasada bağlanır; kasa da bağlanabilir', async () => {
  const [b, S] = await cift([{id:'m', date:'2026-12-14', kg:218}]);
  b.api.importInvoice(inv('C4', '2026-12-15', [{qty:85, price:15}, {qty:133, price:20}], 3431.32));
  const i = S.invoices[0], [a] = b.api.hasatAday(i); b.api.hasadaBagla(i, a.h, a.ks);
  assert.equal(S.harvests.length, 1); assert.equal(S.harvests[0].net, 3431.32); assert.equal(S.harvests[0].lines.length, 2); assert.equal(b.api.acikSatir(i).length, 0);
  assert.equal(b.api.restoreMissing(), 0); assert.equal(b.api.restoreProblem(JSON.parse(JSON.stringify(S))), '');
});
test('Ürün adı değişince ya da faturalı hasat silinince çıkış yolu görünür; çift geri getirilemez', async () => {
  const [b, S] = await cift([], {urun:'domates'});
  b.api.importInvoice(inv('C5', '2026-12-16', [{qty:515, price:80}], 35926.4)); assert.equal(S.harvests.length, 0);
  S.settings.urun = 'kabak'; assert.match(b.v.vHasat(), /data-addinv/);
  b.api.tabloyaEkle(S.invoices[0]); assert.equal(S.harvests[0].net, 35926.4);
  const id = S.harvests[0].id; b.v.remove('h', id);
  assert.match(b.v.vHasat(), /data-copten/); assert.doesNotMatch(b.v.vHasat(), /cevabını bekliyor/);
  const T = b.api.state; T.harvests.push({id:'m', season:'s1', date:'2026-12-14', kg:515, price:80, net:1});
  const [a] = b.api.hasatAday(T.invoices[0]); b.api.hasadaBagla(T.invoices[0], a.h, a.ks);
  assert.equal(b.v.restoreTrash('h', T.trash[0].at, id), false); assert.equal(T.harvests.length, 1);
});
test('Faturası önce gelmiş hasat elle yazılınca sorulur; "ayrı" denince eklenir', async () => {
  const [b, S] = await cift([]); b.api.importInvoice(inv('C6', '2026-12-16', [{qty:515, price:80}], 35926.4));
  for (const [k, v] of Object.entries({date:'2026-12-14', kg:'510', price:'80', area:'', kime:'', donum:'', kasa:'52'})) b.nodes['#h-' + k] = {value:v};
  b.v.submitH(); assert.equal(S.harvests.length, 1);
  b.nodes['#ay-ayni'].onclick(); assert.equal(S.harvests.length, 1); assert.equal(S.harvests[0].date, '2026-12-14'); assert.equal(S.harvests[0].kasa, 52); assert.equal(S.harvests[0].kg, 515);
  b.v.submitH(); b.nodes['#ay-ayri'].onclick(); assert.equal(S.harvests.length, 2);
  assert.equal(b.api.faturaliAyni('2026-12-20', 510, null), null); assert.equal(b.api.faturaliAyni('2026-12-14', 510, 'Başka'), null);
});
test('Kime kutusu halcinin adıyla gelir; iade faturası hesaba girmez ama haber verilir', async () => {
  const [b, S] = await cift([{id:'m', date:'2026-12-01', kg:100, kime:'358'}]);
  assert.match(b.v.vHasat(), /id="h-kime"[^>]*value="ADL"/);
  b.api.importInvoice(inv('C7', '2026-12-16', [{qty:900, price:80}], 60000));
  assert.equal(b.api.importInvoice(inv('C8', '2026-12-16', [{qty:515, price:80}], 35926.4, {type:'IADE'})), false);
  assert.equal(S.invoices.length, 1); assert.match(b.v.vHasat(), /İade faturası geldi \(C8\)/);
});

test('İki günün hasadı tek faturada, kilo biraz farklı: sorulur, bağlanınca toplam faturayla aynı olur', async () => {
  const [b, S] = await cift([{id:'a', date:'2026-12-13', kg:300}, {id:'c', date:'2026-12-14', kg:220}]);
  b.api.importInvoice(inv('D1', '2026-12-16', [{qty:515, price:75}], 33000));
  const i = S.invoices[0], [a] = b.api.hasatAday(i);
  assert.equal(S.harvests.length, 2); assert.equal(a.hs.length, 2); assert.match(b.v.vHasat(), /hasatların toplamı mı/);
  b.api.hasadaBagla(i, a.hs, a.ks);
  assert.equal(kgT(S), 515); assert.equal(Math.round(S.harvests.reduce((t, h) => t + h.net, 0) * 100), 3300000); assert.equal(b.api.acikSatir(i).length, 0);
  b.v.remove('h', 'c'); assert.match(b.v.vHasat(), /Tabloda yok/); assert.match(b.v.vHasat(), /data-copten="c"/);
});
test('Cevap bekleyen fatura Tahsilat farkında adıyla görünür', async () => {
  const [b, S] = await cift([{id:'m', date:'2026-12-14', kg:510}]);
  b.api.importInvoice(inv('D2', '2026-12-16', [{qty:515, price:80}], 35926.4));
  assert.match(b.v.anaCard(), /Tabloya bağlanmamış 1 fatura/); assert.doesNotMatch(b.v.anaCard(), /Açıklanamayan/);
});
test('Rastgele hasat ve faturalar: cevaplanınca açık satır kalmaz, net faturalarla tutar, yedek geri yüklenebilir', async () => {
  let R = 11; const rnd = n => { R = (R * 1103515245 + 12345) % 2147483648; return Math.floor(R / 65536) % n; };
  for (let t = 0; t < 120; t++) {
    const gun = () => '2026-12-' + String(1 + rnd(20)).padStart(2, '0');
    const [b, S] = await cift([...Array(rnd(7))].map((_, k) => ({id:'h' + k, date:gun(), kg:100 + rnd(12) * 25, price:[70, 80, null][rnd(3)], kime:['', '705', 'ADL'][rnd(3)], season:rnd(6) ? 's1' : 'eski'})));
    S.seasons.unshift({id:'eski', name:'Eski', closed:'2026-12-10'});
    const el = S.harvests.length;
    for (let k = 0; k < 6; k++) { const L = [...Array(1 + rnd(3))].map(() => ({qty:50 + rnd(15) * 25, price:70 + rnd(2) * 10})), g = L.reduce((x, l) => x + l.qty * l.price, 0);
      assert.ok(b.api.importInvoice(inv('R' + k, gun(), L, Math.round(g * 87.2) / 100))); }
    const evet = rnd(3) > 0;
    for (const i of S.invoices) for (let q = 0; q < 5 && b.api.acikSatir(i).length; q++) { const a = b.api.hasatAday(i)[0]; if (evet && a) b.api.hasadaBagla(i, a.hs, a.ks); else b.api.tabloyaEkle(i); }
    b.v.vHasat(); b.v.anaCard();
    const ids = S.invoices.map(i => new Set([...i.links.flatMap(L => L.harvestIds), ...(i.added ? [i.added] : [])]));
    ids.forEach((x, k) => { assert.equal(b.api.acikSatir(S.invoices[k]).length, 0);
      const hs = S.harvests.filter(h => x.has(h.id)); assert.equal(hs.length, x.size);
      assert.ok(Math.abs(hs.reduce((n, h) => n + Number(h.net), 0) - Number(S.invoices[k].payable)) < .06, 'net ' + t + '/' + k); });
    const all = ids.flatMap(x => [...x]); assert.equal(new Set(all).size, all.length, 'bir hasat iki faturada');
    assert.equal(b.api.restoreProblem(JSON.parse(JSON.stringify(S))), ''); assert.equal(b.api.restoreMissing(), 0); assert.ok(S.harvests.length >= el);
  }
});

test('Ürün adı sonradan daraltılınca tabloya girmiş satırlar ürün dışı sayılmaz', async () => {
  const [b, S] = await cift([], {urun:'salatalık'}), f = inv('E1', '2026-12-16', [{qty:296, price:35}, {qty:48, price:35}], 10498.88); f.lines[0].item = 'SALATALIK'; f.lines[1].item = 'SALATALIK SİLÖR';
  b.api.importInvoice(f); S.settings.urun = 'Silor';
  for (const eski of [false, true]) { if (eski) delete S.invoices[0].addedLines;
    assert.equal(b.api.otherShare(S.invoices[0]), 0); assert.doesNotMatch(b.v.anaCard(), /Açıklanamayan|dışı ürün payı/); }
  const g = inv('E2', '2026-12-18', [{qty:100, price:10}, {qty:100, price:10}], 1744); g.lines[0].item = 'SALATALIK'; g.lines[1].item = 'SİLOR';
  b.api.importInvoice(g); assert.equal(b.api.otherShare(S.invoices[1]), 872);
});

const gunOnce = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
test('Kayıt kontrolü sorunları bulur, hiçbir kaydı değiştirmez', async () => {
  const K = [10, 10, 11, 9, 10].map((k, n) => ({id:'n' + n, date:gunOnce(40 + n * 2), kg:500 + n * 60, kasa:Math.round((500 + n * 60) / k), invoiceNo:'X' + n}));
  const [b, S] = await cift([...K, {id:'a', date:gunOnce(2), kg:300, net:9000}, {id:'c', date:gunOnce(2), kg:300, net:9000}, {id:'eski', date:gunOnce(20), kg:900, lines:[{item:'KABAK', qty:'900', price:'80', amount:'72000'}]}, {id:'ileri', date:gunOnce(-3), kg:410, net:9000},
    {id:'kasa', date:gunOnce(1), kg:700, kasa:7}, {id:'bos', date:gunOnce(1), kg:111, price:null, net:0}, {id:'cok', date:gunOnce(1), kg:10, price:50, net:5000}, {id:'fiyat', date:gunOnce(1), kg:222, price:800, net:1}]);
  S.payments = [1, 2].map(n => ({id:'p' + n, season:'s1', date:gunOnce(5), amount:1000, type:'cash'}));
  S.invoices = [0, 1, 2].map(n => inv('K' + n, gunOnce(45 - n), [{qty:1, price:1}], 1)); S.invoices.forEach(i => { i.links = []; i.added = 'n0'; i.addedLines = [0]; });
  const once = JSON.stringify(S), L = b.api.kontrol(), bul = t => (L.find(x => t.test(x.t)) || {l:[]}).l.map(x => x.h || x.y);
  assert.equal(JSON.stringify(S), once);
  assert.deepEqual([...bul(/iki kez yazılmış olabilir/)].length, 1); assert.equal([...bul(/faturası gelmedi/)].join(), 'eski'); assert.equal([...bul(/ileride/)].join(), 'ileri');
  assert.equal([...bul(/Kasa sayısı/)].join(), 'kasa'); assert.equal([...bul(/Tutarı yok/)].join(), 'bos'); assert.equal([...bul(/büyük/)].join(), 'cok'); assert.equal([...bul(/Fiyat o günlere/)].join(), 'fiyat'); assert.equal(bul(/iki tahsilat/).length, 1);
});
test('Kayıt kontrolü temiz kayıtta susar; bilerek ayrılan ürün uyarı vermez, dar ürün adı verir', async () => {
  const [b, S] = await cift([]);
  const f = inv('T1', gunOnce(3), [{qty:100, price:10}, {qty:50, price:10}], 1300); f.lines[1].item = 'SALATALIK'; b.api.importInvoice(f);
  assert.equal(b.api.kontrol().length, 0);
  f.lines[0].item = 'SALATALIK SİLOR'; S.invoices[0].lines = f.lines; S.settings.urun = 'silor';
  assert.ok(b.api.kontrol().some(x => /Ürün adı/.test(x.t)));
});
test('Yedek uyarısı: hiç yedek yoksa açıkça uyarır, yeni yedekte ya da çalışan Drive yedeğinde susar', async () => {
  const [b, S] = await cift([1, 2, 3, 4, 5, 6].map(n => ({id:'y' + n, date:gunOnce(n), kg:100 * n, created:gunOnce(n) + 'T08:00:00Z'})));
  assert.match(b.api.bkBanner(), /Hiç yedeğin yok/); assert.match(b.api.bkBanner(), /6 kaydın/);
  S.settings.lastExport = gunOnce(30); assert.match(b.api.bkBanner(), /30 gün önce/); assert.match(b.api.bkBanner(), /6 kayıt sadece bu telefonda/);
  S.settings.lastDrive = gunOnce(1); assert.equal(b.api.bkBanner(), '');
  delete S.settings.lastDrive; S.settings.lastExport = gunOnce(2); assert.equal(b.api.bkBanner(), '');
});

/* ---------- Sürüm 26 ---------- */
const kopya = (id, gun, n) => ({id, at: gun + 'T08:00:00.000Z', day: gun, why: 'x', counts: {}, state: {...state('y'), harvests: Array.from({length: n}, (_, i) => ({id: 'y' + i, season: 's1', date: '2026-01-01', kg: 1}))}});
test('S26: art arda geri yükleme önceki günlerin yedeklerini ve en dolu yedeği silmez', async () => {
  const b = await boot(); b.store.set(backups, JSON.stringify([kopya('g1', gunOnce(1), 5), kopya('g2', gunOnce(2), 90), kopya('g3', gunOnce(3), 4)]));
  for (let i = 0; i < 6; i++) assert.equal(await b.api.restoreState(state('f' + i), 'Test', 'Yüklendi'), true);
  const ids = JSON.parse(b.store.get(backups)).map(x => x.id);
  assert.equal(ids.length, 5); assert.ok(ids.includes('g1') && ids.includes('g2'), ids.join());
});
test('S26: günler geçse de geri yükleme öncesi son güvenlik kopyası durur', async () => {
  const b = await boot(); b.store.set(backups, JSON.stringify([kopya('onceki-1', gunOnce(9), 3), ...[4, 3, 2, 1].map(n => kopya('g' + n, gunOnce(n), 9))].reverse()));
  for (const n of ['a', 'b']) b.v26.lbkSave('g-' + n, b.api.state, 'Günlük');
  assert.ok(JSON.parse(b.store.get(backups)).some(x => x.id === 'onceki-1'));
});
/* Gerçek tarayıcı gibi toplam karakter sınırı olan depo */
const kotali = (sinir, ilk) => { const m = new Map(ilk), say = () => [...m].reduce((t, [k, v]) => t + k.length + v.length, 0), set = m.set.bind(m);
  m.set = (k, v) => { const eski = m.get(k); set(k, v); if (say() > sinir) { if (eski === undefined) m.delete(k); else set(k, eski); throw Error('QuotaExceededError'); } return m; }; m.say = say; return m; };
test('S26: yedekler depoyu doldurmuşsa yeni hasat yine kaydedilir, en az bir yedek kalır', async () => {
  const ana = JSON.stringify(state('local')), yed = JSON.stringify([1, 2, 3].map(n => kopya('g' + n, gunOnce(n), 20)));
  const store = kotali(key.length + ana.length + backups.length + yed.length + 5, [[key, ana], [backups, yed]]);
  const b = await boot({store}); b.api.state.harvests.push({id: 'yeni', season: 's1', date: '2026-01-02', kg: 5});
  assert.equal(b.api.save('x'), true); assert.ok(JSON.parse(store.get(key)).harvests.some(h => h.id === 'yeni'));
  const l = JSON.parse(store.get(backups)); assert.ok(l.length >= 1 && l.some(x => x.id === 'g1'));
});
test('S26: yer yokken başarısız geri yükleme eski yedeği silmez', async () => {
  const ana = JSON.stringify(state('local')), eski = JSON.stringify([kopya('g1', gunOnce(1), 30)]), buyuk = state('b'); buyuk.harvests = Array.from({length: 60}, (_, i) => ({id: 'b' + i, season: 's1', date: '2026-01-01', kg: 1}));
  const store = kotali(key.length + ana.length + backups.length + eski.length + 60, [[key, ana], [backups, eski]]);
  const b = await boot({store}); assert.equal(await b.api.restoreState(buyuk, 'Test', 'Yüklendi'), false);
  assert.equal(b.saved(), 'local'); assert.ok(JSON.parse(store.get(backups)).some(x => x.id === 'g1'));
});
test('S26: liste olmayan bozuk yedek kaydı yeni yedeği engellemez', async () => {
  const b = await boot(); b.store.set(backups, '{"a":1}'); assert.equal(await b.api.restoreState(state('f'), 'Test', 'Yüklendi'), true);
});
test('S26: iki sekme tam aynı anda yazarsa ezilen kayıt geri eklenir', async () => {
  /* A, B'nin yazdığını henüz görmüyor: kendi deposunun eski haliyle yazar, sonra yazdıkları ortak depoya düşer */
  const store = new Map([[key, JSON.stringify(state('local'))]]), eski = new Map(store), a = await boot({store: eski}), b = await boot({store});
  const M = (id, amount) => ({id, season: 's1', date: '2026-01-02', cat: 'Diğer', amount});
  b.api.state.expenses.push(M('B', 15000)); b.api.save('B');
  a.api.state.expenses.push(M('A', 10000)); a.api.save('A'); const tasi = (x, y) => { for (const [k, v] of x) if (k === key || k.startsWith(key + '.yazim')) y.set(k, v); }; tasi(eski, store);
  b.storageEvent(); assert.deepEqual(JSON.parse(store.get(key)).expenses.map(x => x.id).sort(), ['A', 'B']);
  tasi(store, eski); a.storageEvent(); a.api.save('A'); assert.equal(JSON.parse(eski.get(key)).expenses.length, 2);
});
test('S26: bir sekmede kaldırılan sezona diğerinde girilen masraf sahipsiz kalmaz', async () => {
  const b = await boot(), ilk = state('x'); ilk.seasons.push({id: 's2', name: 'İkinci', closed: null});
  const A = structuredClone(ilk), B = structuredClone(ilk); A.seasons.pop(); B.expenses.push({id: 'm', season: 's2', amount: 1500, date: '2026-01-01', cat: 'x'});
  for (const [m, t] of [[A, B], [B, A]]) { const o = b.api.merge3(ilk, m, t, {}, true); assert.ok(o.data.seasons.some(s => s.id === 's2')); assert.equal(o.data.expenses.length, 1); assert.equal(b.api.restoreProblem(o.data), ''); }
});
test('S26: bir cihazda elle hasada bağlanan, diğerinde kendiliğinden eklenen fatura çift sayılmaz', async () => {
  const b = await boot(), ilk = state('x'), A = structuredClone(ilk), B = structuredClone(ilk), f = {no: 'F1', vkn: '1', date: '2026-01-05', lines: [{item: 'KABAK', qty: '500'}]};
  A.harvests.push({id: 'elle', season: 's1', date: '2026-01-05', kg: 500, net: 13080, created: 'a', updated: 'b'}); A.invoices = [{...f, links: [{line: 0, harvestIds: ['elle']}], added: null}];
  B.harvests.push({id: 'oto', season: 's1', date: '2026-01-05', kg: 500, net: 13080, invoiceNo: 'F1', created: 'c', updated: 'c'}); B.invoices = [{...f, links: [], added: 'oto'}];
  for (const [m, t] of [[A, B], [B, A]]) { const o = b.api.merge3(ilk, m, t, {}, true); assert.equal(o.data.harvests.filter(h => h.kg === 500).map(h => h.id).join(), 'elle'); }
});
test('S26: eksik faturalı hasat eski kimliğiyle geri gelir', async () => {
  const b = await boot(), S = b.api.state, f = inv('E1', '2026-01-05', [{qty: 100, price: 18}], 1800, {season: 's1', added: 'eski-id', addedLines: [0], links: []}); S.invoices = [f];
  b.api.restoreMissing(); assert.ok(S.harvests.some(h => h.id === 'eski-id'));
});
test('S26: hızlı geri al, faturası başka hasada bağlanmış hasadı ikinci kez saydırmaz', async () => {
  const b = await boot(), S = b.api.state; S.invoices = [inv('E1', '2026-01-05', [{qty: 100, price: 18}], 1800, {added: null, deleted: ['silinen'], links: [{line: 0, harvestIds: ['local']}]})];
  b.v.undoRemoved('h', {id: 'silinen', season: 's1', date: '2026-01-05', kg: 100, net: 1800}, 'x', 0); assert.ok(!S.harvests.some(h => h.id === 'silinen'));
});
test('S26: çakışmada yeniden denenen tahsilat bir kez kaydedilir', async () => {
  const b = await boot(), S = b.api.state; S.expenses = [{id: 'm', season: 's1', date: '2026-01-01', amount: 1, cat: 'x'}]; b.api.save();
  const o = JSON.parse(b.store.get(key)); o.expenses[0].amount = 2; b.store.set(key, JSON.stringify(o)); S.expenses[0].amount = 3;
  Object.assign(b.nodes, {'#p-amount': {value: '50000'}, '#p-date': {value: '2026-01-02'}, '[data-ptype].on': {dataset: {ptype: 'cash'}}}); for (const q of ['due', 'party', 'status', 'no', 'bank', 'note']) b.nodes['#p-' + q] = {value: ''}; b.nodes['#err'] = {};
  b.v26.submitP(); b.v26.submitP(); b.v26.submitP(); assert.equal(b.api.state.payments.length, 1);
});
test('S26: açık kalmış "örnek verileri sil" penceresi gerçek kaydı silmez', async () => {
  const b = await boot(); b.api.state.settings.ornek = true; b.v26.ornekSil(); delete b.api.state.settings.ornek; b.api.save();
  await b.nodes['#ok'].onclick(); await tick(); assert.equal(b.saved(), 'local');
});
test('S26: uygulama, tarihsiz ya da saat dilimli ikinci alıcı faturası olan kendi yedeğini kabul eder', async () => {
  const b = await boot(); for (const date of [null, '2026-12-03+03:00', '2026-12-03']) { const s = state('x'); s.ayriKayit = [inv('K', date, [{qty: 1, price: 1}], 1)]; assert.equal(b.api.restoreProblem(s), '', String(date)); }
  const kotu = state('x'); kotu.harvests[0].date = '2026-01-01T<img src=x>'; assert.equal(b.api.restoreProblem(kotu), 'hasat');
});
test('S26: 0.500 yarımdır, 1.500 bin beş yüzdür', async () => {
  const p = (await boot()).v.parse; assert.equal(p('0.500'), .5); assert.equal(p('1.500'), 1500); assert.equal(p('12.500,5'), 12500.5); assert.equal(p('0,5'), .5);
});
test('S26: Excel bozuk hücre üretmez, miktar Türkçe okunur; CSV yazıyı formül saymaz', async () => {
  const b = await boot(), S = b.api.state, m = (id, qty) => ({id, season: 's1', date: '2026-01-01', cat: 'x', desc: 'd', qty, unit: 'lt', amount: 5}); S.expenses = [m('a', '12,5'), m('b', '1.000'), m('c', '2 kova')];
  const x = await b.v.buildXlsx().text(); assert.doesNotMatch(x, /NaN/); assert.match(x, /<v>12\.5<\/v>/); assert.match(x, /<v>1000<\/v>/); assert.match(x, /2 kova/);
  assert.equal(b.v26.csvCell('=2+2'), "'=2+2"); assert.equal(b.v26.csvCell(-5), '-5'); assert.equal(b.v26.csvCell('kabak'), 'kabak');
});
test('S26: faturanın kasası iki hasada birden yazılmaz', async () => {
  const b = await boot(), S = b.api.state; S.shipments = [{id: 'k', season: 's1', date: '2026-01-04', kasa: 80, to: 'ana', no: 'F'}]; S.harvests = [{id: 'h1', season: 's1', date: '2026-01-04', kg: 500, kasa: 80}];
  const f = inv('F', '2026-01-05', [{qty: 500, price: 30}, {qty: 300, price: 35}], 20000, {ship: ['k'], links: [{line: 0, harvestIds: ['h1']}]}); S.invoices = [f];
  b.v26.harvestFromLines(f, [1], 9000); assert.equal(S.harvests.reduce((t, h) => t + (h.kasa || 0), 0), 80);
});
test('S26: sezonsuz eski fatura yeni sezonun borcuna eklenmez', async () => {
  const b = await boot(), S = b.api.state; S.seasons = [{id: 'e', name: 'Eski', start: '2025-01-01', closed: '2026-01-15'}, {id: 's1', name: 'Yeni', start: '2026-01-16', closed: null}];
  assert.equal(b.v26.invSeason(inv('Z', '2025-11-10', [{qty: 1, price: 1}], 1)), 'e');
});
test('S26: ikinci alıcının iade faturası gelir sayılmaz', async () => {
  const b = await boot(), S = b.api.state; S.settings = {ayri: 'Koop', ayriVkn: '1'}; S.ayriKayit = [inv('A', '2026-01-05', [{qty: 500, price: 30}], 13080), inv('B', '2026-01-06', [{qty: 100, price: 30}], 2616, {type: 'IADE'})];
  b.v.setAyri(); const h = b.v.vAyri(); assert.match(h, /13\.080,00/); assert.doesNotMatch(h, /15\.696/); assert.match(h, /1 iade faturası/);
});
test('S26: haftalık grafik ve ay toplamları kayıtlarla tutar, hiçbir kaydı değiştirmez', async () => {
  const b = await boot(), S = b.api.state; S.harvests = Array.from({length: 40}, (_, i) => ({id: 'h' + i, season: 's1', date: gunOnce(i), kg: 10, net: 100, price: 11})); S.shipments = []; const once = JSON.stringify(S);
  assert.equal(b.v26.haftalar(S.harvests).reduce((t, x) => t + x.kg, 0), 400); const h = b.v.vHasat(); assert.match(h, /Haftalık hasat/); assert.match(h, /Daha fazla göster · 10 kayıt/); assert.equal(JSON.stringify(S), once);
  assert.equal(b.v26.TL(-5), '−₺5,00');
});
test('S26: kayıtlar boşken telefondaki yedek ilk ekranda gösterilir', async () => {
  const b = await boot({raw: JSON.stringify({...state('x'), harvests: []})}); assert.doesNotMatch(b.v26.vKurulum(), /yedeğin var/); b.store.set(backups, JSON.stringify([kopya('g1', gunOnce(1), 7)])); assert.match(b.v26.vKurulum(), /yedeğin var/);
});
test('S26: diğer sekmenin görüp sildiği kayıt geri dirilmez, sekmeler birbirini tetiklemez', async () => {
  const store = new Map([[key, JSON.stringify(state('local'))]]), a = await boot({store}), b = await boot({store});
  a.api.state.payments.push({id: 'P', season: 's1', date: '2026-01-02', amount: 5000, type: 'cash'}); a.api.save('A'); b.storageEvent(); assert.equal(b.api.state.payments.length, 1);
  b.api.state.payments = []; b.api.save('B');
  for (let i = 0; i < 6; i++) { const once = store.get(key); a.storageEvent(); b.storageEvent(); assert.equal(store.get(key), once); }
  assert.equal(JSON.parse(store.get(key)).payments.length, 0); assert.equal(a.api.state.payments.length, 0);
});
test('S26: ilk denemesi sonradan kaydolmuş tahsilat, yeni girilen tahsilatla silinmez', async () => {
  const b = await boot(), S = b.api.state, P = (id, amount) => ({id, season: 's1', date: '2026-01-02', amount, type: 'cash', created: id});
  b.v26.ui.deneme = {}; b.v26.yeniEkle('p', S.payments, P('ilk', 5000)); b.api.save('x'); // arka planda kaydedildi, deneme temizlenmedi
  b.v26.yeniEkle('p', S.payments, P('ikinci', 7000)); assert.equal(S.payments.map(x => x.amount).join(), '5000,7000');
  b.v26.yeniEkle('p', S.payments, P('uc', 7500)); assert.equal(S.payments.map(x => x.amount).join(), '5000,7500'); // kaydedilmemiş denemenin düzeltilmesi
});
test('S26: boş kayıtların güvenlik kopyası tek gerçek yedeği silmez', async () => {
  const bos = JSON.stringify({...state('x'), harvests: []}), eski = JSON.stringify([kopya('g1', gunOnce(1), 40)]);
  for (const pay of [3000, 300, 50000]) {
    const store = kotali(key.length + bos.length + backups.length + eski.length + pay, [[key, bos], [backups, eski]]), b = await boot({store});
    await b.api.restoreState(state('ornek'), 'Test', 'Yüklendi'); assert.ok(JSON.parse(store.get(backups)).some(x => x.id === 'g1'), String(pay));
    for (let i = 0; i < 3; i++) { b.api.state.harvests.push({id: 'n' + i, season: 's1', date: '2026-01-02', kg: 1, note: 'z'.repeat(400)}); b.api.save('x'); }
    assert.ok(JSON.parse(store.get(backups)).some(x => x.id === 'g1'), 'kayıttan sonra ' + pay);
  }
});
test('S26: sekme seçimi uygulanamazsa eski yedekler geri gelir', async () => {
  const ilk = state('x'); ilk.expenses = [{id: 'm', season: 's1', date: '2026-01-01', cat: 'x', amount: 100}]; const ana = JSON.stringify(ilk), eski = JSON.stringify([kopya('g1', gunOnce(1), 120)]);
  const A = structuredClone(ilk), B = structuredClone(ilk); A.expenses[0].amount = 120; A.expenses[0].desc = 'q'.repeat(3500); B.expenses[0].amount = 150;
  let uygulanmadi = 0;
  for (let sinir = 9000; sinir < 24000; sinir += 500) {
    const store = kotali(1e9, [[key, ana], [backups, eski]]), b = await boot({store}); Object.assign(b.api.state, structuredClone(A)); const yerel = b.v26.canonical(b.api.state), set = store.set;
    store.set(key, JSON.stringify(B)); store.set = (k, v) => { let t = k.length + v.length; for (const [x, y] of store) if (x !== k) t += x.length + y.length; if (t > sinir) throw Error('QuotaExceededError'); return set(k, v); };
    const ok = b.v26.resolveTab(ana, yerel, JSON.stringify(B), {'expenses:m': 'mine'});
    if (!ok) { uygulanmadi++; assert.equal(store.get(backups), eski, String(sinir)); assert.equal(store.get(key), JSON.stringify(B)); }
  }
  assert.ok(uygulanmadi > 2);
});
test('S26: iki satırı aynı hasada bağlı fatura eksiksiz geri gelir', async () => {
  const b = await boot(), S = b.api.state, f = inv('E2', '2026-01-05', [{qty: 40, price: 10}, {qty: 60, price: 10}], 900, {season: 's1', added: null, links: [{line: 0, harvestIds: ['H1']}, {line: 1, harvestIds: ['H1']}]}); S.harvests = []; S.invoices = [f];
  b.api.restoreMissing(); assert.deepEqual(S.harvests.map(h => [h.id, h.kg, Math.round(h.net * 100)]), [['H1', 100, 90000]]);
  const c = await boot(), C = c.api.state, g = inv('E3', '2026-01-05', [{qty: 40, price: 10}, {qty: 60, price: 10}], 900, {season: 's1', added: 'H1', addedLines: [0], links: [{line: 1, harvestIds: ['H1']}]}); C.harvests = []; C.invoices = [g];
  c.api.restoreMissing(); assert.deepEqual(C.harvests.map(h => [h.id, h.kg, Math.round(h.net * 100)]), [['H1', 100, 90000]]);
});
test('S26: yarım kalan form başka alıcıya ya da sezona taşınmaz', async () => {
  const b = await boot(), S = b.api.state; S.settings = {ayri: 'A Koop', ayriVkn: '1'}; const y = b.v26.taslakYeri('ayri'); assert.equal(b.v26.taslakYeri('ayri'), y);
  S.settings.ayri = 'B Koop'; assert.notEqual(b.v26.taslakYeri('ayri'), y); S.settings.ayri = 'A Koop'; S.active = 's9'; assert.notEqual(b.v26.taslakYeri('ayri'), y);
});
test('S26: ikinci alıcının kasası iki faturaya da uyuyorsa kendiliğinden bağlanmaz, tek faturaya bağlanır', async () => {
  for (const [n, bagli] of [[2, null], [1, 'K1']]) {
    const b = await boot(), S = b.api.state; S.settings = {ayri: 'Koop', ayriVkn: '1'}; S.ayriKayit = [inv('K1', '2026-12-02', [{qty: 100, price: 5}], 500), inv('K2', '2026-12-03', [{qty: 100, price: 5}], 500)].slice(0, n);
    S.shipments = [{id: 'k', season: 's1', date: '2026-12-01', kasa: 10, to: 'ayri', toName: 'Koop', toVkn: '1', skip: [], no: null}]; b.v.setAyri(); b.v26.matchAyriShips(); assert.equal(S.shipments[0].no, bagli);
  }
});
test('S26: sekme çakışmasında yarım kalan kasa kaydı fatura ve hasadı değiştirmez', async () => {
  const b = await boot(), S = b.api.state; S.settings = {halci: 'ADL', halciVkn: '1'}; S.shipments = []; S.expenses = [{id: 'm', season: 's1', date: '2026-01-01', amount: 1, cat: 'x'}];
  S.harvests = [{id: 'h1', season: 's1', date: '2026-12-20', kg: 500, kasa: null, invoiceNo: 'F1'}]; S.invoices = [inv('F1', '2026-12-20', [{qty: 500, price: 30}], 13080, {season: 's1', added: 'h1', addedLines: [0], links: [], ship: []})]; assert.equal(b.api.save('x'), true);
  const o = JSON.parse(b.store.get(key)); o.expenses[0].amount = 2; b.store.set(key, JSON.stringify(o)); S.expenses[0].amount = 3;
  Object.assign(b.nodes, {'#s-date': {value: '2026-12-19'}, '#s-kasa': {value: '50'}, '#s-to': {value: 'ana'}, '#s-note': {value: ''}});
  b.v26.submitS(); b.nodes['#s-kasa'].value = '40'; b.v26.submitS(); const Z = b.api.state;
  assert.equal(Z.shipments.map(s => s.kasa).join(), '40'); assert.equal(Z.invoices[0].ship.length, 0); assert.equal(Z.harvests[0].kasa, null); assert.equal(Z.harvests[0].date, '2026-12-20');
  Z.expenses[0].amount = 2; b.v26.submitS(); const Y = b.api.state; assert.equal(Y.shipments.length, 1); assert.equal(Y.harvests[0].kasa, 40); assert.equal(Y.invoices[0].ship.join(), Y.shipments[0].id);
});
/* İki sekmenin ortak deposu; her sekmede yer numarası sabitlenebilsin diye rastgele sayı test içinde verilir */
const masraf = (id, amount) => ({id, season: 's1', date: '2026-01-02', cat: 'x', amount});
test('S26: birleştirme ile yazma arasına giren kayıt da kaybolmaz', async () => {
  const store = new Map([[key, JSON.stringify(state('local'))]]), a = await boot({store}), b = await boot({store}); let n = 0; const get = store.get.bind(store);
  b.api.state.expenses.push(masraf('B', 100));
  store.get = k => { const v = get(k); if (k === key && ++n === 1) { store.get = get; a.api.state.expenses.push(masraf('A', 500)); assert.equal(a.api.save('A'), true); } return v; };
  assert.equal(b.api.save('B'), true); a.storageEvent(); b.storageEvent();
  assert.equal(JSON.parse(store.get(key)).expenses.map(x => x.id).sort().join(), 'A,B');
});
test('S26: depo sonradan dolsa da aynı anda yazılan iki değişiklik korunur', async () => {
  const s = state('local'); s.expenses = [masraf('m1', 500), masraf('m2', 100)]; const ham = JSON.stringify(s), store = new Map([[key, ham]]), a = await boot({store}), b = await boot({store}), set = store.set.bind(store);
  const say = () => [...store].reduce((t, [k, v]) => t + k.length + v.length, 0), sinir = say() + 10;
  store.set = (k, v) => { const e = store.get(k); if (say() - (e === undefined ? 0 : k.length + e.length) + k.length + v.length > sinir) throw Error('QuotaExceededError'); return set(k, v); };
  a.api.state.expenses[0].amount = 550; b.api.state.expenses[1].amount = 110; assert.equal(a.api.save('A'), true); const yazan = store.get(key), get = store.get.bind(store);
  store.get = k => k === key ? ham : get(k); /* B henüz A'nın yazdığını görmüyor */ assert.equal(b.api.save('B'), true); store.get = get; assert.notEqual(store.get(key), yazan);
  a.storageEvent(); assert.equal(JSON.parse(store.get(key)).expenses.map(x => x.amount).join(), '550,110');
});
test('S26: aynı içeriğe geri dönülünce diğer sekme eski kaydı yeniden eklemez', async () => {
  for (let i = 0; i < 12; i++) {
    const store = new Map([[key, JSON.stringify(state('local'))]]), a = await boot({store}), b = await boot({store});
    a.api.state.expenses.push(masraf('M', 100)); a.api.save('A'); b.storageEvent(); const once = structuredClone(b.api.state);
    b.api.state.payments.push({id: 'P', season: 's1', date: '2026-01-02', amount: 500, type: 'cash'}); b.api.save('B'); a.storageEvent();
    assert.equal(await b.api.restoreState(once, 'Test', 'Yüklendi'), true); a.storageEvent(); b.storageEvent(); assert.equal(JSON.parse(store.get(key)).payments.length, 0);
  }
});
test('S26: geri yükleme, yer açmak için az önce aldığı güvenlik yedeğini silmez', async () => {
  const s = state('x'); s.harvests = []; s.expenses = [masraf('tek', 1)]; const ham = JSON.stringify(s), eski = JSON.stringify([kopya('onceki-1', gunOnce(2), 25)]), buyuk = {...state('b'), expenses: Array.from({length: 40}, (_, i) => masraf('b' + i, 1))};
  let yuklendi = 0, red = 0;
  for (let pay = 500; pay < 9000; pay += 250) {
    const store = kotali(key.length + ham.length + backups.length + eski.length + pay, [[key, ham], [backups, eski]]), b = await boot({store});
    if (await b.api.restoreState(structuredClone(buyuk), 'Test', 'Yüklendi')) { yuklendi++; assert.ok(JSON.parse(store.get(backups)).some(x => (x.state.expenses || []).some(e => e.id === 'tek')), String(pay)); }
    else { red++; assert.equal(store.get(key), ham); assert.ok(JSON.parse(store.get(backups)).some(x => x.id === 'onceki-1'), 'red ' + pay); }
  }
  assert.ok(yuklendi && red);
});
test('S26: iki yeni kopya eklenirken de en dolu yedek kalır', async () => {
  const b = await boot(), eski = [kopya('onceki-1', gunOnce(1), 2), kopya('g1', gunOnce(1), 5), kopya('g2', gunOnce(2), 5), kopya('g3', gunOnce(3), 500)];
  assert.equal(b.v26.lbkYaz([kopya('s1', gunOnce(0), 6), kopya('s2', gunOnce(0), 6), ...eski], 2), true); assert.ok(b.v26.lbkList().some(x => x.id === 'g3'));
});
test('S26: eski belirsiz kasa, sonraki faturanın kendi kasasına bağlanmasını engellemez', async () => {
  const b = await boot(), S = b.api.state, k = (id, date) => ({id, season: 's1', date, kasa: 10, to: 'ayri', toName: 'Koop', toVkn: '1', skip: [], no: null}); S.settings = {ayri: 'Koop', ayriVkn: '1'};
  S.ayriKayit = [['K1', '2026-10-02'], ['K2', '2026-10-03'], ['K3', '2026-12-12']].map(([n, d]) => inv(n, d, [{qty: 100, price: 5}], 500)); S.shipments = [k('s1', '2026-10-01'), k('s2', '2026-12-10')];
  b.v.setAyri(); b.v26.matchAyriShips(); assert.equal(S.shipments.map(s => s.no).join(), ',K3');
});
