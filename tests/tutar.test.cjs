const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8').replace(/\r/g, '');
const al = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const {parse, binlik, tutarYaz, tutarOku} = vm.runInNewContext(al('const parse =', 'const plain =') + al('const noktasiz =', 'const uid =') + ';({parse, binlik, tutarYaz, tutarOku})');
// Kutu benzetimi: tuş, silme, seçim ve yapıştırma
function kutu(v = '') {
  let a = v.length, b = a, nokta = false;
  const isle = (yeni, yer, tip) => { const y = tutarYaz({o: v, a, b, v: yeni, yer, tip, nokta}); v = y.v; nokta = y.nokta;
    let k = 0, n = y.n; if (n === undefined) k = Math.min(y.yer, v.length); else while (k < v.length && n > 0) if (v[k++] !== '.') n--; a = b = k; };
  const o = {ekle: (s, tip = 'insertText') => { isle(v.slice(0, a) + s + v.slice(b), a + s.length, tip); return o; }, yaz: s => { for (const c of s) o.ekle(c); return o; },
    sil: () => { if (a === b) { if (!a) return o; isle(v.slice(0, a - 1) + v.slice(b), a - 1, 'deleteContentBackward'); } else isle(v.slice(0, a) + v.slice(b), a, 'deleteContentBackward'); return o; },
    sec: (x, y = x) => { a = x; b = y; return o; }, cik: () => { nokta = false; return o; }, get v() { return v; }, get a() { return a; }, get n() { return parse(v); }};
  return o;
}
test('Yazarken binlik nokta çıkar, kayda giren sayı aynı kalır', () => {
  for (const [s, g, n] of [['999', '999', 999], ['10000', '10.000', 10000], ['10.000', '10.000', 10000], ['1234567', '1.234.567', 1234567], ['1.250.000', '1.250.000', 1250000],
    ['1250,75', '1.250,75', 1250.75], ['12.5', '12,5', 12.5], ['12.50', '12,50', 12.5], ['1250.5', '1.250,5', 1250.5], ['.5', '0,5', 0.5], ['0.50', '0,50', 0.5], ['1234.567', '1.234.567', 1234567], ['10.', '10,', 10]]) {
    const k = kutu().yaz(s); assert.equal(k.v, g, s); assert.equal(k.n, n, s); }
});
test('Seçip değiştirme, ortada düzenleme ve silme görünenle aynı sayıyı verir', () => {
  assert.equal(kutu('1.234').sec(2, 5).ekle('5', 'insertFromPaste').v, '15');
  assert.equal(kutu('1.234').sec(1, 5).yaz('.5').v, '1,5');
  assert.equal(kutu('12.345').sec(5).yaz('.9').v, '1.234,95');
  assert.equal(kutu('1.234,56').sec(4, 8).sil().v, '123');
  assert.equal(kutu('10.000').sec(3).sil().v, '10.000'); assert.equal(kutu('10.000').sec(3).sil().sil().v, '1.000');
  const k = kutu('10.000').sec(1).yaz('55'); assert.equal(k.v, '1.550.000'); assert.equal(k.a, 4);
});
test('Yapıştırma ve tek parça gelen giriş', () => {
  for (const [s, g] of [['12500', '12.500'], ['12.500', '12.500'], ['12.5', '12,5'], ['1.250,75 TL', '1.250,75'], ['₺ 3.300', '3.300'], ['12.50', '12,50'], ['1234.567', '1.234,567'], ['1,250.75', '1,250.75']])
    for (const tip of ['insertFromPaste', 'insertCompositionText', '']) assert.equal(kutu('99.999').sec(0, 6).ekle(s, tip).v, g, s);
  assert.ok(Number.isNaN(parse('1,250.75')));
});
test('Belirsiz üç haneli kuruş binliğe çevrilmez, kayıtta durdurulur', () => {
  assert.equal(kutu().yaz('10.').cik().yaz('000').v, '10,000'); assert.equal(kutu().yaz('10,000').v, '10,000');
  assert.equal(src.split("if (kurusFazla('").length - 1, 4);
});
test('Bozuk metni düzeltmek tutarı büyütmez; ikinci virgül yazılmaz', () => {
  const k = kutu().ekle('12.50x', 'insertFromPaste'); assert.ok(Number.isNaN(k.n)); assert.equal(k.sil().v, '12,50');
  assert.equal(kutu().yaz('10.00,5').v, '10,005'); assert.equal(kutu('12,34').sec(1, 2).ekle(',').v, '12,34');
  assert.ok(Number.isNaN(kutu().ekle('10 TL 20 TL', 'insertFromPaste').n)); assert.equal(kutu().ekle('12 500 TL', 'insertFromPaste').v, '12.500');
  assert.equal(kutu().yaz('10.').ekle('000', 'insertFromPaste').v, '10.000');
});
test('Kayıtta yalnız kutunun kendi biçimi okunur', () => {
  for (const s of ['1 000.000', '1 000.500', '+1000.000', '+10.50', '10. 50', '10.0000', '12.5', '1,250.75', '10.000a', '']) assert.ok(Number.isNaN(tutarOku(s)), s);
  for (const [s, n] of [['10.000', 10000], ['10000', 10000], ['1.250,75', 1250.75], ['0,5', 0.5], ['999', 999]]) assert.equal(tutarOku(s), n);
});
test('Harf yazılmaz; reddedilen nokta seçili rakamları silmez; önceki olay gelmese de tutar küçülmez', () => {
  assert.equal(kutu().yaz('10000a').v, '10.000'); assert.equal(kutu('12.345').sec(0, 2).ekle('.').v, '12.345'); assert.equal(kutu('10.500').sec(0, 1).ekle('.').v, '10.500');
  for (const [v, g] of [['10.00', '1.000'], ['10.0000', '100.000']]) assert.equal(tutarYaz({o: '10.000', a: 6, b: 6, v, yer: v.length, tip: '', nokta: false}).v, g);
});
test('Rastgele düzenlemede kutudaki nokta hep binliktir; rakam kaybolmaz', () => {
  let r = 7; const rnd = n => (r = (r * 1103515245 + 12345) % 2147483648) % n;
  for (let i = 0; i < 4000; i++) { const k = kutu();
    for (let j = 0; j < 14; j++) { const once = k.v.replace(/[.,]/g, ''), z = rnd(10);
      if (z < 6) { k.yaz(String(rnd(10))); assert.equal(k.v.replace(/[.,]/g, '').length, once.length + 1, k.v); } else if (z === 6) k.yaz('.'); else if (z === 7) k.yaz(','); else if (z === 8) k.sil(); else k.sec(rnd(k.v.length + 1));
      assert.equal(k.v, binlik(k.v.replace(/\./g, '')));
      const b = k.v.replace(/\./g, '').replace(',', '.'); if (/\d/.test(b)) assert.equal(k.n, Number(b), k.v); } }
});
test('Kilo kutusu da aynı kuralla çalışır: görünen, hesaplanan ve kaydedilen kilo aynıdır', () => {
  assert.match(src, /id="h-kg" data-tutar [^\n]*esc\(binlik\(plain\(ed\.kg\)\)\)/);
  assert.equal(src.split("kg = tutarOku($('#h-kg').value)").length - 1, 2); assert.ok(!src.includes("parse($('#h-kg').value)"));
  assert.ok(src.includes("if (kurusFazla('h-kg')) return fail(KILO_MSG, 'h-kg');"));
  for (const kg of [125.5, 1250, 1250.75, 26967, 1234.567]) assert.equal(tutarOku(binlik(String(kg).replace('.', ','))), kg);
});
