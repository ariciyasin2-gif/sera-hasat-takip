{
const DEMO = !!window.DEMO, KEY = DEMO ? 'seraTakip.demo' : 'seraTakip.v1';
const CATS = ['Tohum / fide','Gübre','İlaç','Mazot / yakıt','Su / sulama','İşçilik','Bakım / tamirat','Ambalaj / kasa','Bağkur','Vergi','Diğer'];
const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
const MONTHS_L = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const DAYS = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const pd = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const fd = s => s ? (() => { const d = pd(s); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); })() : 'Tarihsiz';
/* Biçimleyici basamak sayısı başına bir kez kurulur; sayfa çizimi yarı yarıya hızlanır */
const NF = {};
const num = (n, f = 2) => (NF[f] || (NF[f] = new Intl.NumberFormat('tr-TR', {minimumFractionDigits: f, maximumFractionDigits: f}))).format(Number(n || 0));
const TL = (n, f = 2) => (Number(n) < 0 && num(Math.abs(n), f) !== num(0, f) ? '−₺' : '₺') + num(Math.abs(Number(n) || 0), f);
const KG = n => num(n, 1) + ' kg';
const parse = s => {
  s = String(s ?? '').replace(/\s|₺/g, '');
  if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(s)) s = s.replace(/\./g, '');
  if (!/^[+-]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(s)) return NaN;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const plain = n => n == null || n === '' ? '' : String(n).replace('.', ',');
/* Tutar ve kilo kutuları: yazarken binlik nokta konur (10000 → 10.000). Kural: kutuda ne görünüyorsa o kaydedilir.
   Kutudaki noktalar her zaman binliktir. Elle yazılan nokta virgül olarak görünür (12.5 → 12,5); arkasından üçüncü rakam
   gelirse binliktir (10.000). Yapıştırılan metin de aynı biçime çevrilir; anlaşılmayan metne dokunulmaz, kayıtta hata verir. */
const noktasiz = x => x.replace(/\./g, '');
function binlik(v) {
  if (!/^\d*(,\d*)?$/.test(v)) return v;
  const [t, k] = v.split(',');
  return (/^[1-9]\d{3,}$/.test(t) ? t.replace(/\B(?=(\d{3})+$)/g, '.') : t) + (k === undefined ? '' : ',' + k);
}
/* Dışarıdan gelen metin → noktasız, kuruşu virgüllü; anlaşılmazsa null */
function tutarMetni(s) {
  s = s.trim().replace(/^(₺|TL)\s*|\s*(₺|TL)$/gi, '');
  if (/^[1-9]\d{0,2}(\s\d{3})+(,\d*)?$/.test(s)) s = s.replace(/\s/g, '');
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(s)) return noktasiz(s);
  if (/^\d*[.,]?\d*$/.test(s)) return s.replace('.', ',');
  return null;
}
/* Kayıtta yalnız kutunun kendi biçimi kabul edilir: noktalar binlik, virgül kuruş. Başka her yazı hata verir */
const tutarOku = s => { s = String(s ?? '').trim(); return /^[\d.]*(,\d*)?$/.test(s) && (!s.includes('.') || s === binlik(noktasiz(s))) ? parse(s) : NaN; };
/* o: önceki yazı, a-b: o yazıdaki seçim, v: yeni yazı, yer: imleç, nokta: kuruş virgülü elle nokta basılarak mı kondu */
function tutarYaz({o, a, b, v, yer, tip, nokta}) {
  const oldugu = {v, yer, nokta: false};
  const bozuk = o !== binlik(noktasiz(o));
  if (tip.startsWith('delete') && !bozuk) { const d = noktasiz(v); return {v: binlik(d), n: noktasiz(v.slice(0, yer)).length, nokta: nokta && d.includes(',')}; }
  if (tip.startsWith('history') || bozuk) { const d = tutarMetni(v); return d === null ? oldugu : {v: binlik(d), n: d.length, nokta: false}; }
  let sag = o.slice(b);
  if (!v.startsWith(o.slice(0, a)) || !v.endsWith(sag) || v.length < a + sag.length) {
    a = 0; while (a < o.length && a < v.length && o[a] === v[a]) a++;
    let s = 0; while (s < o.length - a && s < v.length - a && o[o.length - 1 - s] === v[v.length - 1 - s]) s++;
    sag = s ? o.slice(-s) : '';
  }
  const ek = v.slice(a, v.length - sag.length), sol = noktasiz(o.slice(0, a)); sag = noktasiz(sag);
  const dolu = (sol + sag).includes(',');
  if (ek === '.' || ek === ',') {
    if (dolu) return {v: o, n: noktasiz(o.slice(0, b)).length, nokta: false}; /* ikinci virgül yazılmaz, seçili rakam da silinmez */
    if (ek === '.' && sag.length > 2) return {v: o, n: noktasiz(o.slice(0, b)).length, nokta: false};
    return {v: binlik((sol || '0') + ',' + sag), n: (sol || '0').length + 1, nokta: ek === '.'};
  }
  const orta = tutarMetni(ek);
  if (orta === null && ek.length === 1 && !bozuk) return {v: o, n: noktasiz(o.slice(0, b)).length, nokta}; /* harf yazılmaz */
  if (orta === null || (dolu && orta.includes(','))) return oldugu;
  let d = sol + orta + sag, n = sol.length + orta.length, isaret = nokta && dolu;
  if (isaret && /^[1-9]\d*,\d{3}$/.test(d)) { if (n > d.indexOf(',')) n--; d = d.replace(',', ''); isaret = false; }
  return {v: binlik(d), n, nokta: isaret};
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const stamp = () => new Date().toISOString();
const sum = (a, f) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const r2 = n => Math.round(n * 100) / 100;

const LBK = DEMO ? 'seraTakip.demoYedek' : 'seraTakip.yedekler';
function validState(data) {
  const row = x => x && typeof x === 'object' && !Array.isArray(x);
  const rows = a => Array.isArray(a) && a.every(row);
  return !!(row(data) && rows(data.seasons) && data.seasons.length &&
    data.seasons.every(s => s.id) && data.seasons.some(s => s.id === data.active) &&
    ['harvests', 'expenses', 'payments'].every(k => rows(data[k])) &&
    ['invoices', 'shipments', 'tpay', 'ayriKayit', 'trash'].every(k => data[k] == null || rows(data[k])) &&
    (data.settings == null || row(data.settings)));
}
function recoveryScreen(raw) {
  $('#sync').textContent = 'Yerel kayıt okunamadı';
  $('#more').hidden = true;
  $('#nav').style.display = 'none';
  const view = $('#view');
  view.className = 'kurtar';
  view.innerHTML = '<section class="card"><h2>Veri kurtarma</h2><p role="alert">Kayıtların üzerine yazılmadı. Tarayıcı verilerini silmeyin. Önce yeniden deneyin; olmazsa ham kaydı indirip aşağıdaki yedeklerden biriyle açın.</p><button class="pri" id="retry">Yeniden dene</button></section>';
  $('#retry').onclick = () => location.reload();
  function download(label, name, value) {
    const a = document.createElement('a');
    a.textContent = label; a.download = name; a.className = 'sec';
    a.href = URL.createObjectURL(new Blob([value], {type: 'application/json'}));
    view.append(a);
  }
  if (typeof raw === 'string') download('Ham kaydı indir', 'sera-ham-kayit.json', raw);
  try {
    for (const x of JSON.parse(localStorage.getItem(LBK) || '[]')) {
      if (!x || !validState(x.state)) continue;
      const g = new Date(x.at), ne = Number.isNaN(g.getTime()) ? String(x.day || '') : g.toLocaleString('tr-TR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
      const b = document.createElement('button');
      b.className = 'pri'; b.type = 'button';
      b.textContent = ne + ' yedeğiyle aç · ' + x.state.harvests.length + ' hasat';
      b.onclick = () => {
        if (!window.confirm(ne + ' tarihli yedekle açılsın mı? Okunamayan kayıt silinmez, bu telefonda ayrıca saklanır.')) return;
        let konan = '';
        try {
          /* Okunamayan ham kayıt önce ayrı bir yere konur; konamazsa hiçbir şey değiştirilmez */
          const saf = KEY + '.bozuk-' + Date.now(), simdi = localStorage.getItem(KEY);
          /* Bu ekran açıkken başka sekme kaydı düzelttiyse üzerine yazılmaz */
          if (simdi !== raw) { window.alert('Kayıtlar başka bir sekmede değişti. Sayfa güncel kayıtla yeniden açılacak.'); location.reload(); return; }
          if (simdi !== null) { konan = saf; localStorage.setItem(saf, simdi); if (localStorage.getItem(saf) !== simdi) throw Error('kopya'); }
          localStorage.setItem(KEY, JSON.stringify(x.state)); location.reload();
        } catch (e) {
          /* Ana kayıt yerinde; yarım kalan denemenin kopyası telefonda yer kaplamasın */
          try { if (konan && localStorage.getItem(KEY) === raw) localStorage.removeItem(konan); } catch (x) {}
          window.alert('Yedekle açılamadı; hiçbir kayıt değiştirilmedi. Önce ham kaydı ve yedeği indir.'); }
      };
      view.append(b);
      download('Bu yedeği indir', 'sera-yedek-' + x.day + '.json', JSON.stringify(x.state));
    }
  } catch (e) { /* Ana kayıt, yedek listesi okunamasa da indirilebilir. */ }
}
let S, raw;
try {
  raw = localStorage.getItem(KEY);
  const candidate = raw === null ? JSON.parse(JSON.stringify(window.SEED)) : JSON.parse(raw);
  if (validState(candidate)) {
    if (raw === null) localStorage.setItem(KEY, JSON.stringify(candidate));
    S = candidate;
  }
} catch (e) { /* Okunamayan verinin üzerine başlangıç verisi yazma. */ }
if (!S) {
  recoveryScreen(raw);
} else {
// İlk kayıtta da karşılaştırma için, açılışta gerçekten okunan sürümü sakla.
let seenRaw = raw ?? JSON.stringify(S);
/* En son gerçekten kaydedilmiş (ya da okunmuş) hal. Telefona yazılamayan bir değişiklik ekranda ve toplamlarda kalmasın diye buna dönülür. */
let okState = null;
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

const ui = {more: false, edit: null, cat: 'Tümü', ptype: 'cheque', info: new Set(), say: {}, taslak: {}, deneme: {}};
/* Uygulama kapalı bir sezonda açılmasın: açılışta (ve ilk bulut yüklemesinde) güncel sezona geçilir. Kayıtlara dokunulmaz. */
function toOpenSeason(x) {
  const cur = (x.seasons || []).find(s => s.id === x.active), open = (x.seasons || []).filter(s => !s.closed).slice(-1)[0];
  if (cur && cur.closed && open) { x.active = open.id; return true; }
  return false;
}
toOpenSeason(S);
if (!S.invoices) S.invoices = [];
okState = JSON.stringify(S);

/* ---------- Ayarlar: her kullanıcı kendi ürününü, halcisini ve alıcısını yazar ---------- */
const hasClaude = !!(window.claude && window.claude.use);
const ST = () => S.settings || (S.settings = {});
const bridgeWarning = 'Mevcut Gmail köprüsü korunuyor. Farklı bağlantı ayarları nedeniyle işlem durduruldu.';
function bridgeChanged(current, incoming) {
  const a = current?.settings || {}, b = incoming?.settings || {};
  return !DEMO && !!a.kopru && (a.kopru !== b.kopru || (!!a.kopruAnahtar && a.kopruAnahtar !== b.kopruAnahtar));
}
const URUN = () => String(ST().urun || '').trim();
const HALCI = () => String(ST().halci || '').trim() || 'Halci';
const AYRI = () => String(ST().ayri || '').trim();
const KES = () => { const k = ST().kesinti; return k != null && k !== '' && Number(k) >= 0 && Number(k) < 100 ? Number(k) : 12.8; };
/* Faturalar ve otomatik eklenen hasatlar her zaman açık (güncel) sezona girer; eski bir sezona bakılıyor olsa bile */
/* Kapanmış sezonun kayıtlarına otomatik eşleştirme dokunmaz */
const closedS = id => { const x = (S.seasons || []).find(y => y.id === id); return !!(x && x.closed); };
const openSeason = () => { const a = (S.seasons || []).find(x => x.id === S.active && !x.closed); return (a || (S.seasons || []).filter(x => !x.closed).slice(-1)[0] || season()).id; };
const payShare = (amt, inv) => Number(inv.gross) > 0 ? r2(amt * Number(inv.payable) / Number(inv.gross)) : 0;
const VKN = k => String(ST()[k] || '').replace(/\D/g, '');
const norm = v => String(v || '').toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const hasInvSeller = x => !!String(x && (x.vkn || x.seller) || '').trim();
const invSeller = x => { const v = String(x && x.vkn || '').trim(); return v || (String(x && x.seller || '').trim() ? 'ad:' + norm(x.seller) : ''); };
/* Ekrandaki düğmeler faturayı yalnız numarasıyla değil satıcı, UUID ve tarihle de tanır; farklı satıcıların aynı numaralı faturaları karışmaz. */
const invKey = x => [invSeller(x), String(x && x.uuid || '').trim().toLowerCase(), String(x && x.no || '').trim(), String(x && x.date || '')].join('|');
/* ---------- Kayıt: bu cihaz + Claude veritabanı ---------- */
let db = null, cloud = 'yok', inflight = false, again = false, lastMsg = 'Kaydedildi', inbox = [], ready = false, deferred = false;
const hm = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
function status(t) { $('#sync').textContent = t; }
/* Bulutsuz kullanımda aynı telefonda iki sekme açıksa: yazmadan önce diğer sekmenin yazdığı alınır ve kayıt kayıt birleştirilir */
let tabWarning = '';
function tabNotice() {
  status(tabWarning);
  const button = document.createElement('button');
  button.className = 'sec';
  button.textContent = 'Karşılaştır';
  button.onclick = tabDialog;
  $('#sync').append(button);
}
function resolveTab(baseText, localText, otherText, picks) {
  let eskiYedek = null, yeniYedek = null;
  /* Seçim uygulanamazsa, yer açmak için düşen eski yedekler geri konur */
  const geri = () => { try { if (eskiYedek && yeniYedek && localStorage.getItem(LBK) === yeniYedek) localStorage.setItem(LBK, eskiYedek); } catch (e) {} return false; };
  try {
    if (seenRaw !== baseText || canonical(S) !== localText || localStorage.getItem(KEY) !== otherText) return false;
    const other = JSON.parse(otherText);
    const merged = merge3(JSON.parse(baseText), S, other, picks, true);
    if (merged.clash.length || !validState(merged.data) || bridgeChanged(other, merged.data) || bridgeChanged(S, merged.data)) return false;
    // İki kopya birlikte saklanamadığında seçim uygulanmaz.
    const at = stamp(), copies = [S, other].map((state, i) => ({
      id: 'sekme-' + at + '-' + i, at, day: today(), counts: cnts(state), state,
      why: i ? 'Seçimden önce diğer sekme' : 'Seçimden önce bu sekme'
    }));
    const onceki = localStorage.getItem(LBK);
    if (!lbkYaz([...copies, ...lbkList()], 2)) return false;
    eskiYedek = onceki; yeniYedek = localStorage.getItem(LBK);
    if (localStorage.getItem(KEY) !== otherText || canonical(lbkList().slice(0, 2)) !== canonical(copies)) return geri();
    const next = JSON.stringify(merged.data);
    yazimNotu(next, otherText); localStorage.setItem(KEY, next);
    seenRaw = okState = next; S = merged.data; tabWarning = ''; ui.edit = null; ui.deneme = {};
    return true;
  } catch (e) { return geri(); }
}
function tabDialog() {
  const base = seenRaw, local = canonical(S);
  let other, items;
  try {
    other = localStorage.getItem(KEY);
    items = merge3(JSON.parse(base), S, JSON.parse(other), {}, true).clash;
  } catch (e) { return toast('Diğer sekme okunamadı. Bu sekmeden yedek indirin.'); }
  if (!items.length) return save('Sekmeler birleştirildi') && render();
  if (items.some(x => x.whole)) return toast('Bağlı faturalar ayrı ayrı birleştirilemiyor. İki sekmeden de yedek indirin.');
  const rows = items.map((x,i) => {
    const label = v => {
      if (x.c === 'settings') return /anahtar|kopru|vkn/i.test(x.id) ? 'Gizli ayar' : String(v ?? 'Boş');
      const fields = ['area','kime','kasa','donum','party','note','due','bank','no','desc','unit','qty'];
      const extra = fields.filter(k => v && v[k] != null && x.mine?.[k] !== x.theirs?.[k]).map(k => v[k]);
      return [recDesc(x.c,v), ...extra].join(' · ');
    };
    return '<fieldset class="secim"><legend>' + esc(x.c === 'settings' ? 'Ayarlar · ' + x.id.slice(9) : CDESC[x.c] || x.c) + '</legend>' +
      ['mine','theirs'].map((side,k) => '<label><input type="radio" required name="pick'+i+'" value="'+side+'"> ' +
      (k ? 'Diğer sekme' : 'Bu sekme') + ' · ' + esc(label(x[side])) + '</label>').join('') + '</fieldset>';
  }).join('');
  dialog('<h3>Sekmelerde farklı kayıtlar var</h3><p>Her kayıt için kalacak sürümü seçin. İki kopya da önce yedeklenecek.</p><form>'+rows+'<div class="btns"><button type="button" class="sec" data-close>Sonra</button><button class="pri">Seçimleri uygula</button></div></form>', d => {
    d.querySelector('form').onsubmit = e => {
      e.preventDefault(); e.stopPropagation();
      const choices = new FormData(e.target);
      const picks = Object.fromEntries(items.map((x,i) => [x.id,choices.get('pick'+i)]));
      d.remove();
      if (!resolveTab(base,local,other,picks)) return toast('Kayıt değişti veya yedek alınamadı. Seçim uygulanmadı.');
      ayriSet(); render(); status('Sekmeler birleştirildi ve yedeklendi.');
    };
  });
}
function tabMerge() {
  tabWarning = ''; kiyas = undefined;
  if (hasClaude || DEMO) return;
  try {
    const cur = kiyas = localStorage.getItem(KEY); if (!cur || !seenRaw || cur === seenRaw) return;
    tabanDuzelt(cur);
    const o = JSON.parse(seenRaw), t = JSON.parse(cur);
    if (!validState(o) || !validState(t)) throw Error();
    const m = merge3(o, S, t, {}, true);
    if (bridgeChanged(t, m.data) || bridgeChanged(S, m.data)) { tabWarning = bridgeWarning; return false; }
    if (m.clash.length || !validState(m.data)) {
      tabWarning = 'Diğer sekmeyle çakışma var. Bu sekme kaydedilmedi. Kapatmadan önce yedek indirip kayıtları karşılaştırın.';
      return false;
    }
    S = m.data;
  } catch (e) { return false; }
}
/* İki sekme aynı anda yazarsa biri öbürünün kaydını görmeden ezebilir. Yazan sekme, kaydının hangi hallerin üzerine
   kurulduğunu da not eder (ayrı, küçük bir anahtar; kayıtların biçimi değişmez). Öbür sekme bu nota bakıp kendi yazdığının
   görülüp görülmediğini anlar: görülmediyse ikisinin son ortak halinden yeniden birleştirir, görüldüyse (bilerek silme/düzeltme) olduğu gibi kabul eder. */
const YAZIM = KEY + '.yazim', YER = Math.floor(Math.random() * 12), gorulen = []; /* sekmeler birbirinin notunu ezmesin diye on iki yer */
let kiyas; /* tabMerge'in karşılaştırdığı ham kayıt */
const parmak = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return '~' + t.length.toString(36) + '.' + (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36); };
/* Not: "sıra|bu yazımın kimliği|bir önceki|…". Kimlik her yazımda yenidir; aynı içeriğe geri dönülse de geçmişler karışmaz. */
function notlar() {
  const l = []; for (let i = 0; i < 12; i++) try { const x = String(localStorage.getItem(YAZIM + i) || '').split('|').map(y => y.trim()).filter(Boolean); if (x.length > 1) l.push({sira: Number(x[0]) || 0, soy: x.slice(1)}); } catch (e) {}
  return l.sort((a, b) => b.sira - a.sira);
}
function soyu(ham) {
  const p = parmak(ham), l = notlar(), bas = l.find(x => x.soy[0].endsWith(p)); if (bas) return bas.soy;
  for (const x of l) { const i = x.soy.findIndex(y => y.endsWith(p)); if (i >= 0) return x.soy.slice(i); }
  return [p];
}
function gordum(ham, soy) {
  if (!ham) return []; const s = soy || soyu(ham), i = gorulen.findIndex(y => y.id === s[0]); if (i >= 0) gorulen.splice(i, 1);
  gorulen.push({id: s[0], ham, soy: s}); if (gorulen.length > 12) gorulen.shift(); return s;
}
const sonGorulen = ham => { for (let i = gorulen.length - 1; i >= 0; i--) if (gorulen[i].ham === ham) return gorulen[i]; };
/* Notun yeri baştan ayrılır: depo sonradan dolsa da not yazılabilir */
function notYaz(sira, soy) { let v = sira + '|' + soy.join('|'); while (v.length > 900) v = v.slice(0, v.lastIndexOf('|')); localStorage.setItem(YAZIM + YER, (v + '|').padEnd(901)); }
function yazimNotu(yeni, taban) {
  if (hasClaude || DEMO) return;
  const eski = taban ? (taban === seenRaw && sonGorulen(taban) || {soy: gordum(taban)}).soy : [], soy = [Math.random().toString(36).slice(2, 8) + parmak(yeni), ...eski];
  gordum(yeni, soy);
  try { notYaz(((notlar()[0] || {}).sira || 0) + 1, soy); } catch (e) {}
}
/* Depodaki kayıt bu sekmenin son yazdığını görmeden yazıldıysa true: karşılaştırma tabanı son ortak hale çekilir */
function tabanDuzelt(ham) {
  if (!ham || !seenRaw || ham === seenRaw) return false;
  if (!sonGorulen(seenRaw)) gordum(seenRaw);
  const son = sonGorulen(seenRaw).id, soy = soyu(ham).slice(1); if (soy.includes(son)) return false; /* son halimizi görmüş: silme ve düzeltmeler bilerek yapılmış */
  const id = soy.find(q => gorulen.some(y => y.id === q)); if (!id) return false;
  const o = gorulen.find(y => y.id === id); gorulen.splice(gorulen.indexOf(o), 1); gorulen.push(o); seenRaw = o.ham; return true;
}
if (!hasClaude && !DEMO) { gordum(seenRaw); try { if (!localStorage.getItem(YAZIM + YER)) notYaz(((notlar()[0] || {}).sira || 0) + 1, soyu(seenRaw)); } catch (e) {} }
let koru = ''; /* geri yükleme sürerken az önce alınan güvenlik yedeği, yer açmak için de silinmez */
function cache() {
  const before = S;
  if (tabMerge() === false) return false;
  /* Birleştirirken öbür sekme yine yazdıysa o yazdığı da katılmadan kaydedilmez */
  try { for (let i = 0; i < 20 && kiyas && localStorage.getItem(KEY) !== kiyas; i++) { seenRaw = kiyas; gordum(kiyas); if (tabMerge() === false) return false; } } catch (e) { return false; }
  const taban = kiyas; let eskiNot = null;
  const yaz = () => { const j = JSON.stringify(S); yazimNotu(j, taban); localStorage.setItem(KEY, j); seenRaw = okState = j; return true; };
  try { eskiNot = localStorage.getItem(YAZIM + YER); return yaz(); } catch (e) {}
  /* Kaydedilemeyen halin notu da bırakılmaz */
  const notGeri = () => { try { if (eskiNot === null) localStorage.removeItem(YAZIM + YER); else localStorage.setItem(YAZIM + YER, eskiNot); } catch (e) {} };
  notGeri();
  /* Yer kalmadıysa önce eşitleme için tutulan bulut kopyası silinir; asıl kayıt her zaman önceliklidir */
  let oldBase = null;
  try {
    oldBase = localStorage.getItem(KEY + '.base');
    if (oldBase !== null) localStorage.removeItem(KEY + '.base');
    return yaz();
  } catch (e) {
    /* Hâlâ yer yoksa en eski günlük yedekler birer birer bırakılır; en az bir yedek hep kalır. Yine olmazsa yedekler aynen geri konur. */
    let yedek = null;
    try {
      yedek = localStorage.getItem(LBK); let l = lbkList();
      for (;;) {
        const dolu = enDolu(l), g = l.filter(x => x !== dolu && x.id !== koru).sort((a, b) => (/^g/.test(b.id) || zayif(b)) - (/^g/.test(a.id) || zayif(a)) || String(a.at || '').localeCompare(String(b.at || '')))[0];
        if (!g || l.length < 2) break;
        l = l.filter(x => x !== g); localStorage.setItem(LBK, JSON.stringify(l));
        try { return yaz(); } catch (e) { notGeri(); }
      }
    } catch (e) {}
    notGeri();
    try { if (yedek !== null && localStorage.getItem(LBK) !== yedek) localStorage.setItem(LBK, yedek); } catch (e) {}
    try { if (oldBase !== null && localStorage.getItem(KEY + '.base') === null) localStorage.setItem(KEY + '.base', oldBase); } catch (e) {}
    S = before;
    return false;
  }
}
const lbkList = () => { try { const l = JSON.parse(localStorage.getItem(LBK)); return Array.isArray(l) ? l.filter(x => x && typeof x === 'object' && x.id) : []; } catch (e) { return []; } };
/* Boş ya da örnek kayıtların yedeği, gerçek kayıtların yedeğinin yerini alamaz */
const zayif = x => !CNT(x.state) || !!(x.state.settings && x.state.settings.ornek);
const enDolu = l => l.reduce((m, x) => zayif(x) || (m && CNT(x.state) <= CNT(m.state)) ? m : x, null);
/* Hangi yedekler kalsın: önce yeni alınanlar, sonra en dolu yedek, sonra geri yükleme/çakışma öncesi son güvenlik kopyası, sonra önceki günlerin son iki günlük yedeği, sonra en yeniler.
   Art arda geri yükleme ya da sekme çakışması günlük yedekleri silmez. Örnek veri yedekleri en son sıradadır. */
function lbkSec(l, n, yeni = 1) {
  const eski = l.slice(yeni).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const ger = eski.filter(x => !zayif(x)), dolu = enDolu(eski);
  const sira = [...new Set([...l.slice(0, yeni), ...(dolu ? [dolu] : []), ...ger.filter(x => !/^[ga]/.test(x.id)).slice(0, 1), ...ger.filter(x => /^g/.test(x.id) && x.day !== today()).slice(0, 2), ...ger, ...eski])].slice(0, n);
  return [...l.slice(0, yeni), ...eski].filter(x => sira.includes(x));
}
/* Yedekler depoyu ağzına kadar doldurmasın: yazdıktan sonra asıl kaydın büyüyebileceği yer kaldı mı denenir, kalmadıysa bir yedek eksiltilir. */
function lbkYaz(l, yeni = 1) {
  const eski = localStorage.getItem(LBK), yer = KEY + '.yer';
  /* Yeni yedek boş ya da örnekse en az bir gerçek yedek yanında kalır; sığmıyorsa yeni yedek alınmamış sayılır */
  const gercek = l.slice(yeni).some(x => !zayif(x)), enAz = gercek && l.slice(0, yeni).every(zayif) ? yeni + 1 : yeni;
  for (let n = Math.max(enAz, Math.min(l.length, 5)); n >= enAz; n--) {
    try {
      localStorage.setItem(LBK, JSON.stringify(lbkSec(l, n, yeni)));
      if (n > (gercek ? yeni + 1 : yeni)) localStorage.setItem(yer, 'x'.repeat(Math.max(100000, Math.round(JSON.stringify(l[0].state).length / 4))));
      return true;
    } catch (e) {} finally { try { localStorage.removeItem(yer); } catch (e) {} }
  }
  /* Yeni yedek hiç sığmadıysa eskiler olduğu gibi kalır */
  try { if (eski !== null && localStorage.getItem(LBK) !== eski) localStorage.setItem(LBK, eski); } catch (e) {}
  return false;
}
function lbkSave(path, data, why) {
  return lbkYaz([{id: path, at: stamp(), day: today(), why, counts: cnts(data), state: JSON.parse(JSON.stringify(data))}, ...lbkList().filter(x => x.id !== path)]);
}
/* ---------- Veri güvenliği: otomatik yedekler ---------- */
/* Yedek ve eksilme kontrolü için bütün kayıt türleri sayılır (giden kasa ve ikinci alıcı kayıtları dahil) */
const CNT = x => x ? ['harvests', 'expenses', 'payments', 'invoices', 'tpay', 'shipments', 'ayriKayit'].reduce((t, k) => t + (Array.isArray(x[k]) ? x[k].length : 0), 0) : 0;
const cnts = x => ({hasat: (x.harvests || []).length, masraf: (x.expenses || []).length, tahsilat: (x.payments || []).length, fatura: (x.invoices || []).length});
let lastCloud = null;
/* "Önceki hal" yedekleri her seferinde ayrı bir yere yazılır: art arda iki geri yükleme ilk hali silmez. Başarılıysa yedeğin adı döner. */
async function bkSave(path, data, why) {
  if (!data || (path !== 'onceki' && !path.startsWith('cakisma-') && !CNT(data))) return false;
  const id = path === 'onceki' ? 'onceki-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) : path;
  if (!db) {
    try { return lbkSave(id, data, why) ? id : false; }
    catch (e) { return false; }
  }
  try { await db.doc('backups/' + id).set({at: stamp(), day: today(), why, counts: cnts(data), state: JSON.parse(JSON.stringify(data))}); return id; } catch (e) { return false; }
}
async function bkSaveVerified(path, data, why) {
  const id = await bkSave(path, data, why); if (!id) return false;
  if (!db) { const x = lbkList().find(y => y.id === id); return !!x && canonical(x.state) === canonical(data) && id; }
  try { const ref = db.doc('backups/' + id); if (typeof ref.get !== 'function') return false; const g = await ref.get(); return !!(g.exists && canonical((g.data() || {}).state) === canonical(data)) && id; } catch (e) { return false; }
}
async function autoBackup() {
  if (!CNT(S) || ST().ornek) return;
  if (!db) { if (!lbkList().some(x => x.day === today() && /^g/.test(x.id))) lbkSave('g' + today(), S, 'Günlük otomatik yedek (bu telefonda)'); return; }
  const d = today(), slot = 'g' + d.slice(8, 10), mon = 'a' + d.slice(0, 7);
  try {
    const g = await db.doc('backups/' + slot).get();
    if (!g.exists || (g.data() || {}).day !== d) await bkSave(slot, S, 'Günlük otomatik yedek');
    const m = await db.doc('backups/' + mon).get();
    if (!m.exists) await bkSave(mon, S, 'Aylık kalıcı yedek');
  } catch (e) {}
}
// Yerel değişiklik, sunucu onayına kadar sayfa yeniden açılsa bile korunur.
const pendingKey = KEY + '.pending';
let pendingCloud = false, conflict = false;
try { pendingCloud = !!localStorage.getItem(pendingKey); } catch (e) { pendingCloud = true; }
function markPending() {
  if (DEMO || (!hasClaude && !pendingCloud)) return;
  pendingCloud = true;
  try { localStorage.setItem(pendingKey, '1'); } catch (e) {}
}
function clearPending() {
  pendingCloud = false;
  try { localStorage.removeItem(pendingKey); } catch (e) {}
}
function canonical(data) {
  return JSON.stringify(data, (_, x) => x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
}
/* ---------- Kayıt bazlı eşitleme: iki cihazın değişiklikleri kayıt kayıt birleşir ---------- */
const BASEKEY = KEY + '.base';
let syncBase = null;
try { const b = JSON.parse(localStorage.getItem(BASEKEY)); if (validState(b)) syncBase = b; } catch (e) {}
function setBase(d) { syncBase = JSON.parse(JSON.stringify(d)); try { localStorage.setItem(BASEKEY, JSON.stringify(d)); } catch (e) {} }
const VOLATILE = new Set(['updated', 'importedAt', 'matched']);
const strip = x => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([k]) => !VOLATILE.has(k))) : x;
const same = (a, b) => canonical(strip(a)) === canonical(strip(b));
const RCOLS = ['seasons', 'harvests', 'expenses', 'payments', 'invoices', 'shipments', 'tpay', 'trash', 'ayriKayit'];
const RKEY = {trash: x => (x.t || '') + ':' + (x.item && x.item.id) + ':' + (x.at || '')};
function invoiceMergeKey(rows) {
  const ids = new Map();
  const pair = x => JSON.stringify([invSeller(x), String(x.no || '').trim(), String(x.vkn || '').trim() ? '' : String(x.date || '')]);
  const uuid = x => String(x.uuid || '').trim().toLowerCase();
  const rich = new Map();
  rows.filter(x => x && x.no && x.date && hasInvSeller(x)).forEach(x => {
    const k = JSON.stringify([String(x.no).trim(), String(x.date)]);
    if (!rich.has(k)) rich.set(k, new Set());
    rich.get(k).add(pair(x));
  });
  const identity = x => {
    if (hasInvSeller(x)) return pair(x);
    const k = JSON.stringify([String(x.no || '').trim(), String(x.date || '')]), candidates = rich.get(k);
    return candidates && candidates.size === 1 ? [...candidates][0] : pair(x);
  };
  for (const x of rows) if (x && uuid(x)) {
    const k = identity(x);
    if (!ids.has(k)) ids.set(k, new Set());
    ids.get(k).add(uuid(x));
  }
  // Eski UUID'siz fatura ancak tek bir olası belge varsa onunla birleştirilir.
  return x => {
    const p = identity(x), known = ids.get(p);
    const u = uuid(x) || (known?.size === 1 ? [...known][0] : '');
    return u ? JSON.stringify(['uuid',JSON.parse(p)[0],u]) : p;
  };
}
const later = (a, b) => (a && b ? (String(a) > String(b) ? a : b) : a || b) ?? undefined;
const SAUTO = {lastDrive: later, lastDriveXl: later, lastExport: later, kurulum: later, driveFails: (a, b) => b ?? a, driveFolder: (a, b) => b || a,
  yeniGoruldu: (a, b) => [a, b].filter(Boolean).sort((x, y) => String(x).localeCompare(String(y), undefined, {numeric: true})).pop()};
/* base: iki cihazın en son ortak gördüğü bulut hali. Aynı kayıt iki yerde farklı değiştiyse birleştirilmez, çakışma sayılır. */
/* pick: çakışan kayıt için kullanıcının seçimi ({'harvests:id': 'mine' | 'theirs'}). Seçilmeyen çakışma clash listesine girer. */
function merge3(base, mine, theirs, pick = {}, tabs = false) {
  const out = JSON.parse(JSON.stringify(theirs)), clash = [], mineOnly = new Map();
  for (const c of RCOLS) {
    const kf = c === 'invoices' || c === 'ayriKayit' ? invoiceMergeKey([base,mine,theirs].flatMap(s => s[c] || [])) : RKEY[c] || (x => x.id);
    const key = x => x && kf(x) != null ? String(kf(x)) : null;
    const map = a => new Map((Array.isArray(a) ? a : []).filter(key).map(x => [key(x), x]));
    const B = map(base[c]), M = map(mine[c]), T = map(theirs[c]);
    if (!M.size && !B.size) continue;
    let res = Array.isArray(out[c]) ? out[c].slice() : [];
    const put = (k, v) => { const i = res.findIndex(x => key(x) === k); if (i >= 0) res[i] = JSON.parse(JSON.stringify(v)); else res.push(JSON.parse(JSON.stringify(v))); };
    const choose = (k, m, t, onMine) => { const id = c + ':' + k; if (pick[id] === 'mine') onMine(); else if (pick[id] !== 'theirs') clash.push({id, c, mine: m || null, theirs: t || null}); };
    for (const [k, m] of M) {
      const b = B.get(k), t = T.get(k);
      if (b && same(m, b)) continue;
      if (!b) {
        if (!t) { put(k, m); if (c === 'harvests') mineOnly.set(k, m); }
        else if (!same(m, t)) {
          if (c === 'invoices') {
            /* Bu tarafta fatura elle girilmiş hasada bağlandı, öbür tarafta kendiliğinden yeni satır açıldıysa ve o satıra dokunulmadıysa bağlı olan kalır; aynı mal iki kez sayılmaz. */
            const bag = (m.links || []).flatMap(l => l.harvestIds || []);
            const oto = !m.added && bag.length && t.added && !(t.links || []).length ? (out.harvests || []).find(h => h.id === t.added) : null;
            if (oto && !bag.includes(oto.id) && oto.invoiceNo === t.no && oto.created && oto.created === oto.updated && !(base.harvests || []).some(h => h.id === oto.id) && bag.every(id => out.harvests.some(h => h.id === id))) {
              out.harvests = out.harvests.filter(h => h.id !== oto.id); put(k, m); continue;
            }
            /* Aynı faturadan iki cihazda açılan yeni hasatlardan yalnız birini al. */
            const local = m.added && mineOnly.get(String(m.added));
            if (!local || !local.invoiceNo || local.invoiceNo !== m.no) continue;
            const remoteIds = [t.added, ...(t.links || []).flatMap(l => l.harvestIds || [])].filter(Boolean);
            if (remoteIds.includes(local.id)) continue;
            const remote = out.harvests.find(h => remoteIds.includes(h.id));
            if (!remote) continue;
            if (local.created !== local.updated) {
              const id = 'harvests:' + local.id;
              if (remote.id !== t.added || remote.invoiceNo !== t.no || (base.harvests || []).some(h => h.id === remote.id)) {
                /* Bağlı elle girilmiş satırlar tek bir otomatik hasatla değiştirilemez. */
                clash.push({id, c: 'harvests', mine: local, theirs: remote, autoInvoice: true, whole: true});
                continue;
              }
              if (!pick[id]) clash.push({id, c: 'harvests', mine: local, theirs: remote, autoInvoice: true});
              if (pick[id] === 'mine') {
                out.harvests = out.harvests.filter(h => h.id !== remote.id);
                put(k, m);
                continue;
              }
            }
            out.harvests = out.harvests.filter(h => h.id !== local.id);
          } else if (c !== 'trash') choose(k, m, t, () => put(k, m));
        }
        continue;
      }
      if (!t) { choose(k, m, null, () => put(k, m)); continue; }
      if (same(t, b) || same(t, m)) put(k, m); else choose(k, m, t, () => put(k, m));
    }
    for (const [k, b] of B) if (!M.has(k)) { const t = T.get(k); if (t && !same(t, b)) choose(k, null, t, () => { res = res.filter(x => key(x) !== k); }); else res = res.filter(x => key(x) !== k); }
    out[c] = res;
  }
  const sb = base.settings || {}, sm = mine.settings || {}, st = theirs.settings || {}, so = out.settings = {...st};
  for (const k of new Set([...Object.keys(sm), ...Object.keys(sb)])) {
    if (canonical(sm[k]) === canonical(sb[k])) continue;
    if (k === 'chkSeen') { so[k] = [...new Set([...(st[k] || []), ...(sm[k] || [])])]; continue; }
    const id = 'settings:' + k;
    if (canonical(st[k]) === canonical(sb[k]) || pick[id] === 'mine') { if (k in sm) so[k] = sm[k]; else delete so[k]; }
    else if (canonical(st[k]) !== canonical(sm[k])) {
      /* Uygulamanın kendi tuttuğu tarih/sayaç ayarları kendiliğinden birleşir; kullanıcının ayarı iki cihazda farklı değiştiyse sorulur */
      if (SAUTO[k]) { const v = SAUTO[k](sm[k], st[k]); if (v === undefined) delete so[k]; else so[k] = v; }
      else if (pick[id] !== 'theirs') clash.push({id,c:'settings',mine:sm[k],theirs:st[k]});
    }
  }
  for (const k of Object.keys(mine)) if (!RCOLS.includes(k) && k !== 'settings' && canonical(mine[k]) !== canonical(base[k]) && canonical(theirs[k]) === canonical(base[k])) out[k] = JSON.parse(JSON.stringify(mine[k]));
  /* Bir tarafta kaldırılan sezona öbür tarafta kayıt girildiyse sezon geri konur; kayıt hiçbir toplamda görünmez kalmasın */
  const var_ = new Set((out.seasons || []).map(x => x.id));
  for (const c of ['harvests', 'expenses', 'payments', 'shipments', 'tpay', 'invoices', 'ayriKayit']) for (const x of out[c] || []) if (x && x.season && !var_.has(x.season)) {
    const z = [mine, theirs, base].flatMap(s => s.seasons || []).find(s => s.id === x.season);
    if (z) { out.seasons.push(JSON.parse(JSON.stringify(z))); var_.add(z.id); }
  }
  if (!(out.seasons || []).some(x => x.id === out.active)) out.active = var_.has(theirs.active) ? theirs.active : mine.active;
  return {data: out, clash};
}
/* Bu cihazda gönderilmemiş değişiklik varken bulut değiştiyse: çakışma yoksa birleştir, varsa eşitlemeyi durdurup sor */
function mergeCloud(d) {
  if (!syncBase) return false;
  const m = merge3(syncBase, S, d);
  if (m.clash.length) return m.clash;
  if (!validState(m.data)) return false;
  if (!acceptCloud(m.data)) return true;
  setBase(d); lastCloud = d;
  if (canonical(m.data) !== canonical(d)) { markPending(); push(); }
  status('Diğer cihazdaki kayıtlarla birleştirildi · ' + hm());
  return true;
}
function acceptCloud(data, dropOk) {
  const previous = S;
  if (bridgeChanged(previous, data)) { ready = false; status(bridgeWarning); return false; }
  const changed = canonical(data) !== canonical(previous);
  if (changed) {
    // Önceki sürümün henüz eşitleme işareti olmayan kayıtlarını da koru.
    if (!ready && !conflict && raw !== null) {
      try {
        localStorage.setItem(KEY + '.beforeSync', JSON.stringify({
          at: stamp(), why: 'İlk eşitleme öncesi cihaz kaydı', counts: cnts(previous), state: previous
        }));
      } catch (e) {
        status('Eşitleme öncesi yedek alınamadı. Cihaz kayıtları korunuyor.');
        return false;
      }
    }
    if (ready && !dropOk && CNT(data) < CNT(previous) - 1) {
      /* Buluttan gelen halde birden çok kayıt eksik: önce bu cihazdaki dolu hal yedeklenir, yedek doğrulanmadan uygulanmaz */
      const id = 'k' + Date.now();
      if (!lbkSave(id, previous, 'Bu cihazdaki daha dolu hali korundu')) {
        bkSaveVerified(id, previous, 'Bu cihazdaki daha dolu hali korundu').then(ok => { if (ok && canonical(S) === canonical(previous)) acceptCloud(data, true); else if (!ok) status('Buluttaki halde kayıt eksik; güvenlik yedeği alınamadığı için uygulanmadı. Kayıtlar bu cihazda duruyor.'); });
        return false;
      }
      if (db) bkSave(id, previous, 'Bu cihazdaki daha dolu hali korundu');
    }
    S = JSON.parse(JSON.stringify(data));
    if (!cache()) {
      S = previous;
      ready = false;
      status('Bulut kopyası cihaza yazılamadı. Eşitleme durdu.');
      return false;
    }
    ayriSet();
    soft();
  }
  clearPending();
  conflict = false;
  setBase(data);
  status('Tüm kayıtlar güncel · ' + hm());
  if (!ready) {
    ready = true;
    if (toOpenSeason(S)) { markPending(); cache(); push(); soft(); }
    importInbox(); gmailCheck();
    setTimeout(autoBackup, 3000);
    setTimeout(() => driveBackup(false), 6000);
  }
  return true;
}
let clashes = [];
const CDESC = {settings: 'Ayar', harvests: 'Hasat', expenses: 'Masraf', payments: 'Tahsilat', invoices: 'Fatura', shipments: 'Giden kasa', tpay: 'Diğer alıcı ödemesi', seasons: 'Sezon', ayriKayit: 'Diğer alıcı faturası'};
const SNAME = {ad: 'Ad', urun: 'Ürün', halci: 'Halci', kesinti: 'Kesinti oranı', donum: 'Sera alanı', area: 'Sera / bölüm', halciVkn: 'Halcinin vergi no', ayri: 'İkinci alıcı', ayriVkn: 'İkinci alıcının vergi no', gmailFrom: 'Gönderen e-posta', gmailKonu: 'Konu kelimesi', gmailGun: 'Gün sayısı', kopru: 'Köprü adresi', kopruAnahtar: 'Köprü anahtarı'};
function recDesc(c, x, id) {
  if (c === 'settings') { const k = String(id || '').slice(9), gizli = /anahtar|kopru|vkn/i.test(k);
    return (SNAME[k] || k) + ': ' + (x == null || x === '' ? 'boş' : gizli ? '…' + String(x).slice(-4) : typeof x === 'object' ? 'değişti' : String(x)); }
  if (!x) return 'Silinmiş';
  if (c === 'harvests') return fd(x.date) + ' · ' + num(x.kg, 0) + ' kg' + (x.price ? ' × ' + TL(x.price) : '') + ' · ' + TL(x.net);
  if (c === 'expenses') return fd(x.date) + ' · ' + (x.desc || x.cat || '') + ' · ' + TL(x.amount, 0);
  if (c === 'payments' || c === 'tpay') return fd(x.date) + ' · ' + TL(x.amount, 0) + (x.status ? ' · ' + (PST[x.status] || x.status) : '');
  if (c === 'shipments') return fd(x.date) + ' · ' + num(x.kasa, 0) + ' kasa';
  if (c === 'seasons') return (x.name || '') + (x.closed ? ' (kapalı)' : '');
  return x.no || x.id || '';
}
/* Çakışma: yalnızca iki cihazda farklı değişen kayıtlar sorulur; geri kalan her şey (çakışma sırasında girilenler dahil) birleşir */
function showConflict(list) {
  if (list) clashes = list;
  conflict = true;
  ready = false;
  status(clashes.length ? clashes.length + ' kayıt iki cihazda farklı değiştirildi; hangisinin kalacağını seç. Kayıtların bu telefonda duruyor.' : 'Yerel kayıtlarla bulut arasında çakışma var. Eşitleme durdu.');
  const button = document.createElement('button');
  button.className = 'sec';
  button.style.cssText = 'margin-left:8px;min-height:34px;font-size:13px;padding:0 10px';
  button.textContent = clashes.length ? 'Seç' : 'Kopyaları incele';
  button.onclick = conflictDlg;
  $('#sync').append(button);
}
async function resolveConflict(choice, remote, local) {
  if (!conflict || remote !== lastCloud || local !== canonical(S)) { toast('Kayıtlar bu arada değişti. Yeniden seç.'); return false; }
  let next;
  if (syncBase && !clashes.some(x => x.whole)) {
    const picks = typeof choice === 'string' ? Object.fromEntries(clashes.map(x => [x.id, choice])) : choice;
    const m = merge3(syncBase, S, remote, picks);
    if (m.clash.length) { showConflict(m.clash); toast('Yeni bir farklılık çıktı. Yeniden seç.'); return false; }
    if (!validState(m.data)) { toast('Birleştirilemedi. Kayıtlar değiştirilmedi.'); return false; }
    next = m.data;
  } else next = choice === 'mine' ? JSON.parse(JSON.stringify(S)) : remote;
  /* Önce iki taraf da yedeklenir; yedek alınamazsa hiçbir şey değişmez */
  const t = Date.now();
  /* İki taraf da yedeklenir ve yedekler geri okunup içerikleri karşılaştırılır; biri doğrulanamazsa seçim uygulanmaz */
  if (!await bkSaveVerified('cakisma-' + t, S, 'Çakışma çözülmeden önce bu telefondaki hal') || !await bkSaveVerified('cakisma-bulut-' + t, remote, 'Çakışma çözülmeden önce buluttaki hal')) { toast('Güvenlik yedeği alınamadı ya da doğrulanamadı. Kayıtlar değiştirilmedi.'); return false; }
  if (!conflict || remote !== lastCloud || local !== canonical(S)) { toast('Kayıtlar bu arada değişti. Yeniden seç.'); return false; }
  if (!acceptCloud(next, true)) return false;
  setBase(remote); lastCloud = remote; clashes = [];
  if (canonical(next) !== canonical(remote)) { markPending(); push(); }
  toast('Kayıtlar birleştirildi');
  return true;
}
function conflictDlg() {
  if (syncBase && lastCloud) clashes = merge3(syncBase, S, lastCloud).clash;
  const whole = clashes.some(x => x.whole);
  const remote = lastCloud, local = canonical(S), pick = {};
  const rows = clashes.map((x, i) => `<li style="display:block"><b>${esc(CDESC[x.c] || x.c)}</b><div class="seg" style="margin-top:6px">
    <button type="button" data-pk="${i}" data-v="mine" style="min-height:56px;line-height:1.25">Bu telefondaki<br><small>${esc(recDesc(x.c, x.mine, x.id))}</small></button>
    <button type="button" data-pk="${i}" data-v="theirs" style="min-height:56px;line-height:1.25">Buluttaki<br><small>${esc(recDesc(x.c, x.theirs, x.id))}</small></button></div></li>`).join('');
  dialog(`<h3>Kayıtlar farklı</h3>${!whole && clashes.length
    ? `<p class="note" style="font-size:15px">Aşağıdaki ${clashes.length > 1 ? clashes.length + ' kayıt' : 'kayıt'} iki cihazda farklı değiştirildi. Her biri için hangisinin kalacağını seç. Diğer bütün kayıtlar, iki cihazda girilen yeniler dahil, kendiliğinden birleşir. Önce iki taraf da yedeklenir.</p><ul class="list">${rows}</ul><div class="btns"><button class="pri" id="cfApply" disabled>Seçimleri uygula</button></div>`
    : `<p class="note" style="font-size:15px">Bu telefondaki değişiklikler buluta gönderilmedi ve kayıt kayıt karşılaştırılamıyor. Hangi kopyanın kalacağını seç; diğeri önce yedeklenir, istersen ona geri dönebilirsin.</p>`}
    <div class="btns"><button class="sec" id="useLocal" style="flex:1">${clashes.length ? 'Hepsinde bu telefondaki' : 'Bu telefondakini kullan'}</button><button class="sec" id="useCloud" style="flex:1">${clashes.length ? 'Hepsinde buluttaki' : 'Buluttakini kullan'}</button></div>
    <div class="btns"><button class="sec" id="localCopy" style="flex:1">Telefondakini indir</button><button class="sec" id="cloudCopy" style="flex:1">Buluttakini indir</button></div>
    <div class="btns"><button class="sec" data-close style="flex:1">Sonra karar ver</button></div>`, d => {
    const run = async ch => { const b = [...d.querySelectorAll('button')]; b.forEach(x => x.disabled = true); if (await resolveConflict(ch, remote, local)) d.remove(); else { d.remove(); } };
    d.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => {
      pick[clashes[b.dataset.pk].id] = b.dataset.v;
      d.querySelectorAll(`[data-pk="${b.dataset.pk}"]`).forEach(x => x.classList.toggle('on', x === b));
      const ap = d.querySelector('#cfApply'); if (ap) ap.disabled = Object.keys(pick).length < clashes.length;
    });
    const ap = d.querySelector('#cfApply'); if (ap) ap.onclick = () => run({...pick});
    d.querySelector('#useLocal').onclick = () => run('mine');
    d.querySelector('#useCloud').onclick = () => run('theirs');
    d.querySelector('#localCopy').onclick = () => deliver('telefondaki.json', JSON.stringify(S), 'application/json');
    d.querySelector('#cloudCopy').onclick = () => deliver('buluttaki.json', JSON.stringify(remote), 'application/json');
  });
}
let refreshAfterWrite = null;
/* Claude bulutunda işlem yoksa lease zorunludur; kilitsiz/sona ermiş lease yazımı engeller. */
const BUSY = {busy: true};
let devId = null;
function holder() {
  if (devId) return devId;
  devId = uid();
  return devId;
}
const UNSAFE_LEASE = {unsafeLease: true};
let leaseFails = 0;
async function leased(fn) {
  const lock = db.doc('meta/yazma');
  if (typeof lock.acquire !== 'function') return UNSAFE_LEASE;
  const started = Date.now(), ttl = 6000;
  let l = null;
  /* Kilit geçici bir hatayla alınamazsa birkaç kez yeniden denenir; sürekli hata verirse kayıt bu cihazda bekler */
  try { l = await lock.acquire({holder: holder(), ttlMs: ttl}); leaseFails = 0; } catch (e) { return ++leaseFails > 5 ? UNSAFE_LEASE : BUSY; }
  if (!l || l.acquired !== true) return BUSY;
  /* Claude kilidin bitişini tarih metni olarak verir (RFC 3339). Telefonun saati sunucudan farklı olabileceği için
     süre bu cihazın kendi saatiyle ölçülür: kilit istenmeden önceki an + süre. Böylece eşitleme yanlışlıkla durmaz. */
  const leaseUntil = started + ttl;
  if (leaseUntil <= Date.now()) return BUSY;
  let staged = null;
  const out = await fn({get: r => r.get(), set: (r, v) => { staged = [r, v]; }});
  if (Date.now() >= leaseUntil) return BUSY;
  if (staged) await staged[0].set(staged[1]);
  return out;
}
async function push() {
  if (conflict) return showConflict();
  if (!db || !ready) return;
  if (inflight) { again = true; return; }
  if (!pendingCloud) return;
  inflight = true;
  try {
    do {
      again = false;
      const ref = db.doc('state/main');
      const c = JSON.parse(JSON.stringify(S));
      const base = syncBase;
      if (base && CNT(c) < CNT(base) - 1 && !await bkSaveVerified('k' + Date.now(), base, 'Birden çok kayıt eksildi; önceki hali korundu')) {
        status('Birden çok kayıt eksildi ama güvenlik yedeği alınamadı; buluta gönderilmedi. Kayıtlar bu cihazda duruyor.'); return;
      }
      // İşlem yeniden çalıştırılabilir. Onay gelene kadar cihaz verisini değiştirme.
      /* İşlem (transaction) olmayan bulutta (Claude): kısa süreli yazma kilidi alınır, bulut okunur, değişmemişse yazılır */
      const tx = typeof db.runTransaction === 'function' ? fn => db.runTransaction(fn) : typeof ref.get === 'function' ? leased : null;
      if (!tx) {
        status('Kayıt bu cihazda. Bulut güvenli eşzamanlı yazmayı desteklemediği için eşitleme bekliyor.');
        return;
      }
      const remote = await tx(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) {
          if (base) throw new Error('Bulut kaydı bulunamadı');
        } else {
          const r = JSON.parse(JSON.stringify(snap.data()));
          if (!validState(r)) throw new Error('Geçersiz bulut kaydı');
          if (!r.invoices) r.invoices = [];
          if (!base || canonical(r) !== canonical(base)) return r;
          if (bridgeChanged(r, c)) throw new Error(bridgeWarning);
        }
        tx.set(ref, c);
        return null;
      });
      if (remote === UNSAFE_LEASE) { status('Bulutta güvenli kilit API’si yok veya kilit doğrulanamadı. Kayıt bu cihazda bekliyor.'); return; }
      if (remote === BUSY) { status('Diğer cihaz kaydediyor; birazdan yeniden denenecek · kayıtlar bu cihazda'); setTimeout(push, 2000 + Math.random() * 3000); return; }
      if (remote) {
        if (bridgeChanged(S, remote)) { ready = false; status(bridgeWarning); return; }
        lastCloud = remote;
        const m = base && merge3(base, S, remote);
        if (!m || m.clash.length || !validState(m.data)) return showConflict(m ? m.clash : []);
        const before = S; S = m.data;
        if (!cache()) { S = before; throw new Error('Yerel kayıt başarısız'); }
        setBase(remote); ayriSet(); soft();
        again = canonical(S) !== canonical(remote);
        continue;
      }
      lastCloud = c; setBase(c);
    } while (again);
    if (canonical(lastCloud) === canonical(S)) {
      clearPending();
      cloud = 'tamam';
      status(lastMsg + ' · ' + hm() + ' · tüm cihazlarda');
    }
  }
  catch (e) { cloud = 'hata'; status(e && e.message === bridgeWarning ? bridgeWarning + ' Buluttaki uyumsuz ayar kabul edilmedi; bu cihazdaki köprü korundu.' : 'Buluta kaydedilemedi. Eşitleme bekliyor.'); }
  finally {
    inflight = false;
    const refresh = refreshAfterWrite;
    refreshAfterWrite = null;
    if (refresh && !conflict && !pendingCloud) refresh();
  }
}
function save(msg) {
  let wasPending = pendingCloud;
  if (hasClaude && !wasPending) {
    try { wasPending = !!localStorage.getItem(pendingKey); } catch (e) { wasPending = true; }
  }
  markPending();
  if (!cache()) {
    /* Telefona yazılamadı: değişiklik geri alınır, toplamlarda ve listede kalmaz (form değerleri done() içinde korunur).
       İki sekme çakışmasında geri alınmaz: o durumda kullanıcı iki sekmeyi karşılaştırıp seçer. */
    if (!tabWarning && okState) { try { const back = JSON.parse(okState); if (validState(back)) { if (!back.invoices) back.invoices = []; S = back; ayriSet(); } } catch (e) {} }
    if (!wasPending && pendingCloud) clearPending();
    const warning = tabWarning || 'Kaydedilemedi. Depolama iznini ve boş alanı kontrol edin. Sayfayı kapatmadan yedek indirin.';
    if (tabWarning) tabNotice(); else status(warning);
    toast(warning); return false;
  }
  lastMsg = msg || 'Kaydedildi';
  status(lastMsg + ' · ' + hm() + (db && ready ? ' · buluta gönderiliyor' : ' · bu cihazda'));
  push();
  return true;
}
const stateCopy = () => JSON.parse(JSON.stringify(S));
/* Sayfa yenilenirken o sırada başka bir formda yazılmış olanlar silinmez */
function saveRollback(before, msg) {
  if (save(msg)) { keepRender(); return true; }
  S = before;
  keepRender();
  return false;
}
// Eski yedeklerde bağlantı eksik olabilir. Anahtarı farklı bir adrese taşımayın.
function preserveBridge(previous, incoming) {
  const from = previous.settings || {}, to = incoming.settings || {};
  if (DEMO || from.ornek || to.ornek || !from.kopru || !from.kopruAnahtar) return;
  const same = to.kopru && String(to.kopru).trim() === String(from.kopru).trim();
  const matchingSeller = ['halciVkn','ayriVkn'].some(k => from[k] && from[k] === to[k]) &&
    ['halciVkn','ayriVkn'].every(k => !to[k] || from[k] === to[k]);
  if (same || (matchingSeller && !('kopru' in to) && !to.kopruAnahtar)) {
    incoming.settings = {...to, kopru:from.kopru, kopruAnahtar:from.kopruAnahtar};
  }
}
/* Yedek yüklenmeden önce içindeki kayıtlar tek tek kontrol edilir: uygulamayı açılmaz yapacak eksik bir kayıt varsa
   yedek hiç yüklenmez, telefondaki kayıtlar aynen kalır. Sorun yoksa boş döner. */
function restoreProblem(d) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x), arr = a => a == null || Array.isArray(a);
  const date = v => {
    if (v == null || v === '') return true;
    if (typeof v !== 'string') return false;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]*)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(v); if (!m) return false;
    const y = Number(m[1]), mo = Number(m[2]), day = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, day));
    return mo >= 1 && mo <= 12 && day >= 1 && dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === day;
  };
  const numOk = v => v == null || v === '' || ((typeof v === 'number' || typeof v === 'string') && Number.isFinite(Number(v)));
  const uniqueIds = a => { const ids = a.map(x => x && x.id); return ids.every(x => (typeof x === 'string' && x.length > 0) || Number.isSafeInteger(x)) && new Set(ids.map(String)).size === ids.length; };
  if (!obj(d) || !Array.isArray(d.seasons) || !d.seasons.length || !Array.isArray(d.harvests)) return 'yedek';
  for (const k of ['expenses','payments','invoices','shipments','tpay','ayriKayit','trash','ornekAyri']) if (!arr(d[k])) return 'yedek';
  if (d.ayriFaturalar != null && !Array.isArray(d.ayriFaturalar)) return 'diğer alıcı faturası';
  for (const k of ['seasons','harvests','expenses','payments','shipments','tpay']) if (!uniqueIds(d[k] || [])) return 'mükerrer kimlik';
  if (!d.seasons.every(x => obj(x) && x.id && date(x.start) && (typeof x.closed === 'boolean' || date(x.closed)))) return 'sezon';
  const sid = new Set(d.seasons.map(x => x.id));
  for (const h of d.harvests) if (!h.id || !date(h.date) || !numOk(h.kg) || !numOk(h.net) || !numOk(h.price) || !arr(h.lines) || (h.lines || []).some(l => !obj(l))) return 'hasat';
  for (const k of ['expenses', 'payments', 'tpay']) for (const x of d[k] || []) if (!x.id || !date(x.date) || !numOk(x.amount) || !date(x.due)) return k === 'expenses' ? 'masraf' : 'tahsilat';
  for (const x of d.shipments || []) if (!x.id || typeof x.date !== 'string' || !date(x.date) || !numOk(x.kasa) || !arr(x.skip) || (x.skip || []).some(v => typeof v !== 'string')) return 'giden kasa';
  const invoices = [...(d.invoices || []), ...(d.ayriKayit || []), ...(d.ornekAyri || []), ...(d.ayriFaturalar || [])];
  /* Diğer alıcının faturası e-postada nasılsa öyle saklanır; tarihi boş olabilir. Uygulama kendi yedeğini geri çevirmesin. */
  const ayriF = new Set([...(d.ayriKayit || []), ...(d.ayriFaturalar || [])]);
  for (const i of invoices) {
    if (!obj(i) || !i.no || (typeof i.date !== 'string' && !(i.date == null && ayriF.has(i))) || !date(i.date) || !Array.isArray(i.lines) || !i.lines.every(obj) || !arr(i.deductions) || (i.deductions || []).some(x => !obj(x)) || !arr(i.links) || !arr(i.left) || !arr(i.ship) || (i.notes != null && (!Array.isArray(i.notes) || i.notes.some(x => typeof x !== 'string'))) || (i.deleted != null && (!Array.isArray(i.deleted) || i.deleted.some(x => typeof x !== 'string'))) || (i.addedLines != null && (!Array.isArray(i.addedLines) || i.addedLines.some(x => !Number.isInteger(x) || x < 0 || x >= i.lines.length))) || (i.ship || []).some(x => typeof x !== 'string')) return 'fatura';
    if ((i.links || []).some(L => !obj(L) || !Number.isInteger(L.line) || !i.lines[L.line] || !Array.isArray(L.harvestIds))) return 'fatura bağlantısı';
    if ((i.left || []).some(k => !Number.isInteger(k) || !i.lines[k])) return 'fatura';
  }
  for (const x of d.trash || []) if (!obj(x) || !['h','e','p','t'].includes(x.t) || !date(x.at) || !obj(x.item) || !x.item.id || !date(x.item.date) || !numOk(x.t === 'h' ? x.item.kg : x.item.amount)) return 'silinen kayıt';
  if (![...d.harvests, ...(d.expenses || []), ...(d.payments || []), ...(d.shipments || [])].every(x => !x.season || sid.has(x.season))) return 'sezon';
  return '';
}
async function restoreState(data, why, msg) {
  if (!validState(data)) { toast('Yedek geçersiz. Kayıtlar değiştirilmedi.'); return false; }
  const bad = restoreProblem(data);
  if (bad) { toast('Yedekte eksik ya da bozuk bir ' + bad + ' kaydı var. Yedek yüklenmedi; kayıtların aynen duruyor.'); return false; }
  if (data.ayriEksik) { toast('Bu JSON yedeğinde diğer alıcının faturaları eksik. Yedek yüklenmedi; tam yedeği alın.'); return false; }
  const next = JSON.parse(JSON.stringify(data));
  delete next.ayriEksik; delete next.ayriFaturalar;
  preserveBridge(S, next);
  if (bridgeChanged(S, next)) { toast(bridgeWarning); return false; }
  const before = S, snapshot = JSON.stringify(before), eskiYedek = db ? null : localStorage.getItem(LBK), eskiSay = lbkList().length;
  const guvenlik = await bkSaveVerified('onceki', before, why);
  if (!guvenlik) {
    toast('Güvenlik yedeği alınamadı. Kayıtlar değiştirilmedi.'); return false;
  }
  if (before !== S || snapshot !== JSON.stringify(S)) {
    toast('Kayıtlar değişti. Geri yüklemeyi yeniden deneyin.'); return false;
  }
  if (!next.invoices) next.invoices = [];
  toOpenSeason(next); /* Kapalı sezonda alınmış bir yedeğe dönülse de uygulama güncel sezonda açılır; kayıtlar değişmez */
  S = next; koru = guvenlik; let oldu = false;
  try { oldu = save(msg); } finally { koru = ''; }
  if (!oldu) {
    S = before; ayriSet();
    /* Yükleme olmadı, kayıtlar yerinde: yer açmak için düşen eski yedekler geri konur */
    if (eskiYedek && lbkList().length <= eskiSay) try { localStorage.setItem(LBK, eskiYedek); } catch (e) {}
    return false;
  }
  ayriSet();
  ui.edit = null; ui.taslak = {}; ui.deneme = {};
  return true;
}
const editing = () => { const a = document.activeElement; return a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.closest('form'); };
/* Arka planda gelen güncellemeler (Gmail, bulut, yedek) sayfayı yenilerken formda yazılanları silmesin */
const duzenlenen = () => ui.edit && (S[ARR[ui.edit.t]] || []).find(x => x.id === ui.edit.id);
/* Form açıkken kayıt başka yerden değiştiyse eski değerler üzerine yazılmaz: form güncel haliyle yenilenir, yazılanlar korunur, kullanıcı bir kez daha onaylar */
function bayat() {
  const x = duzenlenen(); if (!x || !ui.edit.asil || JSON.stringify(x) === ui.edit.asil) return false;
  ui.edit.asil = JSON.stringify(x); keepRender(); fail('Bu kayıt sen düzenlerken değişti. Form güncel haliyle yenilendi; kontrol edip yeniden kaydet.'); return true;
}
const kutu = x => x.type === 'checkbox' || x.type === 'radio';
const formDegisti = x => kutu(x) ? x.checked !== x.defaultChecked : x.tagName === 'SELECT' ? x.selectedIndex !== Math.max(0, [...x.options].findIndex(o => o.defaultSelected)) : x.value !== x.defaultValue;
const formOku = () => [...document.querySelectorAll('#view form input, #view form select, #view form textarea')].filter(x => x.id && formDegisti(x)).map(x => [x.id, kutu(x) ? x.checked : x.value]);
function formYaz(keep) {
  if (!keep || !keep.length) return;
  keep.forEach(([id, v]) => { const x = document.getElementById(id); if (!x || x.disabled) return; if (typeof v === 'boolean') x.checked = v; else x.value = v; });
  if ($('#h-kg')) calcH();
}
function keepRender() {
  /* Düzenlenen kayıt bu arada kapandıysa eski değerler yeni kayıt formuna taşınmaz */
  const keep = formOku(), once = ui.cizilen, deneme = ui.deneme; render(); ui.deneme = deneme;
  if ((ui.edit ? ui.edit.id : null) === (once || null)) formYaz(keep);
}
function soft() { if (editing() || document.querySelector('.dlg')) deferred = true; else keepRender(); }
document.addEventListener('focusout', () => setTimeout(() => { if (deferred && !editing() && !document.querySelector('.dlg')) { deferred = false; keepRender(); } }, 50));

/* ---------- Faturalar: halcinin e-faturası → hasat ---------- */
const DED = {HKSKOMISYON: 'Komisyon', HKSKOMISYONKDV: 'Komisyon KDV', HKSGVTEVKIFAT: 'Gelir vergisi stopajı', HKSDIGERMASRAFLAR: 'Diğer masraflar', HKSDIGERKDV: 'Diğer masraf KDV', HKSRUSUM: 'Hal rüsumu', HKSBAGKUR: 'Bağkur kesintisi', HKSBAGKURTEVKIFAT: 'Bağ-Kur prim kesintisi', HKSBORSA: 'Borsa tescil'};
const days = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
function claimedIds() { const c = new Set(); S.invoices.forEach(i => { (i.links || []).forEach(l => l.harvestIds.forEach(x => c.add(x))); if (i.added) c.add(i.added); }); return c; }
function linkInvoice(inv) {
  const claimed = claimedIds(), links = [], left = [];
  let review = false;
  const cand = S.harvests.filter(h => !claimed.has(h.id) && !closedS(h.season) && h.date && days(inv.date, h.date) >= 0 && days(inv.date, h.date) <= 7);
  inv.lines.forEach((l, li) => {
    if (!isUrun(l) || !(Number(l.qty) > 0)) return; /* 0 kg satır tabloya hasat olarak girmez */
    const q = Number(l.qty), p = Number(l.price), pool = cand.filter(h => !claimed.has(h.id) && h.price === p && (!h.kime || norm(h.kime) === norm(HALCI())));
    const matches = [];
    const combos = (arr, n, st = 0, acc = []) => { if (matches.length > 1) return; if (acc.length === n) { if (Math.abs(acc.reduce((t, h) => t + Number(h.kg), 0) - q) < 1e-6) matches.push(acc.slice()); return; } for (let i = st; i < arr.length && matches.length <= 1; i++) { acc.push(arr[i]); combos(arr, n, i + 1, acc); acc.pop(); } };
    for (let n = 1; n <= 3 && matches.length <= 1; n++) combos(pool, n);
    if (matches.length === 1) { matches[0].forEach(h => claimed.add(h.id)); links.push({line: li, harvestIds: matches[0].map(h => h.id)}); return; }
    if (matches.length > 1) { review = true; left.push(li); return; }
    /* Fiyatı tutmayan ama kilosu birebir aynı, başka alıcıya gitmemiş tek bir elle girilmiş hasat varsa o hasat bu faturanındır */
    const alt = cand.filter(h => !claimed.has(h.id) && !h.invoiceNo && Math.abs(Number(h.kg) - q) < 1e-6 && (!h.kime || norm(h.kime) === norm(HALCI())));
    if (alt.length === 1) { claimed.add(alt[0].id); links.push({line: li, harvestIds: [alt[0].id], fiyat: true}); }
    else {
      if (alt.length || cand.some(h => !claimed.has(h.id) && Math.abs(Number(h.kg) - q) < 1e-6)) review = true;
      left.push(li);
    }
  });
  return {links, left, review};
}
/* Faturanın tabloda karşılığı olmayan ürün satırları: henüz sorulanlar, hasadı silinmiş olanlar ve ürün adı sonradan değiştiği için açıkta kalanlar.
   Kapalı sezonda sadece zaten sorulmakta olan satırlar gelir; eski sezon için yeni soru çıkmaz. */
function acikSatir(i) {
  const has = new Set(S.harvests.map(h => h.id)), dolu = new Set();
  (i.links || []).forEach(L => { if (L.harvestIds.some(x => has.has(x))) dolu.add(L.line); });
  if (i.added && has.has(i.added)) (Array.isArray(i.addedLines) ? i.addedLines : i.lines.map((l, k) => k)).forEach(k => dolu.add(k));
  const acik = i.lines.map((l, k) => k).filter(k => !dolu.has(k) && isUrun(i.lines[k]) && Number(i.lines[k].qty) > 0);
  return closedS(invSeason(i)) ? acik.filter(k => (i.left || []).includes(k)) : acik;
}
/* Faturanın hasadı silinmişse çöpteki kaydı: yeniden eklemek yerine o geri getirilir. */
const copteki = i => (S.trash || []).find(x => x && x.t === 'h' && x.item && (x.item.id === i.added || (i.links || []).some(L => L.harvestIds.includes(x.item.id))) && !S.harvests.some(h => h.id === x.item.id));
/* Bu fatura, elle girilmiş bir hasadın olabilir mi: kilosu aynıysa 30 gün, %10'a kadar farklıysa 10 gün geriye bakılır; kapanmış sezon da dahildir.
   Hiçbiri kendiliğinden bağlanmaz, kullanıcıya sorulur. */
function hasatAday(i, open = acikSatir(i)) {
  if (!open.length) return [];
  const c = claimedIds(), out = [], sets = [open, ...(open.length > 1 ? open.map(k => [k]) : [])];
  const pool = S.harvests.filter(h => h.date && Number(h.kg) > 0 && !c.has(h.id) && !h.invoiceNo && !(h.lines || []).length && !(AYRI() && norm(h.kime) === norm(AYRI())));
  for (const ks of sets) {
    const kg = sum(ks, k => i.lines[k].qty);
    for (const h of pool) {
      if (out.some(x => x.h.id === h.id)) continue;
      const n = days(i.date, h.date), f = Math.abs(Number(h.kg) - kg);
      if (f < .01 ? n >= -3 && n <= 30 : n >= 0 && n <= 10 && f <= kg * .1) out.push({h, hs: [h], ks, f, n});
    }
  }
  /* Tek hasat tutmuyorsa: art arda gelen 2-3 hasadın toplamı (%5'e kadar) bu faturayı veriyor mu */
  if (!out.length && new Set(open.map(k => Number(i.lines[k].price))).size === 1) {
    const kg = sum(open, k => i.lines[k].qty), l = pool.filter(h => !closedS(h.season) && days(i.date, h.date) >= 0 && days(i.date, h.date) <= 10).sort((a, b) => a.date.localeCompare(b.date));
    for (let a = 0; a < l.length; a++) for (const z of [2, 3]) { const hs = l.slice(a, a + z), f = Math.abs(sum(hs, h => h.kg) - kg);
      if (hs.length === z && f <= kg * .05 && hs.every(h => h.season === hs[0].season)) out.push({h: hs[0], hs, ks: open, f, n: days(i.date, hs[0].date)}); }
  }
  return out.sort((a, b) => a.f - b.f || Math.abs(a.n) - Math.abs(b.n)).slice(0, 3);
}
const acikNet = (i, ks) => { const has = new Set(S.harvests.map(h => h.id));
  const bos = !(i.links || []).some(L => L.harvestIds.some(x => has.has(x))) && !(i.added && has.has(i.added));
  return bos && i.lines.every(isUrun) && ks.length === i.lines.filter(l => Number(l.qty) > 0).length ? Number(i.payable) : payShare(sum(ks, k => i.lines[k].amount), i); };
/* Satırların, hasadı artık olmayan eski bağlantıları kaldırılır */
function satirBosalt(i, ks) {
  const has = new Set(S.harvests.map(h => h.id));
  i.links = (i.links || []).filter(L => !ks.includes(L.line)); i.left = (i.left || []).filter(k => !ks.includes(k) && isUrun(i.lines[k]));
  if (i.added && !has.has(i.added)) { i.added = null; delete i.addedLines; }
}
/* Faturayı elle girilmiş hasada bağlar: kilo, fiyat ve net faturadan gelir; tarih, kasa ve diğer bilgiler elle yazıldığı gibi kalır. */
function hasadaBagla(i, hs, ks) {
  if (Array.isArray(hs) && hs.length > 1) return hasatlaraBagla(i, hs, ks);
  const h = Array.isArray(hs) ? hs[0] : hs;
  const ls = ks.map(k => i.lines[k]), net = acikNet(i, ks), kg = sum(ls, l => l.qty), pr = [...new Set(ls.map(l => Number(l.price)))];
  satirBosalt(i, ks);
  ks.forEach(k => i.links.push({line: k, harvestIds: [h.id]}));
  if (Number(h.kg) !== kg) { h.kgOld = h.kg; h.kg = kg; }
  const p = pr.length === 1 ? pr[0] : null; if ((Number(h.price) || null) !== (p || null)) { h.priceOld = h.price; h.price = p; h.priceFrom = 'fatura'; }
  if (ls.length > 1) h.lines = ls;
  if (Math.abs(Number(h.net) - net) > .005) h.netOld = h.net;
  h.net = net; if ('netTotal' in h) h.netTotal = net; h.netFrom = 'fatura'; h.updated = stamp();
  if (h.season) i.season = h.season; /* Eski sezonun hasadıysa fatura da o sezona yazılır */
  if (!(i.ship || []).length && !closedS(h.season)) i.ship = attachShips(i, 'ana', [h.date]);
  if ((i.ship || []).length && !h.kasa) { h.kasa = sum(shipsOf(i), x => x.kasa); h.kasaFrom = 'ship'; }
}
/* Birkaç günün hasadı tek faturada: faturadaki kilo ve net, hasatlara elle yazılan kilolarına göre paylaştırılır */
function hasatlaraBagla(i, hs, ks) {
  const kg = sum(ks, k => i.lines[k].qty), net = acikNet(i, ks), W = sum(hs, h => h.kg), p = Number(i.lines[ks[0]].price) || null; let kl = kg, nl = net;
  satirBosalt(i, ks);
  ks.forEach(k => i.links.push({line: k, harvestIds: hs.map(h => h.id)}));
  hs.forEach((h, n) => { const son = n === hs.length - 1, a = Number(h.kg) / W, k = son ? r2(kl) : Math.round(kg * a * 10) / 10, t = son ? r2(nl) : r2(net * a); kl -= k; nl -= t;
    if (Number(h.kg) !== k) { h.kgOld = h.kg; h.kg = k; }
    if ((Number(h.price) || null) !== p) { h.priceOld = h.price; h.price = p; h.priceFrom = 'fatura'; }
    if (Math.abs(Number(h.net) - t) > .005) h.netOld = h.net;
    h.net = t; if ('netTotal' in h) h.netTotal = t; h.netFrom = 'fatura'; h.updated = stamp(); });
  if (hs[0].season) i.season = hs[0].season;
  if (!(i.ship || []).length) i.ship = attachShips(i, 'ana', hs.map(h => h.date));
}
/* Faturanın açıkta kalan satırlarını yeni bir hasat olarak ekler */
function tabloyaEkle(i) {
  const ks = acikSatir(i); if (!ks.length) return false;
  const tam = i.lines.every(isUrun) && ks.length === i.lines.filter(l => Number(l.qty) > 0).length, net = acikNet(i, ks);
  satirBosalt(i, ks);
  const id = harvestFromLines(i, ks, net);
  if (i.added) ks.forEach(k => i.links.push({line: k, harvestIds: [id]}));
  else { i.added = id; i.addedLines = ks; if (!tam) i.addedNetComputed = true; }
  return true;
}
const adayId = x => x.hs.map(h => h.id).join(','), adayYaz = x => x.hs.map(h => fd(h.date) + ' · ' + num(h.kg, 0) + ' kg').join(' + ');
function bagliyorum(key, hid) {
  const bul = () => { const i = S.invoices.find(x => invKey(x) === key); return {i, a: i && hasatAday(i).find(x => adayId(x) === hid)}; }, eskidi = () => { render(); toast('Kayıtlar değişmiş; tekrar bak.'); };
  const {i, a} = bul(); if (!a) return eskidi();
  const kg = sum(a.ks, k => i.lines[k].qty), eski = closedS(a.h.season) ? (S.seasons.find(s => s.id === a.h.season) || {}).name : '', cok = a.hs.length > 1;
  confirmDlg(cok ? 'Fatura bu hasatlara bağlansın mı?' : 'Fatura bu hasada bağlansın mı?', `${adayYaz(a)} ${cok ? 'hasatlarına' : 'hasadına'} ${esc(i.no)} faturası bağlanır; yeni satır açılmaz.<br>${Math.abs(sum(a.hs, h => h.kg) - kg) > .005 ? `${cok ? 'Toplam kilo' : 'Kilo'} faturadaki gibi <b>${num(kg, 0)} kg</b> olur. ` : ''}Net tutar <b>${TL(acikNet(i, a.ks))}</b> olur${cok ? ', hasatlara kilolarına göre paylaştırılır' : ''}. Tarih ve kasa değişmez.${eski ? `<br><b>Bu hasat kapanmış ${esc(eski)} sezonunda;</b> fatura da o sezona yazılır.` : ''}`, 'Bağla', () => {
    const before = stateCopy(), y = bul(); if (!y.a) return eskidi();
    hasadaBagla(y.i, y.a.hs, y.a.ks);
    if (saveRollback(before, 'Fatura hasada bağlandı')) toast('Fatura hasada bağlandı');
  });
}
/* Cevap bekleyen faturalar sayfanın başında sorulur; cevaplanana kadar toplama girmezler. Hasadını kullanıcının sildiği faturalar
   başta durmaz, fatura kartının altında gösterilir (silinen = true). */
function soruCard(silinen = false) {
  const l = S.invoices.filter(inSeason).map(i => ({i, ks: acikSatir(i)})).filter(x => silinen ? copteki(x.i) && !closedS(invSeason(x.i)) : x.ks.length && !copteki(x.i)); if (!l.length) return '';
  const b = 'min-height:44px;font-size:14px', kg = (i, ks) => ks.map(k => num(Number(i.lines[k].qty), 0) + ' kg ' + (i.lines[k].item || '')).join(', ');
  return `${silinen ? '<p style="margin:12px 0 0;font-weight:700">Hasadı silinmiş faturalar</p>' : `<section class="card" id="soru" style="border:2px solid var(--warn)"><h3>${l.length} fatura cevabını bekliyor</h3><p class="sub">Cevap verene kadar bu fatura hasat toplamına eklenmez.</p>`}<ul class="list">${l.map(({i, ks}) => { const t = copteki(i), a = hasatAday(i, ks);
    return `<li style="display:block"><b>${esc(kg(i, ks.length ? ks : i.lines.map((x, k) => k).filter(k => isUrun(i.lines[k]))))}</b><p class="sub" style="margin:2px 0 0;color:var(--mut)">${esc(i.no)} · ${fd(i.date)} · ${TL(ks.length ? acikNet(i, ks) : Number(i.payable))}</p>
    ${a.length ? `<p style="margin:8px 0 0;font-weight:700">${a[0].hs.length > 1 ? 'Bu, elle girdiğin hasatların toplamı mı?' : 'Bu, elle girdiğin hasat mı?'}</p>${a.map(x => `<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><span style="flex:1">${adayYaz(x)}${x.hs.length > 1 ? '' : (x.h.kasa ? ' · ' + num(x.h.kasa, 0) + ' kasa' : '') + (x.h.kime ? ' · ' + esc(x.h.kime) : '')}${closedS(x.h.season) ? ' · eski sezon' : ''}</span><button class="pri" style="flex:none;width:auto;padding:0 14px;${b}" data-bagla="${esc(invKey(i))}" data-hid="${esc(adayId(x))}">Evet, bağla</button></div>`).join('')}` : ''}
    ${t ? `<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><span style="flex:1">Silinen hasat: ${fd(t.item.date)} · ${num(t.item.kg, 0)} kg</span><button class="sec" style="flex:none;${b}" data-copten="${esc(t.item.id)}">Geri getir</button></div>`
      : `<button class="sec" style="width:100%;margin-top:10px;${b}" data-addinv="${esc(invKey(i))}">${a.length ? 'Hayır, ayrı hasat · Tabloya ekle' : 'Tabloya ekle'}</button>`}</li>`; }).join('')}</ul>${silinen ? '' : '</section>'}`;
}
/* Elle yazılan hasat, daha önce faturadan kendiliğinden eklenmiş olabilir mi */
function faturaliAyni(date, kg, kime) {
  if (kime && norm(kime) !== norm(HALCI())) return null;
  return S.harvests.filter(h => h.season === S.active && Math.abs(Number(h.kg) - kg) <= Number(h.kg) * .1).filter(h => { const i = S.invoices.find(x => x.added === h.id); if (!i || !h.date) return false;
    const n = days(h.date, date); return h.date === i.date && !h.dateFrom ? n >= 0 && n <= 10 : Math.abs(n) <= 1; }).sort((a, b) => Math.abs(a.kg - kg) - Math.abs(b.kg - kg))[0] || null;
}
/* ---------- Giden kasa: fatura gelene kadar geçici kayıt ---------- */
const SH = () => S.shipments || (S.shipments = []);
const shipsOf = inv => (inv.ship || []).map(id => SH().find(s => s.id === id)).filter(Boolean);
function attachShips(inv, to, hd) {
  const near = d => !hd || !hd.length || hd.some(x => Math.abs(days(d, x)) <= 1);
  const w = SH().filter(s => s.to === to && (to !== 'ayri' || (shipmentIsCurrent(s) && (s.toVkn || s.linkVkn || s.toName || s.linkName))) && !s.no && !closedS(s.season) && s.date && !(s.skip || []).includes(inv.no) && (!recVkn(s) || !recVkn(inv) || recVkn(s) === recVkn(inv)) && days(inv.date, s.date) >= 1 && days(inv.date, s.date) <= 7 && near(s.date)).sort((a, b) => a.date.localeCompare(b.date));
  const pick = shipPick(inv, w, hd);
  pick.forEach(s => { s.no = inv.no; s.linkVkn = inv.vkn || null; s.linkName = inv.seller || null; s.matched = stamp(); }); return pick.map(s => s.id);
}
/* Kasa ancak emin olunca kendiliğinden bağlanır: faturadaki "Toplam Kap" tek bir kasa grubuna denk geliyorsa,
   bekleyen tek kasa varsa ya da her kasa faturadaki ayrı bir hasat gününe denk geliyorsa. Emin değilse bağlanmaz;
   kasa "Fatura bekleniyor"da kalır ve "Faturaya bağla" ile elle seçilir. */
/* Kendiliğinden bağlamadan önce kilo makul mü: kayıtlardaki kasa ortalamasına göre faturadaki kilo, kasaların taşıyabileceğinin
   yarısından az ya da iki katından fazlaysa bu kasa o faturanın değildir; bağlanmaz, "Faturaya bağla" ile elle seçilir.
   Ortalama yoksa (yeni kullanıcı) bu kontrol yapılmaz. Elle bağlamada bu kontrol yoktur. */
function kgTutar(inv, kasa) {
  const avg = kgKasaOf(S.harvests), kg = sum((inv.lines || []).filter(isUrun), l => l.qty);
  if (!(avg > 0) || !(kg > 0) || !(kasa > 0)) return true;
  const r = kg / (kasa * avg); return r >= .5 && r <= 2;
}
function shipPick(inv, w, hd) {
  if (!w.length) return [];
  const kap = KASA(inv);
  if (kap > 0) {
    const hits = [];
    const go = (st, acc, t) => { if (hits.length > 1 || t > kap) return; if (acc.length && Math.abs(t - kap) < 1e-6) { hits.push(acc.slice()); return; } if (acc.length >= 4) return;
      for (let i = st; i < w.length; i++) { acc.push(w[i]); go(i + 1, acc, t + Number(w[i].kasa)); acc.pop(); } };
    go(0, [], 0);
    if (hits.length === 1) return hits[0];
    return []; // Kap sayısı biliniyorsa tutmayan kasa grubu otomatik bağlanmaz.
  }
  const tutar = k => w[0].to !== 'ana' || kgTutar(inv, k); // diğer alıcının kasası farklı olabilir: kilo kontrolü sadece ana halcide
  if (w.length === 1) return tutar(Number(w[0].kasa)) ? w : [];
  if (hd && hd.length && w.length <= new Set(hd).size) return tutar(sum(w, s => s.kasa)) ? w : [];
  return [];
}
const shipInvs = s => (s.to === 'ana' ? S.invoices.filter(i => i.lines.some(isUrun)) : (shipmentIsCurrent(s) ? activeAyri() : [])).filter(i => {
  if (!i.date || !i.no || (s.skip || []).includes(i.no) || days(i.date, s.date) < 0 || days(i.date, s.date) > 10) return false;
  if (recVkn(s) && recVkn(i)) return recVkn(s) === recVkn(i); // Kasanın gittiği halcinin VKN'si faturadakiyle aynı olmalı
  if (s.to === 'ayri' && recName(s) && recName(i)) return recName(s) === recName(i);
  return true;
}).sort((a, b) => (a.date + a.no).localeCompare(b.date + b.no));
function linkShip(id, key) {
  const s = SH().find(x => x.id === id); if (!s || s.no) return;
  const candidates = shipInvs(s).filter(x => invKey(x) === key || (!String(key).includes('|') && String(x.no) === String(key)));
  if (candidates.length !== 1) return toast(candidates.length ? 'Aynı numaralı birden fazla fatura var; kasa bağlanmadı' : 'Bu fatura seçilen alıcıya veya kasaya uygun değil');
  const inv = candidates[0];
  const already = SH().filter(x => x.id !== id && x.to === s.to && String(x.no) === String(inv.no) &&
    (recVkn(x) && recVkn(inv) ? recVkn(x) === recVkn(inv) : s.to !== 'ayri' || (recName(x) && recName(inv) ? recName(x) === recName(inv) : true))).reduce((t, x) => t + Number(x.kasa), 0), kap = KASA(inv);
  if (kap > 0 && already + Number(s.kasa) > kap) return toast('Kasa sayısı faturadaki kap sayısını aşıyor; kasa bağlanmadı');
  bindShip(s, inv);
  const saved = save('Giden kasa faturaya bağlandı'); render(); if (saved) toast(num(s.kasa, 0) + ' kasa ' + inv.no + ' faturasına bağlandı');
}
/* Kasayı faturaya bağlar (kaydetmez). Faturadan kendiliğinden eklenen hasat, tek kasası bağlanınca kasanın götürüldüğü günü alır;
   fatura önce gelip kasa sonra girildiğinde de hasat günü, kasa önce girilmiş gibi olur. "Bu fatura değil" bunu geri alır. */
function bindShip(s, inv) {
  s.no = inv.no; s.linkVkn = inv.vkn || null; s.linkName = inv.seller || null; s.matched = stamp();
  if (s.to !== 'ana') return;
  inv.ship = [...new Set([...(inv.ship || []), s.id])];
  const ids = [...new Set([...(inv.links || []).flatMap(L => L.harvestIds), ...(inv.added ? [inv.added] : [])])];
  if (ids.length !== 1) return;
  const h = S.harvests.find(x => x.id === ids[0]); if (!h) return;
  if (!h.kasa || h.kasaFrom === 'ship') { h.kasa = shipsOf(inv).reduce((t, x) => t + Number(x.kasa), 0); h.kasaFrom = 'ship'; h.updated = stamp(); }
  if (h.id === inv.added && !h.dateFrom && h.date === inv.date && shipsOf(inv).length === 1 && s.date && s.date !== h.date) { h.date = s.date; h.dateFrom = 'ship'; h.updated = stamp(); }
}
/* Kasa, faturası çoktan gelmişken girildiyse: 1-7 gün sonraki, henüz hiç kasa bağlanmamış tek bir uygun fatura varsa ona bağlanır.
   Birden çok aday varsa bağlanmaz; "Faturaya bağla" ile seçilir. */
function autoShip(s) {
  if (s.to !== 'ana' || s.no) return null;
  const c = shipInvs(s).filter(i => {
    if (days(i.date, s.date) < 1 || days(i.date, s.date) > 7 || closedS(invSeason(i))) return false;
    if ((i.ship || []).length || SH().some(x => x !== s && x.to === 'ana' && String(x.no) === String(i.no))) return false;
    const k = KASA(i); if (k > 0 && k !== Number(s.kasa)) return false;
    if (!k && !kgTutar(i, Number(s.kasa))) return false;
    const hd = (i.links || []).flatMap(L => L.harvestIds).map(x => (S.harvests.find(h => h.id === x) || {}).date).filter(Boolean);
    return !hd.length || hd.some(d => Math.abs(days(s.date, d)) <= 1);
  });
  if (c.length !== 1) return null;
  bindShip(s, c[0]); return c[0];
}
function shipLinkDlg(id) {
  const s = SH().find(x => x.id === id); if (!s) return;
  const l = shipInvs(s);
  dialog(`<h3>Hangi faturanın kasası?</h3><p class="note" style="font-size:15px">${fd(s.date)} · ${num(s.kasa, 0)} kasa. Uygulama emin olamadığı için kendisi bağlamadı.</p>
  ${l.length ? `<ul class="list">${l.map(i => `<li><div class="lm"><b>${fd(i.date)} · ${esc(i.no)}</b><span>${esc(num(sum(i.lines.filter(x => s.to !== 'ana' || isUrun(x)), x => x.qty), 0))} kg${KASA(i) ? ' · ' + num(KASA(i), 0) + ' kap' : ''}${(() => { const b = SH().filter(x => x.to === s.to && String(x.no) === String(i.no)).reduce((t, x) => t + Number(x.kasa), 0); return b ? ' · ' + num(b, 0) + ' kasa bağlı' : ''; })()} · ${TL(Number(i.payable), 0)}</span></div><button class="sec" style="min-height:44px;font-size:14px" data-pickinv="${esc(invKey(i))}">Bu fatura</button></li>`).join('')}</ul>` : '<p class="empty">Bu kasadan sonraki 10 günde uygun fatura yok.</p>'}
  <div class="btns"><button class="sec" style="flex:1" data-close>Kapat</button></div>`, d => d.querySelectorAll('[data-pickinv]').forEach(b => b.onclick = () => { d.remove(); linkShip(id, b.dataset.pickinv); }));
}
function matchAyriShips() {
  const key = i => String(i.vkn || norm(i.seller) || '') + ':' + String(i.no || '');
  const used = new Set();
  SH().filter(s => s.no).forEach(s => {
    const who = String(s.linkVkn || s.toVkn || norm(s.linkName || s.toName) || ''), k = who + ':' + String(s.no);
    if (who) used.add(k); else ayri.filter(i => String(i.no) === String(s.no)).forEach(i => used.add(key(i)));
  });
  let n = 0;
  [...activeAyri()].sort((a, b) => (a.date + a.no).localeCompare(b.date + b.no)).forEach(i => { if (used.has(key(i)) || !i.date) return;
    /* Kasa birden çok faturaya uyabiliyorsa ve faturada kap sayısı yoksa tahmin edilmez; "Faturaya bağla" ile elle seçilir */
    const uyuyor = (s, f) => f.date && !(s.skip || []).includes(f.no) && (!recVkn(s) || !recVkn(f) || recVkn(s) === recVkn(f)) && days(f.date, s.date) >= 1 && days(f.date, s.date) <= 7;
    if (!KASA(i) && SH().some(s => s.to === 'ayri' && !s.no && s.date && !closedS(s.season) && shipmentIsCurrent(s) && uyuyor(s, i) && activeAyri().filter(f => !used.has(key(f)) && uyuyor(s, f)).length > 1)) return;
    const ids = attachShips(i, 'ayri'); if (ids.length) { used.add(key(i)); n += ids.length; } });
  if (n) { save('Giden kasa ' + AYRI() + ' faturasıyla eşleşti'); soft(); }
}
function harvestFromLines(inv, idx, net, id) {
  const ls = idx.map(i => inv.lines[i]), prices = [...new Set(ls.map(l => Number(l.price)))], created = stamp();
  /* Faturanın kasası başka bir hasadına zaten yazıldıysa ikinci kez sayılmaz */
  const kasali = S.harvests.some(h => Number(h.kasa) > 0 && (h.id === inv.added || (inv.links || []).some(L => L.harvestIds.includes(h.id))));
  const sh = shipsOf(inv), kasa = kasali ? null : sh.reduce((t, s) => t + Number(s.kasa), 0) || null;
  const h = {id: id || uid(), season: inv.season || openSeason(), date: sh.length === 1 ? sh[0].date : inv.date, kasa, kasaFrom: kasa ? 'ship' : undefined, dateFrom: sh.length === 1 ? 'ship' : undefined, kg: ls.reduce((t, l) => t + Number(l.qty), 0), price: prices.length === 1 ? prices[0] : null, net,
    donum: DON() || null, area: AREA() || null, kime: ST().halci ? HALCI() : null, lines: ls, invoiceNo: inv.no, created, updated: created};
  S.harvests.push(h); return h.id;
}
/* importInvoice neden eklemediğini burada bırakır: 'bozuk' ve 'sezon' kullanıcıya gösterilir; fatura işlenmiş sayılmaz, sonraki kontrolde yeniden denenir. */
let invWhy = '';
const iadeler = new Set();
const invRejected = () => invWhy === 'bozuk' || invWhy === 'sezon';
function importInvoice(raw) {
  invWhy = 'bozuk';
  if (!raw || !raw.no || !Array.isArray(raw.lines)) return false;
  const decimal = v => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    if (typeof v !== 'string' || !v.trim() || !/^-?\d+(?:[.,]\d+)?$/.test(v.trim())) return NaN;
    return Number(v.trim().replace(',', '.'));
  };
  /* İade faturası satış değildir: tabloya ve hesaplara girmez, fatura kartında haber verilir */
  if (/IADE/i.test(String(raw.type || ''))) { invWhy = 'iade'; iadeler.add(String(raw.no)); return false; }
  const payable = decimal(raw.payable);
  const gross = decimal(raw.gross);
  if (!Number.isFinite(payable) || payable < 0 || !Number.isFinite(gross) || gross <= 0 || !raw.lines.length || !raw.lines.every(l => {
    if (!l || typeof l !== 'object') return false;
    const qty = decimal(l.qty), price = decimal(l.price), amount = decimal(l.amount);
    return Number.isFinite(qty) && qty >= 0 && Number.isFinite(price) && price >= 0 && Number.isFinite(amount) && amount >= 0; /* 0 kg ya da 0 TL satır (iade, bedelsiz) faturayı durdurmaz */
  })) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date || '')) return false; /* tarihsiz bozuk fatura eklenmez, diğerlerini de durdurmaz */
  invWhy = 'cift';
  const duplicate = S.invoices.find(i => sameInv(i, raw)); if (duplicate) { warnLegacyDuplicate(duplicate, raw); return false; }
  invWhy = 'vkn';
  if (raw.vkn && VKN('halciVkn') && raw.vkn !== VKN('halciVkn')) return false;
  invWhy = 'sezon';
  if (!(S.seasons || []).some(s => s && !s.closed)) return false;
  invWhy = '';
  const inv = JSON.parse(JSON.stringify(raw));
  inv.payable = payable; inv.gross = gross;
  inv.lines.forEach(l => { l.qty = decimal(l.qty); l.price = decimal(l.price); l.amount = decimal(l.amount); });
  const {links, left, review} = linkInvoice(inv);
  inv.links = links; inv.left = left; inv.added = null; inv.importedAt = stamp(); inv.season = openSeason();
  const lineIds = [...new Set(links.map(L => L.line))], lineGross = sum(lineIds, k => Number(inv.lines[k].amount));
  const whole = inv.lines.every(isUrun) && lineIds.length === inv.lines.length;
  const linkedNet = whole ? payable : payShare(lineGross, inv), grossLeft = lineGross;
  let netLeft = linkedNet;
  const lineNet = new Map(lineIds.map((k, n) => {
    const v = n === lineIds.length - 1 ? r2(netLeft) : r2(grossLeft > 0 ? linkedNet * Number(inv.lines[k].amount) / grossLeft : 0);
    netLeft -= v; return [k, v];
  }));
  links.forEach(L => {
    const l = inv.lines[L.line], hs = L.harvestIds.map(id => S.harvests.find(x => x.id === id)).filter(Boolean);
    if (!hs.length) return;
    if (hs.some(h => h.netFrom === 'manual' || h.netManual === true)) return;
    if (L.fiyat) hs.forEach(h => { h.priceOld = h.price; h.price = Number(l.price); h.priceFrom = 'fatura'; });
    const total = lineNet.get(L.line) || 0, weight = h => Number(h.kg) * (Number(l.price) || Number(h.price) || 1), W = sum(hs, weight);
    let left = total;
    hs.forEach((h, k) => { const net = k === hs.length - 1 ? r2(left) : r2(total * weight(h) / W); left -= net;
      if (Math.abs(Number(h.net) - net) > .005) h.netOld = h.net;
      h.net = net; if ('netTotal' in h) h.netTotal = net; h.netFrom = 'fatura'; h.updated = stamp(); });
  });
  if (inv.lines.some(isUrun)) { const ln = links.flatMap(L => L.harvestIds); inv.ship = attachShips(inv, 'ana', ln.map(x => (S.harvests.find(h => h.id === x) || {}).date).filter(Boolean));
    if (inv.ship.length && ln.length === 1) { const h = S.harvests.find(x => x.id === ln[0]); if (h && !h.kasa) { h.kasa = shipsOf(inv).reduce((t, s) => t + Number(s.kasa), 0); h.kasaFrom = 'ship'; } } }
  if (left.length && !links.length && !review && !hasatAday(inv).length) {
    const all = inv.lines.every(isUrun), net = all ? payable : payShare(left.reduce((t, k) => t + Number(inv.lines[k].amount), 0), inv);
    inv.added = harvestFromLines(inv, left, net); inv.addedLines = left.slice(); inv.left = []; if (!all) inv.addedNetComputed = true;
  }
  S.invoices.push(inv); return true;
}
function restoreMissing() {
  const has = new Set(S.harvests.map(h => h.id)), del = new Set([...(S.trash || []).filter(x => x && x.t === 'h' && x.item).map(x => x.item.id), ...S.invoices.flatMap(i => i.deleted || [])]); let n = 0;
  const share = (inv, idx) => inv.lines.every(isUrun) && idx.length === inv.lines.length ? Number(inv.payable) : payShare(idx.reduce((t, k) => t + Number(inv.lines[k].amount), 0), inv);
  let kapali = 0, sor = 0;
  S.invoices.forEach(inv => {
    /* Kapalı sezonun faturasına dokunulmaz: eksik hasat kendiliğinden eklenmez, eski sezonun toplamı değişmez */
    const sz = inv.season || invSeason(inv);
    if (sz && closedS(sz)) {
      if ((inv.links || []).some(L => L.harvestIds.every(x => !has.has(x) && !del.has(x))) || (inv.added && !has.has(inv.added) && !del.has(inv.added))) kapali++;
      return;
    }
    (inv.links || []).forEach(L => {
      if (L.harvestIds.every(x => has.has(x))) return;
      if (L.harvestIds.every(x => !has.has(x)) && !L.harvestIds.some(x => del.has(x)) && isUrun(inv.lines[L.line])) { /* Eski kimlik yeniden kullanılır: iki sekme aynı hasadı ayrı ayrı eklerse çift sayılmaz */ const eskiId = L.harvestIds[0];
        /* Aynı hasada bağlı bütün satırlar birlikte geri gelir; yoksa kilo ve para eksik kalırdı */
        const grup = inv.links.filter(K => K.harvestIds[0] === eskiId && K.harvestIds.every(x => !has.has(x)) && inv.lines[K.line] && isUrun(inv.lines[K.line])), satir = new Set(grup.map(K => K.line));
        if (inv.added === eskiId) {
          if (Array.isArray(inv.addedLines)) inv.addedLines.forEach(k => { if (inv.lines[k] && isUrun(inv.lines[k])) satir.add(k); });
          else { const bagli = new Set(inv.links.map(K => K.line)); inv.added = null; inv.left = inv.lines.map((l, i) => i).filter(i => isUrun(inv.lines[i]) && !bagli.has(i)); sor++; }
        }
        const idx = [...satir].sort((a, b) => a - b), id = harvestFromLines(inv, idx, share(inv, idx), eskiId); grup.forEach(K => { K.harvestIds = [id]; }); has.add(id); n++; }
    });
    if (inv.added && !has.has(inv.added) && !del.has(inv.added)) {
      /* Sadece faturadan eklenmiş olan satırlar yeniden eklenir; elle girilmiş hasada bağlı satırlar ikinci kez sayılmaz.
         Eski kayıtta hangi satırların eklendiği bilinmiyorsa ve faturanın bağlı satırları varsa kendiliğinden eklenmez:
         eksik satırlar "Tabloya ekle" ile sorulur. */
      const linked = new Set((inv.links || []).map(L => L.line)), free = inv.lines.map((l, i) => i).filter(i => isUrun(inv.lines[i]) && !linked.has(i));
      const idx = Array.isArray(inv.addedLines) ? inv.addedLines.filter(k => inv.lines[k] && isUrun(inv.lines[k]) && !linked.has(k)) : linked.size ? null : free;
      if (idx === null) { inv.added = null; inv.left = free; sor++; }
      else if (idx.length) { inv.added = harvestFromLines(inv, idx, share(inv, idx), inv.added); inv.addedLines = idx; has.add(inv.added); n++; }
    }
  });
  let f = 0; S.invoices.forEach(inv => { if ((inv.ship || []).length) { const k = inv.ship.filter(id => { const x = SH().find(s => s.id === id); return x && x.no === inv.no; }); if (k.length !== inv.ship.length) { inv.ship = k; f++; } } });
  if (n) { const saved = save(n + ' faturalı hasat yeniden eklendi'); soft(); if (saved) toast(n + ' hasat satırı faturadan yeniden eklendi'); }
  else if (f || sor) { save('Kayıtlar faturaya göre güncellendi'); soft(); }
  if (sor) toast(sor + ' faturanın eksik satırı var; Hasat sayfasında "Tabloya ekle" ile ekleyebilirsin');
  if (kapali) status(kapali + ' eski (kapalı) sezon faturasının hasadı eksik; eski sezona dokunulmadı');
  return n;
}
function invRows(inv) {
  const has = new Set(S.harvests.map(h => h.id)), ids = [...(inv.links || []).flatMap(L => L.harvestIds), ...(inv.added ? [inv.added] : [])];
  const ur = inv.lines.filter(l => isUrun(l) && Number(l.qty) > 0);
  return {kg: ur.reduce((t, l) => t + Number(l.qty), 0), ok: ids.length > 0 && ids.every(x => has.has(x)) && !(inv.left || []).some(k => isUrun(inv.lines[k])), any: ur.length > 0};
}
function importInbox() {
  if (!ready) return;
  const fresh = inbox.filter(x => x && x.no && !S.invoices.some(i => sameInv(i, x))).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  let n = 0, rej = 0; fresh.forEach(x => { try { if (importInvoice(x)) n++; else if (invRejected()) rej++; } catch (e) { rej++; } });
  gm.rej = rej;
  if (n) { const saved = save(n + ' yeni fatura alındı'); soft(); if (saved) toast(n + ' yeni fatura alındı'); }
}
const isUrun = l => { const u = norm(URUN()); return !u || norm(l && l.item).includes(u); };
/* Eski sürümlerde faturaya sezon yazılmıyordu: bağlı olduğu hasatın sezonu kullanılır */
const invSeason = i => { if (i.season) return i.season;
  const bu = h => h && (h.id === i.added || (i.links || []).some(L => L.harvestIds.includes(h.id))), h = S.harvests.find(bu) || ((S.trash || []).find(x => x && x.t === 'h' && bu(x.item)) || {}).item;
  if (h && h.season) return h.season;
  /* Hasadı da yoksa tarihi hangi sezona düşüyorsa o; yoksa her yeni sezonun borcuna yeniden eklenirdi */
  const d = String(i.date || ''), z = d && S.seasons.filter(s => s.start && s.start <= d && (!s.closed || (typeof s.closed === 'string' && d <= s.closed))); return z && z.length === 1 ? z[0].id : null; };
const inSeason = i => { const s = invSeason(i); return !s || s === S.active; };
const invOf = id => S.invoices.find(i => i.added === id || (i.links || []).some(l => l.harvestIds.includes(id)));


/* ---------- Gmail: uygulama e-faturaları kendisi çeker (yalnızca Claude içinde) ---------- */
const GM = 'Gmail', GKEY = 'seraTakip.gmail';
/* Arama, Ayarlar'daki gönderen adresi, konu kelimesi ve gün sayısıyla kurulur */
const GGUN = () => Math.min(365, Math.max(1, Math.round(Number(ST().gmailGun) || 14)));
const GQ = () => ['has:attachment filename:xml', 'newer_than:' + GGUN() + 'd', (f => f.length > 1 ? '{' + f.join(' ') + '}' : f[0] || '')(String(ST().gmailFrom || '').split(/[\s,;]+/).filter(Boolean).map(a => 'from:' + a)), ST().gmailKonu ? 'subject:(' + String(ST().gmailKonu).replace(/[()]/g, ' ').trim() + ')' : ''].filter(Boolean).join(' ');
let gm = {state: '', busy: false, at: null}, tReady = false;
const gmLoad = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || {} } catch (e) { return {} } };
const gmSave = o => { try { localStorage.setItem(GKEY, JSON.stringify(o)) } catch (e) {} };
const UBL = {cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2', cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2'};
function ublParse(xml) {
  const d = new DOMParser().parseFromString(xml, 'application/xml'), r = d.documentElement;
  if (!r || r.localName !== 'Invoice') return null;
  const kids = (el, path) => path.split('/').reduce((a, seg) => { const [ns, n] = seg.split(':'); return a.flatMap(e => [...e.children].filter(c => c.namespaceURI === UBL[ns] && c.localName === n)); }, [el]);
  const one = (el, path) => kids(el, path)[0] || null, tx = (el, path) => { const e = one(el, path); return e ? e.textContent : null; };
  const sup = one(r, 'cac:AccountingSupplierParty/cac:Party');
  const vkn = sup ? kids(sup, 'cac:PartyIdentification/cbc:ID').find(i => i.getAttribute('schemeID') === 'VKN') : null;
  const lines = kids(r, 'cac:InvoiceLine').map(l => { const q = one(l, 'cbc:InvoicedQuantity'), k = kids(l, 'cac:Item/cac:AdditionalItemIdentification/cbc:ID').find(i => i.getAttribute('schemeID') === 'KUNYENO');
    return {item: tx(l, 'cac:Item/cbc:Name'), qty: q && q.textContent, unit: q && q.getAttribute('unitCode'), price: tx(l, 'cac:Price/cbc:PriceAmount'), amount: tx(l, 'cbc:LineExtensionAmount'), kunye: k ? k.textContent : null}; });
  const deductions = kids(r, 'cac:AllowanceCharge').map(a => ({reason: tx(a, 'cbc:AllowanceChargeReason'), rate: tx(a, 'cbc:MultiplierFactorNumeric'), amount: tx(a, 'cbc:Amount')}));
  return {no: tx(r, 'cbc:ID'), uuid: tx(r, 'cbc:UUID'), date: tx(r, 'cbc:IssueDate'), time: tx(r, 'cbc:IssueTime'), type: tx(r, 'cbc:InvoiceTypeCode'), seller: sup ? tx(sup, 'cac:PartyName/cbc:Name') : null, vkn: vkn ? vkn.textContent : null,
    notes: kids(r, 'cbc:Note').map(n => n.textContent), lines, deductions, gross: tx(r, 'cac:LegalMonetaryTotal/cbc:LineExtensionAmount'), charges: tx(r, 'cac:LegalMonetaryTotal/cbc:ChargeTotalAmount'), payable: tx(r, 'cac:LegalMonetaryTotal/cbc:PayableAmount')};
}
function rawOf(res) {
  const pl = res && res.payload; if (pl && typeof pl.raw === 'string') return pl.raw;
  const sc = res && res.structuredContent; if (sc && typeof sc.raw === 'string') return sc.raw;
  for (const c of (res && res.content) || []) if (c.text) try { const j = JSON.parse(c.text); if (typeof j.raw === 'string') return j.raw; } catch (e) {}
  return null;
}
function bin2utf8(bs) { const u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i) & 255; return new TextDecoder('utf-8').decode(u); }
function mimeXmls(raw) {
  const c = raw.replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, ''), s = atob(c + '='.repeat((4 - c.length % 4) % 4));
  const out = [], bounds = [...s.matchAll(/boundary\s*=\s*"?([^";\r\n]+)"?/gi)].map(m => m[1]);
  for (const bd of bounds) for (const part of s.split('--' + bd)) {
    const m = part.match(/\r?\n\r?\n/); if (!m) continue;
    const head = part.slice(0, m.index), body = part.slice(m.index + m[0].length);
    if (!/(file)?name\*?\s*=\s*"?[^"\r\n]*\.xml|content-type:\s*(application|text)\/xml/i.test(head)) continue;
    const cte = (head.match(/content-transfer-encoding:\s*([\w-]+)/i) || [])[1] || '';
    let t = /base64/i.test(cte) ? bin2utf8(atob(body.replace(/[^A-Za-z0-9+/=]/g, ''))) : /quoted/i.test(cte) ? bin2utf8(body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (x, h) => String.fromCharCode(parseInt(h, 16)))) : bin2utf8(body);
    if (/<([\w-]+:)?Invoice[\s>]/.test(t)) out.push(t.slice(Math.max(0, t.indexOf('<'))));
  }
  return out;
}
/* Eski numara anahtarlı belgeler yerinde kalır. Okurken belge adı yerine içerik karşılaştırılır. */
function invoiceDocId(inv) {
  const vkn = String(inv.vkn ?? '').trim(), uuid = String(inv.uuid ?? '').trim().toLowerCase();
  const seller = vkn || (!uuid ? 'ad:' + norm(inv.seller) + ':' + String(inv.date || '') : '');
  const no = String(inv.no ?? '').trim();
  if (!no) throw new Error('Fatura numarası eksik');
  const id = 'inv2:' + encodeURIComponent(seller) + (uuid ? ':u:' : ':n:') + encodeURIComponent(uuid || no);
  if (id.length > 1500) throw new Error('Fatura kimliği çok uzun');
  return id;
}
function sameInv(a, b) {
  if (!a || !b || !a.no || !b.no) return false;
  const va = String(a.vkn ?? '').trim(), vb = String(b.vkn ?? '').trim();
  if (va && vb && va !== vb) return false;
  const sa = norm(a.seller), sb = norm(b.seller);
  if ((!va || !vb) && sa && sb && sa !== sb) return false;
  const ua = String(a.uuid ?? '').trim().toLowerCase(), ub = String(b.uuid ?? '').trim().toLowerCase();
  if (ua && ub) return ua === ub;
  /* Vergi numarası olmayan eski kayıtta numara aynı olsa bile tarih farklıysa başka faturadır */
  if ((!va || !vb) && a.date && b.date && String(a.date) !== String(b.date)) return false;
  return String(a.no).trim() === String(b.no).trim();
}
const warnedLegacyInv = new Set();
function warnLegacyDuplicate(old, incoming) {
  if (!old || old.vkn || old.uuid || old.seller || !incoming || !(incoming.vkn || incoming.uuid || incoming.seller)) return;
  const k = String(old.no) + '|' + String(old.date || '') + '|' + String(incoming.vkn || incoming.seller);
  if (warnedLegacyInv.has(k)) return;
  warnedLegacyInv.add(k); toast('Satıcı bilgisi olmayan eski fatura bulundu. Aynı numara ve tarihte ikinci hasat eklenmedi; faturayı kontrol edin.');
}
/* Fatura yalnızca kendi listesinde aranır: halci faturası diğer alıcının aynı numaralı faturasını "zaten var" saymaz, tersi de */
function known(x, col) {
  const list = col === 'ayri' ? ayri : col ? [...S.invoices, ...inbox] : [...S.invoices, ...inbox, ...ayri];
  const old = list.find(i => sameInv(i, x));
  if (old) warnLegacyDuplicate(old, x);
  return !!old;
}
function gmMsg(e) {
  const c = e && e.code;
  if (c === 'needs_reauth') return 'Gmail bağlantısı yenilenmeli: claude.ai → Ayarlar → Bağlayıcılar';
  if (c === 'server_not_connected' || c === 'selection_required') return 'Gmail bağlı değil: claude.ai → Ayarlar → Bağlayıcılar';
  if (c === 'approval_required' || c === 'not_in_manifest' || c === 'consent_required') return 'Gmail izni verilmedi; "Gmail\'den kontrol et"e dokunup izin ver';
  if (c === 'blocked_by_policy') return 'Gmail bu hesapta kapalı';
  return 'Gmail\'e şu an ulaşılamadı (' + (c || 'hata') + '); sonra yeniden denenecek';
}
/* ---------- Gmail köprüsü: Claude olmadan, kişinin kendi Google hesabında çalışan küçük kod ---------- */
const KOPRU = () => String(ST().kopru || '').trim();
/* Kayıtlı anahtar hiç değiştirilmez. Anahtar yoksa (ilk kurulum) yenisi oluşturulur; ancak telefona kaydedildiği
   ve geri okunup doğrulandığı zaman döner. Kaydedilemezse boş döner ve kod kopyalanmaz. */
function kopruAnahtar() {
  if (ST().kopruAnahtar) return ST().kopruAnahtar;
  const a = new Uint8Array(18); crypto.getRandomValues(a); const k = [...a].map(x => x.toString(16).padStart(2, '0')).join('');
  ST().kopruAnahtar = k;
  const drop = () => { if (ST().kopruAnahtar === k) delete ST().kopruAnahtar; return ''; };
  if (!save('Köprü anahtarı oluşturuldu')) return drop();
  try { if ((JSON.parse(localStorage.getItem(KEY)).settings || {}).kopruAnahtar !== k) return drop(); } catch (e) { return drop(); }
  return k;
}
const kopruKod = () => `// Sera Hasat Takip · Gmail köprüsü ve Drive yedeği
// Bu kod SENİN Google hesabında çalışır. Anahtarı bilmeyen kullanamaz.
// Gmail: sadece XML ekli e-postaların eklerini okur; hiçbir e-postayı silmez, göndermez, değiştirmez.
// Drive: sadece "Sera Hasat Takip Yedekleri" klasörüne yeni yedek dosyası ekler; hiçbir dosyayı silmez, değiştirmez.
const ANAHTAR = '${kopruAnahtar()}';
const KLASOR = 'Sera Hasat Takip Yedekleri';

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.anahtar !== ANAHTAR) return cevap({hata: 'anahtar'});
  const q = p.q || 'has:attachment filename:xml newer_than:14d';
  const atla = (p.atla || '').split(',').filter(String), out = [];
  // 50'şer konu okunur, en çok 500 konu: çok e-posta olsa da eski faturalar atlanmaz.
  for (let bas = 0; bas < 500; bas += 50) {
    const konular = GmailApp.search(q, bas, 50);
    konular.forEach(function (t) {
      t.getMessages().forEach(function (m) {
        m.getAttachments().forEach(function (a) {
          const ad = a.getName() || '';
          if (!/\\.xml$/i.test(ad) || atla.indexOf(ad.replace(/\\.xml$/i, '')) >= 0) return;
          out.push({id: m.getId(), ad: ad, xml: a.getDataAsString('UTF-8')});
        });
      });
    });
    if (konular.length < 50) break;
  }
  return cevap({faturalar: out, surum: 2});
}

function doPost(e) {
  let p; try { p = JSON.parse(e.postData.contents); } catch (x) { return cevap({hata: 'istek'}); }
  if (p.anahtar !== ANAHTAR) return cevap({hata: 'anahtar'});
  if (p.islem !== 'yedek' || !p.json) return cevap({hata: 'istek'});
  const ad = function (s) { return String(s || 'yedek').replace(/[^\\w.-]/g, '_').slice(0, 120); };
  const it = DriveApp.getFoldersByName(KLASOR), k = it.hasNext() ? it.next() : DriveApp.createFolder(KLASOR);
  k.createFile(ad(p.ad), p.json, 'application/json');
  let excel = null;
  if (p.xlsx) { try { k.createFile(Utilities.newBlob(Utilities.base64Decode(p.xlsx), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ad(p.xlsxAd))); excel = true; } catch (x) { excel = false; } }
  return cevap({tamam: true, excel: excel, klasor: k.getUrl(), surum: 2});
}

function cevap(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
async function kopruKopyala() {
  if (!kopruAnahtar()) { toast('Köprü anahtarı telefona kaydedilemedi; kod kopyalanmadı. Boş alanı kontrol edip yeniden dene.'); return; }
  const kod = kopruKod();
  try { await navigator.clipboard.writeText(kod); toast('Köprü kodu kopyalandı'); return; } catch (e) {}
  const d = document.createElement('div'); d.className = 'dlg';
  d.innerHTML = `<div class="card"><h3>Köprü kodu</h3><p class="sub">Kopyalanamadı. Kodun tamamını seçip kopyala.</p><textarea readonly style="width:100%;height:240px;font:12px monospace">${esc(kod)}</textarea><div class="btns"><button class="pri" data-close>Tamam</button></div></div>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.remove(); });
  document.body.appendChild(d); const t = d.querySelector('textarea'); t.focus(); t.select();
}
document.addEventListener('click', e => { if (e.target.closest('[data-kopru-kod]')) { e.preventDefault(); kopruKopyala(); } });
async function kopruCheck(manual) {
  if (gm.busy) return;
  const u = KOPRU(), hv = VKN('halciVkn'), av = VKN('ayriVkn');
  if (!u) { gm.state = 'Gmail köprüsü kurulmamış: Menü → Ayarlar → E-fatura'; if (manual) soft(); return; }
  if (!hv && !av) { gm.state = 'E-postadan fatura almak için Menü → Ayarlar\'a halcinin vergi numarasını yaz'; if (manual) soft(); return; }
  const mem = gmLoad();
  if (!manual && mem.last && Date.now() - mem.last < 30 * 60e3) { gm.at = mem.last; return; }
  if (!manual && navigator.onLine === false) return;
  gm.busy = true; gm.state = 'Gmail kontrol ediliyor…'; soft();
  let added = 0, tAdded = 0, rej = 0;
  try {
    const atla = ''; /* dosya adına göre atlama yok: başka firmanın aynı numaralı faturası atlanmasın; tekrarlar aşağıda ayıklanır */
    const r = await fetch(u + (u.includes('?') ? '&' : '?') + new URLSearchParams({anahtar: ST().kopruAnahtar || '', q: GQ(), atla}), {redirect: 'follow'});
    if (!r.ok) throw {k: 'ag'};
    let j; try { j = await r.json(); } catch (e) { throw {k: 'izin'}; }
    if (j && j.hata === 'anahtar') throw {k: 'anahtar'};
    for (const f of (j && j.faturalar) || []) {
      const x = String(f && f.xml || ''), raw = ublParse(x.slice(Math.max(0, x.indexOf('<'))));
      if (!raw || !raw.no || !Array.isArray(raw.lines)) continue;
      const col = hv && raw.vkn === hv ? 'ana' : av && raw.vkn === av ? 'ayri' : null; if (!col || known(raw, col)) continue;
      raw.messageId = f.id; raw.source = 'gmail-kopru';
      if (col === 'ana') { try { if (importInvoice(raw)) added++; else if (invRejected()) rej++; } catch (e) { rej++; } }
      else { (S.ayriKayit || (S.ayriKayit = [])).push(raw); ayriSet(); tAdded++; }
    }
    if (added || tAdded) { if (!save((added + tAdded) + ' fatura Gmail\'den alındı')) { gm.busy = false; gm.state = 'Faturalar kaydedilemedi'; soft(); return; } toast((added + tAdded) + ' yeni fatura eklendi'); }
    restoreMissing(); if (tAdded) matchAyriShips();
    mem.last = Date.now(); gmSave(mem); gm.at = mem.last; gm.rej = rej;
    gm.state = (tAdded ? tAdded + ' ' + AYRI() + ' faturası ayrı sayfaya alındı · ' : '') + (added ? added + ' yeni fatura Gmail\'den alındı' : 'Gmail kontrol edildi · yeni fatura yok');
  } catch (e) {
    const k = e && e.k;
    gm.state = k === 'anahtar' ? 'Köprü anahtarı tutmuyor. Köprü kodu başka bir telefondan kopyalandıysa o telefonda Ayarlar → Köprü anahtarı\'ndaki anahtarı bu telefona da yaz' : k === 'izin' ? 'Köprü beklenen cevabı vermedi. Dağıtımda "Erişimi olanlar: Herkes" seçili olmalı; kodu değiştirdiysen Dağıt → Dağıtımları yönet → yeni sürüm yap' : 'Gmail köprüsüne ulaşılamadı; internet bağlantısını ve köprü adresini kontrol et';
  }
  gm.busy = false; soft();
}
async function gmailCheck(manual) {
  if (!hasClaude) return kopruCheck(manual);
  if (gm.busy || !db || !ready) { if (!db && KOPRU()) return kopruCheck(manual); return; }
  if (!tReady && (gm.wait = (gm.wait || 0) + 1) < 10) { setTimeout(() => gmailCheck(manual), 800); return; }
  const back = restoreMissing(), hv = VKN('halciVkn'), av = VKN('ayriVkn');
  if (!hv && !av) { gm.state = 'E-postadan fatura almak için Menü → Ayarlar\'a halcinin vergi numarasını yaz'; if (manual) soft(); return; }
  const mem = gmLoad();
  if (!manual && mem.last && Date.now() - mem.last < 30 * 60e3) { gm.at = mem.last; return; }
  let mcp = null; try { mcp = await window.claude.use('mcp'); } catch (e) {}
  if (!mcp) { if (KOPRU()) return kopruCheck(manual); gm.state = 'Bu görünümde Gmail kullanılamıyor'; if (manual) soft(); return; }
  gm.busy = true; gm.state = 'Gmail kontrol ediliyor…'; soft();
  const th = mem.msgs || {}; let added = 0, tAdded = 0;
  try {
    const sr = await mcp.callTool(GM, 'search_threads', {query: GQ(), view: 'THREAD_VIEW_IDS_ONLY'}, {cache: false});
    const ids = ((sr.payload && sr.payload.threads) || []).map(t => t.id);
    for (const tid of ids) {
      const r = await mcp.callTool(GM, 'get_thread', {threadId: tid, messageFormat: 'PLAIN_TEXT'}, {cache: false});
      for (const m of ((r.payload && r.payload.messages) || [])) {
        let t = th[m.id];
        if (!t) {
          const files = (m.attachments || []).map(x => x.filename || '').filter(f => /\.xml$/i.test(f)).map(f => f.replace(/\.xml$/i, ''));
          t = th[m.id] = {nos: [...new Set(files)]};
        }
        if (t.done) continue;
        const a = await mcp.callTool(GM, 'get_message', {messageId: m.id, messageFormat: 'RAW'}, {cache: false});
        const rw = rawOf(a), xmls = rw ? mimeXmls(rw) : [];
        /* Boş ya da okunamayan yanıt işlenmiş sayılmaz; sonraki kontrollerde yeniden denenir (en çok 10 kez) */
        if (!rw || (t.nos.length && !xmls.length)) { t.fail = (t.fail || 0) + 1; if (t.fail >= 10) t.done = true; continue; }
        for (const xml of xmls) {
          const raw = ublParse(xml); if (!raw || !raw.no) continue;
          const col = hv && raw.vkn === hv ? 'inbox' : av && raw.vkn === av ? 'ayri' : null; if (!col || known(raw, col)) continue;
          raw.messageId = m.id; raw.source = 'app-gmail';
          await db.doc(col + '/' + invoiceDocId(raw)).set(raw);
          if (col === 'inbox') { added++; inbox.push(raw); } else { tAdded++; ayriDb.push(raw); ayriSet(); }
        }
        t.done = true;
      }
    }
    mem.last = Date.now(); mem.msgs = th; gmSave(mem); gm.at = mem.last;
    gm.state = (tAdded ? tAdded + ' ' + AYRI() + ' faturası ayrı sayfaya alındı · ' : '') + (added ? added + ' yeni fatura Gmail\'den alındı' : back ? back + ' fatura yeniden tabloya eklendi · yeni fatura yok' : 'Gmail kontrol edildi · yeni fatura yok');
  } catch (e) { gm.state = gmMsg(e); mem.msgs = th; gmSave(mem); }
  gm.busy = false; soft();
}

(async () => {
  try {
    if (DEMO) { status('DEMO · burada yaptığın değişiklikler gerçek uygulamaya gitmez'); return; }
    const c = window.claude; if (!c || !c.use) return;
    db = await c.use('db');
    if (!db) { status('Kayıtlar bu cihazda · bulut kapalı'); return; }
    const tm = setTimeout(() => status('Buluta ulaşılamıyor; kayıtlar bu cihazda'), 10000);
    const main = db.doc('state/main');
    let requested = false, seenServer = false, revision = 0;
    function receive(snap) {
      if (snap.metadata?.hasPendingWrites) return;
      if (inflight) {
        // Yazma bitince eski olayı uygulamak yerine sunucunun son halini oku.
        if (!snap.metadata?.fromCache && typeof main.get === 'function') refreshAfterWrite = async () => {
          const start = revision;
          try {
            const latest = await main.get();
            if (start === revision && !pendingCloud && !inflight && !conflict) receive(latest);
          } catch (e) { status('Son bulut durumu doğrulanamadı.'); }
        };
        return;
      }
      if (snap.metadata?.fromCache) {
        if (!requested && !seenServer && typeof main.get === 'function') {
          requested = true;
          main.get().then(s => { if (!seenServer) receive(s); }).catch(() => {});
        }
        return;
      }
      revision++;
      seenServer = true;
      clearTimeout(tm);
      if (snap.exists) {
        const d = JSON.parse(JSON.stringify(snap.data()));
        if (!validState(d)) {
          ready = conflict = false;
          status('Bulut verisi okunamadı. Eşitleme durdu.');
          return;
        }
        if (!d.invoices) d.invoices = [];
        if (bridgeChanged(S, d)) { ready = false; status(bridgeWarning); return; }
        lastCloud = d;
        if (pendingCloud && canonical(d) !== canonical(S)) { const mr = mergeCloud(d); if (mr === true) return; return showConflict(Array.isArray(mr) ? mr : []); }
        acceptCloud(d);
      } else if (!ready && !conflict) { ready = true; markPending(); push(); importInbox(); gmailCheck(); }
    }
    main.onSnapshot(receive, e => { clearTimeout(tm); status('Bulut bağlantısı kesildi.'); });
    db.collection('inbox').onSnapshot(q => { inbox = q.docs.map(d => d.data()); importInbox(); }, () => {});
    db.collection('ayri').onSnapshot(q => {
      if (q.metadata?.fromCache || q.metadata?.hasPendingWrites) { tReady = false; return; }
      const rows = q.docs.map(d => d.data());
      if (rows.some(x => !x || !x.no)) { ayriErr = true; tReady = false; return; }
      ayriSet(rows); tReady = true; ayriErr = false;
      if (ready) matchAyriShips(); soft();
    }, () => { ayriErr = true; tReady = false; });
  } catch (e) { status('Kayıtlar bu cihazda'); }
})();

/* Uygulama açık kaldıkça Gmail'e kendiliğinden yeniden bakar (en sık 30 dakikada bir); telefona geri dönünce de bakar.
   Claude içinde Gmail bağlayıcısıyla, Claude dışında Gmail köprüsüyle çalışır. */
setInterval(() => { if (document.visibilityState === 'visible') gmailCheck(false); }, 5 * 60e3);
/* Uygulama günlerce açık kalsa da gün değişince günlük yedek ve Drive yedeği yeniden denenir */
let bkDay = today();
setInterval(() => { if (today() === bkDay || (db && !ready)) return; bkDay = today(); autoBackup(); setTimeout(() => driveBackup(false), 6000); }, 10 * 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') gmailCheck(false); });
if (!hasClaude) { setTimeout(() => gmailCheck(false), 1500); setTimeout(autoBackup, 3000); setTimeout(() => driveBackup(false), 6000); setTimeout(() => { ayriSet(); matchAyriShips(); }, 500); }
/* Uygulama aynı telefonda iki sekmede açıksa biri diğerinin kaydını ezmesin */
addEventListener('storage', e => {
  if (e.key !== KEY || !e.newValue || db) return;
  try {
    if (localStorage.getItem(KEY) !== e.newValue) return;
    /* Bu sekmenin son kaydı görülmeden üzerine yazıldıysa hemen geri eklenir; açık form varsa beklenmez */
    const ezildi = !db && tabanDuzelt(e.newValue);
    if (ezildi && (ui.edit || document.querySelector('#fa'))) {
      if (!cache()) { if (tabWarning) tabNotice(); else status('Birleşen kayıtlar kaydedilemedi.'); return; }
      ayriSet(); soft(); return;
    }
    if (ui.edit || document.querySelector('#fa')) {
      status('Diğer sekmede kayıt değişti. Kaydederken iki sürüm karşılaştırılacak.');
      return;
    }
    const d = JSON.parse(e.newValue); if (!validState(d)) return;
    const o = seenRaw ? JSON.parse(seenRaw) : null;
    if (o && validState(o) && canonical(o) !== canonical(S)) {
      if (tabMerge() === false) { if (tabWarning) tabNotice(); else status('Diğer sekmenin kayıtları okunamadı.'); return; }
      if (canonical(S) === canonical(d)) { seenRaw = okState = e.newValue; gordum(seenRaw); }
      else if (!cache()) { status(tabWarning || 'Birleşen kayıtlar kaydedilemedi.'); return; }
    } else {
      if (bridgeChanged(S, d)) { status(bridgeWarning); return; }
      S = d; seenRaw = okState = e.newValue; gordum(seenRaw);
    }
    if (!S.invoices) S.invoices = []; ayriSet(); soft();
  } catch (x) {}
});

function AREA() { return String(ST().area || '').trim(); }
function DON() { return Number(ST().donum) || 0; }
const season = () => S.seasons.find(s => s.id === S.active) || S.seasons[0];
const inS = a => a.filter(x => x.season === S.active);
const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.created || '').localeCompare(String(a.created || ''));
function totals(id = S.active) {
  const h = S.harvests.filter(x => x.season === id), e = S.expenses.filter(x => x.season === id), p = S.payments.filter(x => x.season === id);
  const kg = sum(h, x => x.kg), net = sum(h, x => x.net), gross = sum(h, x => x.price ? x.kg * x.price : sum(x.lines || [], l => l.amount));
  /* Ortalama fiyat sadece fiyatı belli satışlardan: fiyatı girilmemiş hasadın kilosu ortalamayı düşürmez, ayrıca gösterilir */
  const fiyatli = x => Number(x.price) > 0 || (x.lines || []).length > 0, pk = h.filter(fiyatli), priced = sum(pk, x => x.kg), pricedGross = sum(pk, x => x.price ? x.kg * x.price : sum(x.lines || [], l => l.amount)), waitKg = sum(h.filter(x => !fiyatli(x)), x => x.kg);
  const valid = p.filter(x => x.status !== 'bounced');
  const received = sum(valid, x => x.amount);
  const pending = valid.filter(x => x.type === 'cheque' && x.status === 'pending');
  const overdue = pending.filter(x => x.due && x.due < today());
  return {h, e, p, kg, net, gross, priced, pricedGross, waitKg, cut: gross - net, exp: sum(e, x => x.amount), received, cash: sum(valid.filter(x => x.status === 'collected' || x.status === 'not_applicable'), x => x.amount),
    pending: sum(pending, x => x.amount), overdue, owed: net - received};
}

function dtile(s) {
  if (!s) return '<div class="dt no">Tarih<br>yok</div>';
  const d = pd(s);
  return `<div class="dt"><b>${d.getDate()}</b><span>${MONTHS[d.getMonth()]}</span></div>`;
}
/* Kapalı sezona yeni kayıt ancak onaylanırsa girer */
const closedNo = () => !!season().closed && !window.confirm(season().name + ' kapalı (eski) bir sezon. Yeni kayıt bu eski sezona eklensin mi?\n\nGüncel sezona eklemek için İptal\'e basın ve Sezonlar\'dan güncel sezona dönün.');
const ro = () => season().closed ? `<div class="alert"><b>${esc(season().name)} kapalı</b>Eski bir sezonu görüntülüyorsunuz. <a href="#sezonlar" style="color:inherit;font-weight:700">Sezonlar</a> sekmesinden güncel sezona dönebilirsiniz.</div>` : '';
/* ---------- Açılış selamı: saate göre selam ve günün kısa özeti ---------- */
function selam() {
  const h = new Date().getHours(), ad = String(ST().ad || '').trim();
  const s = h >= 5 && h < 11 ? 'Günaydın' : h >= 11 && h < 17 ? 'İyi günler' : h >= 17 && h < 22 ? 'İyi akşamlar' : 'İyi geceler';
  return esc(ad ? s + ', ' + ad : s);
}
function gunOzet() {
  const P = [], hs = inS(S.harvests), kg = d => sum(hs.filter(x => x.date === d), x => x.kg);
  const bug = kg(today()), dun = hs.length ? kg(hs.map(x => x.date).filter(d => d && dayDiff(d) === -1)[0] || '') : 0;
  if (bug) P.push(`Bugün ${num(bug, 0)} kg hasat girdin`); else if (dun) P.push(`Dün ${num(dun, 0)} kg hasat girdin`);
  const w = SH().filter(s => s.season === S.active && shipmentIsCurrent(s) && !s.no);
  const wk = sum(w, s => s.kasa); if (w.length) P.push(wk > 0 ? `${num(wk, 0)} kasanın faturası bekleniyor` : `${w.length} götürmenin faturası bekleniyor`);
  const sr = S.invoices.filter(i => inSeason(i) && acikSatir(i).length && !copteki(i)).length; if (sr) P.push(`${sr} fatura cevabını bekliyor`);
  /* Yaklaşan çekler zaten üstteki sarı uyarıda görünüyor, burada tekrar yazılmaz */
  return P.length ? P.map(esc).join(' · ') : 'Bugün için bekleyen bir iş yok.';
}
/* ⓘ açıklama düğmesi: açıklamalar hep görünmez, basınca açılır. Açık/kapalı sadece bu oturumda hatırlanır, hiçbir kayda girmez.
   Sayfa yeniden çizilmeden açılıp kapanır; formda yazılanlar kaybolmaz. */
const infoOn = (k, def) => ui.info.has(k) || (def && !ui.info.has('-' + k));
const IAD = {hasat: 'Yeni hasat', kasa: 'Giden kasa', fatura: 'Faturalar', ana: 'Hesap', 'h-masraf': 'Masraflar', 'h-tahsilat': 'Tahsilat', 'h-sezon': 'Sezonlar', 'h-ayri': 'Diğer alıcı'};
const ib = (k, def) => `<button type="button" data-info="${k}" aria-label="${IAD[k] || ''} açıklaması" aria-expanded="${infoOn(k, def)}" style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:-12px -8px -12px -2px;padding:0;border:0;background:none;cursor:pointer;vertical-align:middle"><span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;border:1.5px solid currentColor;color:var(--mut);font:italic 700 13px Georgia,serif">i</span></button>`;
const ix = (k, def) => ` data-infobox="${k}"${infoOn(k, def) ? '' : ' hidden'}`;
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-info]'); if (!b) return;
  e.preventDefault();
  const k = b.dataset.info, open = b.getAttribute('aria-expanded') !== 'true';
  ui.info.delete(k); ui.info.delete('-' + k); ui.info.add(open ? k : '-' + k);
  document.querySelectorAll(`[data-info="${k}"]`).forEach(x => x.setAttribute('aria-expanded', String(open)));
  document.querySelectorAll(`[data-infobox="${k}"]`).forEach(x => { x.hidden = !open; });
});
const hero = (t, p, k) => `<section class="hero"><div><p class="kick">${esc(season().name)}</p><h2>${t}${k ? ib(k) : ''}</h2><p${k ? ix(k) : ''}>${p}</p></div></section>`;
const stat = (label, val, on, small) => `<div class="stat${on ? ' on' : ''}"><span>${label}</span><b>${val}</b>${small ? `<small>${small}</small>` : ''}</div>`;
const btns = (label, editing) => `<div class="btns">${editing ? '<button type="button" class="sec" data-act="cancel">Vazgeç</button>' : ''}<button class="pri">${label}</button>${editing ? '<button type="button" class="sec del" data-act="delete">Sil</button>' : ''}</div><p class="err" id="err" role="alert"></p>`;
/* Uzun listeler ay ay gruplanır, ilk 30 kayıt gösterilir. Yalnızca görünüm; ay toplamları listenin tamamından hesaplanır. */
function aylikListe(k, list, satir, oz) {
  const n = ui.say[k] || 30, A = x => String(x.date || '').slice(0, 7), ay = new Map(); let son = null;
  list.forEach(x => ay.has(A(x)) ? ay.get(A(x)).push(x) : ay.set(A(x), [x]));
  return `<ul class="list">${list.slice(0, n).map(x => { const a = A(x), bas = a === son ? '' : `<li class="ay"><b>${a ? MONTHS_L[Number(a.slice(5)) - 1] + ' ' + a.slice(0, 4) : 'Tarihsiz'}</b><span>${oz(ay.get(a))}</span></li>`; son = a; return bas + satir(x); }).join('')}</ul>${list.length > n ? `<button type="button" class="sec genis" data-daha="${k}">Daha fazla göster · ${list.length - n} kayıt daha</button>` : ''}`;
}
/* ---------- Sezonun gidişi: haftalık kilo. Sadece gösterilir, hiçbir kayda yazılmaz ---------- */
function haftalar(h) {
  const pzt = s => { const d = pd(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }, iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const m = new Map(); h.filter(x => x.date && x.date <= today()).forEach(x => { const k = iso(pzt(x.date)), y = m.get(k) || {kg: 0, net: 0}; y.kg += Number(x.kg) || 0; y.net += Number(x.net) || 0; m.set(k, y); });
  if (m.size < 3) return [];
  const ks = [...m.keys()].sort(), out = [], son = pd(ks[ks.length - 1]);
  for (let i = 11; i >= 0; i--) { const d = new Date(son); d.setDate(d.getDate() - 7 * i); const k = iso(d); if (k < ks[0]) continue; const e = new Date(d); e.setDate(e.getDate() + 6); out.push({k, ad: `${d.getDate()} ${MONTHS[d.getMonth()]} – ${e.getDate()} ${MONTHS[e.getMonth()]}`, ...(m.get(k) || {kg: 0, net: 0})}); }
  return out;
}
/* Önceki sezonla aynı güne kadar kıyas: iki sezon da kendi ilk hasadından sayılır */
function gecenSezon(h) {
  const n = S.seasons.findIndex(s => s.id === S.active), hs = s => S.harvests.filter(x => x.season === s.id && x.date), ilk = l => l.reduce((m, x) => x.date < m ? x.date : m, l[0].date);
  const o = S.seasons.slice(0, n).reverse().find(s => hs(s).length), l = h.filter(x => x.date); if (!o || !l.length) return '';
  const bit = season().closed ? l.reduce((m, x) => x.date > m ? x.date : m, l[0].date) : today(), g = days(bit, ilk(l)); if (g < 7) return '';
  const e = hs(o), f = ilk(e), kg = sum(e.filter(x => days(x.date, f) <= g), x => x.kg), bu = sum(l, x => x.kg); if (!(kg > 0)) return '';
  const y = Math.round((bu / kg - 1) * 100);
  return `${esc(o.name)} sezonunda ilk ${g + 1} günde ${num(kg, 0)} kg vardı; bu sezon ${bu >= kg * 2 ? num(bu / kg, 1) + ' katı' : y === 0 ? 'aynı düzeyde' : `%${num(Math.abs(y), 0)} ${y > 0 ? 'ileride' : 'geride'}`}.`;
}
const haftaYaz = x => `<b>${num(x.kg, 0)} kg</b> · ${TL(x.net, 0)} <span>${x.ad}${days(today(), x.k) < 7 ? ' · bu hafta' : ''}</span>`;
function gidisCard(t) {
  const w = haftalar(t.h); if (!w.length) return '';
  const ust = Math.max(...w.map(x => x.kg)) || 1, g = gecenSezon(t.h);
  return `<section class="card gidis"><div class="hd"><h3>Haftalık hasat</h3><span>${w.length === 12 ? 'son 12 hafta' : w.length + ' hafta'}</span></div><p class="oku" id="hf-oku" aria-live="polite">${haftaYaz(w[w.length - 1])}</p>
  <div class="cubuk" role="group" aria-label="Haftalık hasat grafiği">${w.map((x, i) => `<button type="button" data-hafta="${i}" aria-pressed="${i === w.length - 1}" aria-label="${x.ad}: ${num(x.kg, 0)} kg, ${TL(x.net, 0)}" title="${x.ad} · ${num(x.kg, 0)} kg"><i style="height:${(x.kg / ust * 100).toFixed(1)}%"></i></button>`).join('')}</div>
  ${g ? `<p class="sub">${g}</p>` : ''}</section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-hafta]'); if (!b) return;
  const x = haftalar(inS(S.harvests))[Number(b.dataset.hafta)]; if (!x) return;
  document.querySelectorAll('[data-hafta]').forEach(y => y.setAttribute('aria-pressed', String(y === b))); $('#hf-oku').innerHTML = haftaYaz(x);
});

/* Kaydetme başarısız olup yeniden denenirse aynı kayıt ikinci kez eklenmez: ilk denemenin kimliği kullanılır */
function yeniEkle(t, arr, x) {
  const i = ui.deneme[t] ? arr.findIndex(y => y.id === ui.deneme[t]) : -1;
  /* İlk deneme bu arada (öbür sekme birleşince) gerçekten kaydedildiyse ve şimdi yazılan farklıysa bu yeni bir kayıttır; kaydedilmiş olan silinmez */
  const oz = y => JSON.stringify({...y, id: 0, created: 0, updated: 0}), kayitli = i >= 0 && String(okState || '').includes('"id":' + JSON.stringify(arr[i].id));
  if (i >= 0 && !(kayitli && oz(arr[i]) !== oz(x))) { x.id = arr[i].id; arr.splice(i, 1); }
  ui.deneme[t] = x.id; arr.push(x);
}
/* ---------- Hasat ---------- */
function vHasat() {
  const t = totals(), ed = ui.edit && ui.edit.t === 'h' ? S.harvests.find(x => x.id === ui.edit.id) : null;
  const invLinked = ed && !!(ed.invoiceNo || invOf(ed.id) || (ed.lines || []).length);
  const list = [...t.h].sort(byDate);
  /* Sezon başından o güne kadarki toplam, kayda dokununca açılan ayrıntıda yazar */
  const bagli = claimedIds(), rows = list.length ? aylikListe('h', list, x => { const alt = [x.kime && norm(x.kime) !== norm(HALCI()) ? esc(x.kime) : '', x.kasa ? num(x.kasa, 0) + ' kasa' : '', bagli.has(x.id) ? '<span class="tag">Fatura ✓</span>' : ''].filter(Boolean).join(' · ');
    return `<li><button class="it" data-detail="${esc(x.id)}">${dtile(x.date)}<div class="lm"><b>${num(x.kg, Number(x.kg) % 1 ? 1 : 0)} kg${x.price ? ' × ' + TL(x.price, x.price % 1 ? 2 : 0) : x.lines ? ' · ' + x.lines.length + ' kalem' : ''}</b><span>${alt || (x.price || x.lines ? '' : 'Fiyat girilmedi')}</span></div><div class="lv">${x.price || Number(x.net) ? TL(x.net) : '—'}</div></button></li>`; }, l => `${num(sum(l, x => x.kg), 0)} kg · ${TL(sum(l, x => x.net), 0)}`) : '';
  const lastPrice = list.find(x => x.price)?.price;
  const k = KES();
  const bos = !t.h.length && !t.e.length && !t.p.length, bk = bkBanner(), acil = bk.includes('id="yedek"') && !bk.includes('style="background:var(--g2)'), kgN = r2(t.kg), kar = r2(t.net - t.exp);
  const diger = [ed ? ed.area : (list.find(x => x.area)?.area || AREA()), ed ? ed.kime : (ST().halci ? HALCI() : ''), (d => d ? plain(d) + ' dönüm' : '')(ed ? ed.donum : (list.find(x => x.donum)?.donum || DON()))].filter(Boolean).map(esc).join(' · ');
  return `<div class="ana">${ro()}${ornekBanner()}${hero(selam(), bos ? 'İlk kilonu yazınca sezonun burada toplanmaya başlar.' : gunOzet())}` +
  `${bos ? '' : `<div class="stats">${stat('Toplam hasat', num(kgN, kgN % 1 ? 1 : 0) + ' kg', true, t.h.length + ' hasat günü')}${stat('Net satış', TL(t.net), false, 'Kesintiler düşülmüş')}</div>`}
  ${ed ? '' : `<div class="hizli"><button type="button" class="pri" data-git="h-kg">+ ${t.h.length ? 'Hasat ekle' : 'İlk hasadını gir'}</button><button type="button" class="sec" data-git="s-kasa">+ Kasa</button></div>`}</div>
  ${soruCard()}${dueBanner()}${chkBanner()}${acil ? bk : ''}
  ${gidisCard(t)}
  ${bos ? '' : `<button class="toggle" data-act="more" aria-expanded="${ui.more}">Diğer özetler <i>${ui.more ? '−' : '+'}</i></button>
  <div class="mini${ui.more ? '' : ' hid'}">
    <div><span>Ortalama fiyat</span><b>${t.priced ? TL(t.pricedGross / t.priced) + '/kg' : '—'}</b>${t.waitKg ? `<small style="display:block;color:var(--mut);font-size:12px">${num(t.waitKg, 0)} kg fiyat bekliyor</small>` : ''}</div>
    <div><span>Kesinti (%${num(k, 1)})</span><b>${TL(t.cut, 0)}</b></div>
    <div><span>Satıştan masraf çıkınca</span><b${kar < 0 ? ' style="color:var(--red)"' : ''}>${TL(kar, 0)}</b></div>
    <div><span>1 kg'ın masrafı</span><b>${t.kg > 0 && t.exp > 0 ? TL(t.exp / t.kg) : '—'}</b></div>
    <div><span>Halciden alınan</span><b>${TL(t.received, 0)}</b></div>
    <div><span>Kalan alacak</span><b>${TL(t.owed, 0)}</b></div>
    <div><span>Toplam masraf</span><b>${TL(t.exp, 0)}</b></div>
    ${DON() ? `<div><span>Dönüm başına hasat</span><b>${num(t.kg / DON(), 1)} kg</b></div>
    <div><span>Dönüm başına net satış</span><b>${TL(t.net / DON(), 0)}</b></div>` : ''}
  </div>`}
  <form class="card" id="fh" novalidate>
    <h3>${ed ? 'Hasadı düzenle' : 'Yeni hasat'}${ib('hasat', !S.harvests.length)}</h3><p class="sub"${ix('hasat', !S.harvests.length)}>Miktarı ve fiyatı girin, kesinti düşülmüş net tutar kendiliğinden hesaplanır. Halci faturası gelince hasat faturadaki rakamlarla güncellenir.</p>
    <label for="h-date">Hasat tarihi</label><input type="date" id="h-date" value="${esc(ed ? ed.date : today())}">
    <div class="row2"><div><label for="h-kg">Hasat miktarı (kg)</label><input id="h-kg" data-tutar inputmode="decimal" placeholder="Örn. 125,5" value="${ed ? esc(binlik(plain(ed.kg))) : ''}"${invLinked ? ' disabled' : ''}></div>
    <div><label for="h-price">Satış fiyatı (TL/kg)</label><input id="h-price" inputmode="decimal" placeholder="İsteğe bağlı" value="${esc(ed ? (ed.price ? plain(ed.price) : '') : (lastPrice ? num(lastPrice, lastPrice % 1 ? 2 : 0) : ''))}"${invLinked ? ' disabled' : ''}></div></div>
    ${invLinked ? '<p class="sub" role="note">Bu hasat faturaya bağlı. Kg ve fiyat, faturadaki brüt/net tutarların tutarlı kalması için düzenlenemez. Tarih ve diğer alanları değiştirebilirsiniz.</p>' : ''}
    <label for="h-kasa">Kasa</label><input id="h-kasa" inputmode="numeric" placeholder="İsteğe bağlı" value="${esc(ed && ed.kasa ? ed.kasa : '')}">
    <details class="diger"${ed ? ' open' : ''}><summary>Diğer bilgiler${diger ? `<small>${diger}</small>` : ''}</summary>
    <div class="row2"><div><label for="h-area">Sera / bölüm</label><input id="h-area" list="areas" placeholder="Örn. 1. sera" value="${esc(ed ? ed.area || '' : (list.find(x => x.area)?.area || AREA()))}"></div>
    <div><label for="h-kime">Kime gitti</label><input id="h-kime" list="kimeler" placeholder="${esc(ST().halci ? 'Örn. ' + HALCI() : 'Halci / alıcı')}" value="${esc(ed ? ed.kime || '' : (ST().halci ? HALCI() : list.find(x => x.kime)?.kime || ''))}"></div></div>
    <datalist id="kimeler">${[...new Set([...S.harvests.map(x => x.kime), ST().halci ? HALCI() : ''].filter(a => a && norm(a) !== norm(AYRI())))].map(a => `<option value="${esc(a)}">`).join('')}</datalist><datalist id="areas">${[...new Set(S.harvests.map(x => x.area).filter(Boolean))].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    <label for="h-donum">Dönüm</label><input id="h-donum" inputmode="decimal" placeholder="İsteğe bağlı" value="${esc(plain(ed ? ed.donum : (list.find(x => x.donum)?.donum || DON() || null)))}"></details>
    <label>Tutar (net TL)</label><div class="calc" id="h-net" aria-live="polite">—</div>
    ${btns(ed ? 'Güncelle' : 'Hasadı kaydet', ed)}
  </form>
  ${shipCard()}
  ${invCard()}${acil ? '' : bk}
  <section class="card"><div class="hd"><h3>Hasat kayıtları</h3><span>${t.h.length} kayıt</span></div>
  ${rows || '<p class="empty">Bu sezonda henüz hasat yok.</p>'}</section>`;
}
/* Kasa başına kg herkesin kendi kayıtlarından çıkar (10 kg, 20 kg, 30 kg kasa fark etmez): kasası bilinen hasatların kilosu / kasası.
   Açık sezonda henüz yoksa önceki sezonlara bakılır. */
const kgKasaOf = l => { l = l.filter(x => Number(x.kasa) > 0 && Number(x.kg) > 0); return l.length ? sum(l, x => x.kg) / sum(l, x => x.kasa) : 0; };
function kgPerKasa() { return kgKasaOf(inS(S.harvests)) || kgKasaOf(S.harvests); }
/* DENEYSEL · Fatura gelmeden tahmini para. Sadece gösterilir: hiçbir kayda, toplama, Excel'e ya da yedeğe girmez.
   Fiyat: son faturadaki ürün fiyatı; kesinti: aynı faturada brütten nete kalan oran (fatura yoksa Ayarlar'daki kesinti).
   Kasa başına kg: kendi kayıtlarından. Fiyat da kasa kg'ı da bu telefonda elle değiştirilebilir; yeni kullanıcı ikisini yazarak başlar. */
const TF_KEY = KEY + '.tahminFiyat', TK_KEY = KEY + '.tahminKasaKg';
const lsNum = k => { try { const v = parse(localStorage.getItem(k)); return v > 0 ? v : 0; } catch (e) { return 0; } };
function tahminTaban() {
  /* 0 fiyatlı satırlar (iade, numune) fiyat sayılmaz: fiyatı olan son faturanın, fiyatı olan son ürün satırı alınır */
  const fiyatli = i => (i.lines || []).filter(l => isUrun(l) && Number(l.price) > 0);
  const inv = S.invoices.filter(i => i.date && fiyatli(i).length && Number(i.gross) > 0 && Number(i.payable) > 0).sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no))[0];
  const son = inv ? Number(fiyatli(inv).slice(-1)[0].price) : 0, ef = lsNum(TF_KEY), ek = lsNum(TK_KEY), kv = kgPerKasa();
  const kes = Number(KES()) || 0, oran = inv ? Number(inv.payable) / Number(inv.gross) : Math.max(0, 1 - kes / 100);
  return {fiyat: ef || son, son, elle: !!ef, oran, tarih: inv ? inv.date : null, kg: ek || kv, kgVeri: kv, kgElle: !!ek};
}
function tahminCard(wait) {
  const ana = wait.filter(s => s.to === 'ana'); if (!ana.length) return '';
  const t = tahminTaban(), kasa = sum(ana, s => s.kasa), box = 'display:flex;align-items:center;gap:8px;margin:8px 0 4px;padding:8px 10px;border-radius:10px;background:var(--bg2, rgba(0,0,0,.04));font-size:14px';
  if (!(t.kg > 0) || !(t.fiyat > 0)) return `<div style="${box}"><span style="flex:1;color:var(--mut)">Tahmini para <small>(deneysel)</small>: ${!(t.kg > 0) ? 'bir kasanın kaç kg geldiğini' : 'fiyatı'} yazarsan faturası gelmemiş kasaların tahmini parası burada görünür.</span>
  <button type="button" class="sec" style="min-height:36px;font-size:13px;padding:0 10px" data-tfiyat="1">Yaz</button></div>`;
  const kg = kasa * t.kg, net = kg * t.fiyat * t.oran;
  return `<div style="${box}">
  <span style="flex:1;color:var(--mut)">Tahmini <small>(deneysel)</small>: ${num(kasa, 0)} kasa ≈ ${num(kg, 0)} kg ≈ <b style="color:inherit">${TL(net, 0)}</b> <small>· hesaba girmez</small></span>
  <button type="button" class="sec" style="min-height:36px;font-size:13px;padding:0 10px" data-tfiyat="1" aria-label="Tahmin fiyatını ve kasa kilosunu değiştir">${TL(t.fiyat, t.fiyat % 1 ? 2 : 0)}/kg${t.elle || t.kgElle ? ' ✎' : ''}</button></div>`;
}
function tahminFiyatDlg() {
  const t = tahminTaban();
  dialog(`<button type="button" class="kapat" data-close aria-label="Kapat">×</button><h3>Tahmin ayarı</h3><p class="note" style="font-size:15px">Sadece tahmini göstermek için; hiçbir hesaba girmez, bu telefonda durur.${t.tarih ? ` Son fatura (${esc(fd(t.tarih))}): ${TL(t.son)} / kg, kesinti %${num((1 - t.oran) * 100, 1)}.` : ` Henüz fatura yok; kesinti Ayarlar'daki gibi %${num((1 - t.oran) * 100, 1)} alınır.`}</p>
  <div class="row2"><div><label for="tf-fiyat">Fiyat (TL / kg)</label><input id="tf-fiyat" inputmode="decimal" placeholder="${t.son ? esc(plain(t.son)) : 'Örn. 80'}" value="${t.elle ? esc(plain(t.fiyat)) : ''}"></div>
  <div><label for="tf-kg">Bir kasa kaç kg?</label><input id="tf-kg" inputmode="decimal" placeholder="${t.kgVeri ? esc(num(t.kgVeri, 1)) : 'Örn. 10'}" value="${t.kgElle ? esc(plain(t.kg)) : ''}"></div></div>
  <p class="sub" style="color:var(--mut);margin-top:4px">${t.kgVeri ? `Kendi kayıtlarına göre bir kasa ortalama ${num(t.kgVeri, 1)} kg geliyor. ` : ''}${t.kgVeri || t.son ? 'Boş bıraktığın kutu için kayıtlardaki ve son faturadaki rakam kullanılır.' : 'İlk faturalar gelip kasalar bağlandıkça uygulama bu rakamları kendisi bulur; o zamana kadar sen yaz.'}</p>
  <p class="err" id="tf-err"></p>
  <div class="btns"><button class="sec" id="tf-sil">Elle yazılanları sil</button><button class="pri" id="tf-ok">Tamam</button></div>`, d => {
    const put = (k, v) => { try { if (v > 0) localStorage.setItem(k, String(v)); else localStorage.removeItem(k); } catch (e) {} };
    const ok = () => {
      const fr = d.querySelector('#tf-fiyat').value.trim(), kr = d.querySelector('#tf-kg').value.trim(), f = parse(fr), k = parse(kr);
      if ((fr && !(f > 0)) || (kr && !(k > 0))) { d.querySelector('#tf-err').textContent = 'Geçerli bir sayı yazın ya da kutuyu boş bırakın.'; return; }
      put(TF_KEY, fr ? f : 0); put(TK_KEY, kr ? k : 0); d.remove(); keepRender();
    };
    d.querySelector('#tf-ok').onclick = ok;
    d.querySelector('#tf-sil').onclick = () => { put(TF_KEY, 0); put(TK_KEY, 0); d.remove(); keepRender(); };
    d.querySelectorAll('input').forEach(x => x.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    d.querySelector('#tf-fiyat').focus();
  });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tfiyat]'); if (b) { e.preventDefault(); tahminFiyatDlg(); } });
function shipCard() {
  const all = SH().filter(s => s.season === S.active && shipmentIsCurrent(s)), wait = all.filter(s => !s.no).sort((a, b) => b.date.localeCompare(a.date));
  const done = all.filter(s => s.no).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3), avg = kgPerKasa(), TO = {ana: HALCI(), ayri: AYRI() || 'Diğer alıcı'};
  const age = s => { const n = -dayDiff(s.date); return n <= 0 ? 'bugün götürüldü' : n + ' gün oldu'; };
  return `<form class="card" id="fs" novalidate><div class="hd"><h3>Giden kasa${ib('kasa', !all.length)}</h3><span>${wait.length ? wait.length + ' fatura bekliyor' : 'Fatura bekleyen yok'}</span></div>
  <p class="sub"${ix('kasa', !all.length)}>Malı götürdüğün gün kaç kasa olduğunu yaz. Fatura gelince bu kasa sayısı o hasata kendiliğinden bağlanır; uygulama emin olamazsa "Faturaya bağla" ile sen seçersin. Toplamlara fatura gelince girer.</p>
  ${wait.length ? `<ul class="list">${wait.map(s => `<li>${dtile(s.date)}<div class="lm"><b>${num(s.kasa, 0)} kasa · ${esc(TO[s.to] || s.to)}</b><span><span style="color:var(--warn);font-weight:700">Fatura bekleniyor</span> · ${age(s)}${(() => { const t = s.to === 'ana' ? tahminTaban() : null, kk = t ? t.kg : avg; return kk > 0 ? ' · tahmini ' + num(s.kasa * kk, 0) + ' kg' + (t && t.fiyat > 0 ? ' ≈ ' + TL(s.kasa * kk * t.fiyat * t.oran, 0) : '') : ''; })()}${s.note ? ' · ' + esc(s.note) : ''}</span></div>${shipInvs(s).length ? `<button type="button" class="sec" style="min-height:44px;font-size:13px;padding:0 10px" data-shiplink="${esc(s.id)}">Faturaya<br>bağla</button>` : ''}<button type="button" class="sec" style="min-height:44px;font-size:14px" data-shipdel="${esc(s.id)}">Sil</button></li>`).join('')}</ul>${tahminCard(wait)}` : ''}
  <div class="row2"><div><label for="s-date">Götürdüğün gün</label><input type="date" id="s-date" value="${today()}"></div>
  <div><label for="s-kasa">Kasa sayısı</label><input id="s-kasa" inputmode="numeric" placeholder="Örn. 120"></div></div>
  <div class="row2"><div><label for="s-to">Kime</label><select id="s-to"><option value="ana">${esc(HALCI())}</option>${AYRI() ? `<option value="ayri">${esc(AYRI())}</option>` : ''}</select></div>
  <div><label for="s-note">Not</label><input id="s-note" placeholder="İsteğe bağlı"></div></div>
  <div class="btns"><button class="pri" type="submit" style="flex:1">Kasayı kaydet</button></div>
  ${done.length ? `<p class="sub" style="margin-top:12px;color:var(--mut)">Faturası gelenler</p><ul class="list">${done.map(s => { const h = s.to === 'ana' ? S.harvests.find(x => invOf(x.id) && invOf(x.id).no === s.no) : null;
    return `<li>${dtile(s.date)}<div class="lm"><b>${num(s.kasa, 0)} kasa · ${esc(TO[s.to] || s.to)}</b><span>Fatura ${esc(s.no)} ✓${h && h.kasa ? ' · ' + num(h.kg, 0) + ' kg · ' + num(h.kg / h.kasa, 1) + ' kg/kasa' : ''}</span></div><button type="button" class="sec" style="min-height:44px;font-size:13px;padding:0 10px" data-shipun="${esc(s.id)}">Bu fatura<br>değil</button></li>`; }).join('')}</ul>` : ''}
  </form>`;
}
function unShip(id) {
  const s = SH().find(x => x.id === id); if (!s || !s.no) return;
  const no = s.no, inv = S.invoices.find(i => (i.ship || []).includes(id)) || S.invoices.find(i => i.no === no && (!s.linkVkn || !i.vkn || i.vkn === s.linkVkn)), before = stateCopy(), back = JSON.parse(JSON.stringify({s, inv: inv || null, hs: S.harvests.filter(h => inv && (h.id === inv.added || (inv.links || []).some(L => L.harvestIds.includes(h.id))))}));
  s.skip = [...new Set([...(s.skip || []), no])]; s.no = null; s.matched = null;
  if (inv) { inv.ship = (inv.ship || []).filter(x => x !== id);
    back.hs.forEach(o => { const h = S.harvests.find(x => x.id === o.id); if (!h) return;
      if (h.kasaFrom === 'ship') { const k = shipsOf(inv).reduce((t, x) => t + Number(x.kasa), 0); h.kasa = k || null; if (!k) delete h.kasaFrom; }
      if (h.dateFrom === 'ship' && !(inv.ship || []).length) { h.date = inv.date; delete h.dateFrom; } h.updated = stamp(); }); }
  if (!saveRollback(before, 'Giden kasa faturadan ayrıldı')) return;
  toast(num(s.kasa, 0) + ' kasa faturadan ayrıldı · kendi faturası bekleniyor', () => {
    const prev = stateCopy();
    const i = SH().findIndex(x => x.id === id); if (i >= 0) SH()[i] = back.s;
    if (back.inv) { const j = S.invoices.findIndex(x => invKey(x) === invKey(back.inv)); if (j >= 0) S.invoices[j] = back.inv; }
    back.hs.forEach(o => { const j = S.harvests.findIndex(x => x.id === o.id); if (j >= 0) S.harvests[j] = o; });
    return saveRollback(prev, 'Geri alındı'); });
}
function submitS() {
  const date = $('#s-date').value, k = parse($('#s-kasa').value);
  if (!date) return uyar('Tarih seçin', 's-date');
  if (!Number.isSafeInteger(k) || k < 1) return uyar('Kasa sayısını pozitif bir tam sayı olarak girin', 's-kasa');
  if (closedNo()) return toast('Kaydedilmedi. Güncel sezona dönüp yeniden girin.');
  const to = $('#s-to').value, once = stateCopy(), kayit = {id: uid(), season: S.active, date, kasa: k, to, toName: to === 'ayri' ? AYRI() || null : HALCI() || null, toVkn: to === 'ayri' ? VKN('ayriVkn') || null : VKN('halciVkn') || null, skip: [], note: $('#s-note').value.trim() || null, no: null, created: stamp()};
  yeniEkle('s', SH(), kayit); const sade = {...kayit};
  const inv = autoShip(SH()[SH().length - 1]);
  if (!save(inv ? 'Giden kasa kaydedildi ve faturaya bağlandı' : 'Giden kasa kaydedildi')) {
    /* Sekme çakışması: kasa bellekte bekler ama faturaya ve hasada yazılanlar geri alınır; yeniden denenince baştan bağlanır */
    if (tabWarning) { S = once; ayriSet(); yeniEkle('s', SH(), sade); }
    return;
  }
  ui.deneme = {}; const fs = $('#fs'); if (fs && fs.reset) fs.reset();
  keepRender(); toast(num(k, 0) + ' kasa kaydedildi · ' + (inv ? inv.no + ' faturasına bağlandı' : 'fatura bekleniyor'));
}
function keepHarvestNet(h, kg, price) {
  if (!h || h.net == null) return false;
  if (price == null && !Number(h.price) && Number(h.net) > 0) return true;
  return Number(h.kg) === kg && (Number(h.price) || null) === price;
}
function calcH() {
  const h = ui.edit && S.harvests.find(x => x.id === ui.edit.id);
  if (h && (h.invoiceNo || invOf(h.id) || (h.lines || []).length)) {
    $('#h-net').innerHTML = TL(h.net) + '<small>Faturaya bağlı kayıtlı net tutar</small>';
    return;
  }
  const kg = tutarOku($('#h-kg').value), pr = parse($('#h-price').value), k = KES(), el = $('#h-net');
  if (!(kg > 0)) { el.innerHTML = '—'; return; }
  if (keepHarvestNet(h, kg, pr > 0 ? pr : null)) {
    el.innerHTML = TL(h.net) + '<small>Kayıtlı net tutar</small>';
    return;
  }
  if (!(pr > 0)) { el.innerHTML = '—<small>Fiyat girilmedi; tutar sonra eklenebilir</small>'; return; }
  el.innerHTML = TL(r2(kg * pr * (1 - k / 100))) + `<small>Brüt ${TL(kg * pr)} · %${num(k, 1)} kesinti</small>`;
}
function submitH(ayri) {
  const date = $('#h-date').value, kg = tutarOku($('#h-kg').value), pr = parse($('#h-price').value);
  if (!date) return fail('Tarih seçin.', 'h-date');
  if (kurusFazla('h-kg')) return fail(KILO_MSG, 'h-kg');
  if (!(kg > 0)) return fail('Hasat miktarını girin.', 'h-kg');
  const area = $('#h-area').value.trim() || null, kime = $('#h-kime').value.trim() || null, dn = parse($('#h-donum').value), ks = parse($('#h-kasa').value), donum = dn > 0 ? dn : null, kasa = ks > 0 ? ks : null;
  const price = pr > 0 ? pr : null, net = price ? r2(kg * price * (1 - KES() / 100)) : 0;
  if ($('#h-price').value.trim() && !(pr > 0)) return fail('Geçerli bir satış fiyatı girin veya boş bırakın.', 'h-price');
  if ($('#h-kasa').value.trim() && (!Number.isSafeInteger(ks) || ks < 1)) return fail('Kasa sayısını pozitif bir tam sayı olarak girin veya boş bırakın.', 'h-kasa');
  if ($('#h-donum').value.trim() && !(dn > 0)) return fail('Geçerli bir dönüm değeri girin veya boş bırakın.', 'h-donum');
  if (!Number.isFinite(net)) return fail('Hasat miktarını ve satış fiyatını kontrol edin.', 'h-kg');
  const gone = () => { ui.edit = null; render(); toast('Bu kayıt başka bir yerden silinmiş; değişiklik kaydedilmedi'); };
  if (ui.edit && !S.harvests.some(x => x.id === ui.edit.id)) return gone();
  if (bayat()) return;
  if (!ui.edit && closedNo()) return fail('Kaydedilmedi. Güncel sezona dönüp yeniden girin.');
  if (ui.edit) { const x = S.harvests.find(x => x.id === ui.edit.id), linked = !!(x.invoiceNo || invOf(x.id) || (x.lines || []).length);
    if (linked && (Number(x.kg) !== kg || (Number(x.price) || null) !== price)) return fail('Bu hasat faturaya bağlı. Kg ve fiyat değiştirilemez. Diğer alanları düzenleyebilirsiniz.');
    if (!linked) {
      const keep = keepHarvestNet(x, kg, price);
      Object.assign(x, {kg, price, net: keep ? x.net : net});
    }
    if (x.date !== date) delete x.dateFrom;
    if ((Number(x.kasa) || null) !== kasa) delete x.kasaFrom;
    Object.assign(x, {date, area, kime, donum, kasa, updated: stamp()}); }
  else if (ayri !== true && faturaliAyni(date, kg, kime)) {
    const h = faturaliAyni(date, kg, kime), i = S.invoices.find(x => x.added === h.id);
    dialog(`<h3>Bu hasat zaten tabloda olabilir</h3><p class="note" style="font-size:15px">${esc(i.no)} faturasından <b>${fd(h.date)} · ${num(h.kg, 0)} kg</b> kendiliğinden eklenmişti. Yazdığın ${num(kg, 0)} kg aynı mal mı?</p>
      <div class="btns"><button class="pri" id="ay-ayni" style="flex:1">Evet, aynı mal</button></div><p class="note">Yeni satır açılmaz; yazdığın tarih${kasa ? ' ve kasa' : ''} o satıra işlenir.</p>
      <div class="btns"><button class="sec" id="ay-ayri" style="flex:1">Hayır, ayrı hasat</button><button class="sec" data-close>Vazgeç</button></div>`, d => {
      d.querySelector('#ay-ayri').onclick = () => { d.remove(); submitH(true); };
      d.querySelector('#ay-ayni').onclick = () => { d.remove(); const x = S.harvests.find(y => y.id === h.id); if (!x) return submitH(true);
        if (x.date !== date) { x.date = date; x.dateFrom = 'elle'; } if (kasa) { x.kasa = kasa; delete x.kasaFrom; } x.updated = stamp(); done('Faturalı hasat güncellendi'); };
    });
    return;
  }
  else yeniEkle('h', S.harvests, {id: uid(), season: S.active, date, kg, price, net, area, kime, donum, kasa, created: stamp(), updated: stamp()});
  done(ui.edit ? 'Hasat güncellendi' : 'Hasat kaydedildi');
}

/* ---------- Masraflar ---------- */
function vMasraf() {
  const t = totals(), ed = ui.edit && ui.edit.t === 'e' ? S.expenses.find(x => x.id === ui.edit.id) : null;
  const cats = [...new Set([...CATS, ...S.expenses.map(x => x.cat)])];
  const by = Object.create(null);
  for (const x of t.e) by[x.cat] = (by[x.cat] || 0) + (Number(x.amount) || 0);
  const sorted = Object.entries(by).sort((a, b) => b[1] - a[1]), max = sorted[0]?.[1] || 1;
  const m = today().slice(0, 7), month = sum(t.e.filter(x => x.date && x.date.startsWith(m)), x => x.amount);
  const shown = [...t.e].sort(byDate).filter(x => ui.cat === 'Tümü' || x.cat === ui.cat);
  return ro() + hero('Masraflar', 'Sezon boyunca yapılan her harcama. Masraf kayıtlarının üstündeki kategori düğmeleriyle tek bir kategoriyi süzebilirsin.', 'h-masraf') +
  `<div class="stats">${stat('Toplam masraf', TL(t.exp, 0), true, t.e.length + ' kalem')}${stat(MONTHS_L[new Date().getMonth()] + ' ayı', TL(month, 0), false, 'Bu ay girilen masraf')}</div>
  <section class="card"><h3>Kategoriler</h3><div class="bars">${sorted.map(([c, v]) => `<div class="bar"><span>${esc(c)}</span><b>${TL(v, 0)}</b><i style="--w:${(v / max * 100).toFixed(1)}%"></i></div>`).join('') || '<p class="empty">Henüz masraf yok.</p>'}</div></section>
  <form class="card" id="fe" novalidate>
    <h3>${ed ? 'Masrafı düzenle' : 'Yeni masraf'}</h3>
    <div class="row2"><div><label for="e-date">Tarih</label><input type="date" id="e-date" value="${esc(ed ? ed.date || '' : today())}"></div>
    <div><label for="e-amount">Tutar (TL)</label><input id="e-amount" data-tutar inputmode="decimal" placeholder="Örn. 3.300" value="${ed ? esc(binlik(plain(ed.amount))) : ''}"></div></div>
    <label for="e-cat">Kategori</label><select id="e-cat">${cats.map(c => `<option${(ed ? ed.cat : 'Mazot / yakıt') === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <label for="e-desc">Açıklama</label><input id="e-desc" placeholder="Örn. Transit mazot" value="${esc(ed ? ed.desc : '')}">
    <div class="row2"><div><label for="e-qty">Miktar</label><input id="e-qty" inputmode="decimal" placeholder="İsteğe bağlı" value="${esc(ed ? ed.qty : '')}"></div>
    <div><label for="e-unit">Birim</label><input id="e-unit" placeholder="adet, lt, kg" value="${esc(ed ? ed.unit : '')}"></div></div>
    ${btns(ed ? 'Güncelle' : 'Masrafı kaydet', ed)}
  </form>
  <section class="card"><div class="hd"><h3>Masraf kayıtları</h3><span>${shown.length} kayıt · ${TL(sum(shown, x => x.amount), 0)}</span></div>
  <div class="chips">${['Tümü', ...sorted.map(x => x[0])].map(c => `<button data-cat="${esc(c)}" aria-pressed="${ui.cat === c}" class="${ui.cat === c ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>
  ${shown.length ? `<ul class="list">${shown.map(x => `<li><button class="it" data-edit="e:${esc(x.id)}">${dtile(x.date)}<div class="lm"><b>${esc(x.desc || x.cat)}</b><span>${esc(x.cat)}${x.qty ? ' · ' + esc(x.qty) + ' ' + esc(x.unit) : ''}</span></div><div class="lv">${TL(x.amount, 0)}</div></button></li>`).join('')}</ul>` : '<p class="empty">Bu kategoride kayıt yok.</p>'}</section>`;
}
function submitE() {
  const amount = tutarOku($('#e-amount').value), desc = $('#e-desc').value.trim();
  if (kurusFazla('e-amount')) return fail(KURUS_MSG, 'e-amount');
  if (!(amount > 0)) return fail('Tutarı girin.', 'e-amount');
  const v = {date: $('#e-date').value || null, cat: $('#e-cat').value, desc, qty: $('#e-qty').value.trim(), unit: $('#e-unit').value.trim(), amount, updated: stamp()};
  if (ui.edit && !S.expenses.some(x => x.id === ui.edit.id)) { ui.edit = null; render(); return toast('Bu kayıt başka bir yerden silinmiş; değişiklik kaydedilmedi'); }
  if (bayat()) return;
  if (!ui.edit && closedNo()) return fail('Kaydedilmedi. Güncel sezona dönüp yeniden girin.');
  if (ui.edit) Object.assign(S.expenses.find(x => x.id === ui.edit.id), v);
  else yeniEkle('e', S.expenses, {id: uid(), season: S.active, created: stamp(), ...v});
  done(ui.edit ? 'Masraf güncellendi' : 'Masraf kaydedildi');
}

/* ---------- Tahsilat ---------- */
const PST = {pending: 'Bekliyor', collected: 'Tahsil edildi', bounced: 'Karşılıksız', not_applicable: 'Nakit'};
function ptag(x) {
  if (x.type === 'cash') return '<span class="tag">Nakit</span>';
  if (x.status === 'pending' && x.due && x.due < today()) return '<span class="tag w">Vadesi geçti</span>';
  return `<span class="tag${x.status === 'pending' ? ' w' : ''}">Çek · ${PST[x.status]}</span>`;
}
function vTahsilat() {
  const t = totals(), ed = ui.edit && ui.edit.t === 'p' ? S.payments.find(x => x.id === ui.edit.id) : null;
  const type = ed ? (ui.ptypeId === ed.id ? ui.ptype : ed.type) : ui.ptype, parties = [...new Set(S.payments.map(x => x.party).filter(Boolean))];
  const list = [...t.p].sort(byDate);
  return ro() + hero('Tahsilat', 'Halciden gelen nakit ve çekler. Çek tahsil edilince "Tahsil edildi" de; vadesi yaklaşan çekler Hasat sayfasında da uyarı olarak çıkar.', 'h-tahsilat') +
  `<div class="stats">${stat('Kalan alacak', TL(t.owed, 0), true, 'Net satış ' + TL(t.net, 0))}${stat('Alınan', TL(t.received, 0), false, 'Bekleyen çek ' + TL(t.pending, 0))}</div>
  ${dueCard()}${anaCard()}
  <form class="card" id="fp" novalidate>
    <h3>${ed ? 'Tahsilatı düzenle' : 'Yeni tahsilat'}</h3>
    <label>Ödeme türü</label><div class="seg" role="group"><button type="button" data-ptype="cheque" aria-pressed="${type === 'cheque'}" class="${type === 'cheque' ? 'on' : ''}">Çek</button><button type="button" data-ptype="cash" aria-pressed="${type === 'cash'}" class="${type === 'cash' ? 'on' : ''}">Nakit / havale</button></div>
    <div class="row2"><div><label for="p-date">Alınma tarihi</label><input type="date" id="p-date" value="${esc(ed ? ed.date : today())}"></div>
    <div><label for="p-amount">Tutar (TL)</label><input id="p-amount" data-tutar inputmode="decimal" placeholder="Örn. 50.000" value="${ed ? esc(binlik(plain(ed.amount))) : ''}"></div></div>
    <label for="p-party">Halci / firma</label><input id="p-party" list="parties" placeholder="Örn. ${esc(HALCI())}" value="${esc(ed ? ed.party : (parties[0] || (ST().halci ? HALCI() : '')))}"><datalist id="parties">${parties.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <div class="${type === 'cheque' ? '' : 'hid'}">
      <div class="row2"><div><label for="p-due">Vade tarihi</label><input type="date" id="p-due" value="${esc(ed ? ed.due || '' : '')}"></div>
      <div><label for="p-status">Durum</label><select id="p-status">${Object.entries(PST).filter(([k]) => k !== 'not_applicable').map(([k, v]) => `<option value="${k}"${(ed ? ed.status : 'pending') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <div class="row2"><div><label for="p-no">Çek numarası</label><input id="p-no" value="${esc(ed ? ed.no : '')}"></div><div><label for="p-bank">Banka</label><input id="p-bank" value="${esc(ed ? ed.bank : '')}"></div></div>
    </div>
    <label for="p-note">Açıklama</label><input id="p-note" placeholder="Örn. Ziraat Bankasına geldi" value="${esc(ed ? ed.note : '')}">
    ${btns(ed ? 'Güncelle' : 'Tahsilatı kaydet', ed)}
  </form>
  <section class="card"><div class="hd"><h3>Alınanlar</h3><span>${t.p.length} kayıt</span></div>
  ${list.length ? aylikListe('p', list, x => `<li><button class="it" data-edit="p:${esc(x.id)}">${dtile(x.date)}<div class="lm"><b>${esc(x.party || HALCI())}</b><span>${ptag(x)}${x.type === 'cheque' && x.due ? ' vade ' + fd(x.due) : ''}${x.note ? ' · ' + esc(x.note) : ''}</span></div><div class="lv">${TL(x.amount, 0)}</div></button>${x.type === 'cheque' && x.status === 'pending' ? `<button class="sec" style="min-height:44px;font-size:14px" data-collect="${esc(x.id)}">Tahsil</button>` : ''}</li>`, l => TL(sum(l.filter(x => x.status !== 'bounced'), x => x.amount), 0)) : '<p class="empty">Henüz tahsilat yok.</p>'}</section>`;
}
function submitP() {
  const amount = tutarOku($('#p-amount').value), type = $('[data-ptype].on').dataset.ptype;
  if (kurusFazla('p-amount')) return fail(KURUS_MSG, 'p-amount');
  if (!(amount > 0)) return fail('Tutarı girin.', 'p-amount');
  if (!$('#p-date').value) return fail('Tarih seçin.', 'p-date');
  const status = type === 'cash' ? 'not_applicable' : $('#p-status').value;
  const v = {date: $('#p-date').value, type, party: $('#p-party').value.trim(), amount, due: type === 'cheque' ? $('#p-due').value || null : null, status,
    no: $('#p-no').value.trim(), bank: $('#p-bank').value.trim(), note: $('#p-note').value.trim(), updated: stamp()};
  if (ui.edit && !S.payments.some(x => x.id === ui.edit.id)) { ui.edit = null; render(); return toast('Bu kayıt başka bir yerden silinmiş; değişiklik kaydedilmedi'); }
  if (bayat()) return;
  if (!ui.edit && closedNo()) return fail('Kaydedilmedi. Güncel sezona dönüp yeniden girin.');
  if (ui.edit) { const x = S.payments.find(x => x.id === ui.edit.id); /* Tahsil tarihi durumla birlikte güncellenir: beklemeye ya da karşılıksıza alınan çekte silinir */
    v.collectedOn = status === 'collected' ? (x.status === 'collected' && x.collectedOn ? x.collectedOn : today()) : status === 'not_applicable' ? v.date : null; Object.assign(x, v); }
  else yeniEkle('p', S.payments, {id: uid(), season: S.active, created: stamp(), collectedOn: status === 'collected' || status === 'not_applicable' ? v.date : null, ...v});
  done(ui.edit ? 'Tahsilat güncellendi' : 'Tahsilat kaydedildi');
}

/* ---------- Sezonlar ---------- */
function vSezon() {
  const cur = season(), open = S.seasons.find(s => !s.closed);
  const opens = S.seasons.filter(s => !s.closed);
  return hero('Sezonlar', 'Her ekim döneminin hasadı, masrafı ve tahsilatı ayrı tutulur.', 'h-sezon') +
  (opens.length > 1 ? `<div class="alert"><b>${opens.length} sezon aynı anda açık</b>${esc(opens.map(s => s.name).join(', '))}. İki telefonda aynı anda yeni sezon başlatılmış olabilir. Yeni kayıtlar şu an açık olan görüntülenen sezona girer.<div class="btns"><button class="sec" style="flex:1" data-act="season-merge">Açık sezonları birleştir</button></div></div>` : '') +
  `<section class="card"><h3>Görüntülenen sezon</h3>
    <label for="s-name">Sezon adı</label><input id="s-name" value="${esc(cur.name)}">
    <label for="s-start">Başlangıç</label><input type="date" id="s-start" value="${esc(cur.start || '')}">
    <div class="btns"><button class="pri" data-act="season-save">Kaydet</button></div>
    ${!cur.closed ? '<div class="btns"><button class="sec" style="flex:1" data-act="season-new">Sezonu kapat, yeni sezon başlat</button></div>' : (open ? `<div class="btns"><button class="sec" style="flex:1" data-season="${esc(open.id)}">Güncel sezona dön</button></div>` : '')}
  </section>
  <section class="card"><h3>Tüm sezonlar</h3><ul class="list">${[...S.seasons].reverse().map(s => { const t = totals(s.id); return `<li><button class="it" data-season="${esc(s.id)}"><div class="lm"><b>${esc(s.name)} ${s.id === S.active ? '<span class="tag">Görüntülenen</span>' : ''}${s.closed ? ' <span class="tag w">Kapandı</span>' : ' <span class="tag">Açık</span>'}</b><span>${KG(t.kg)} · masraf ${TL(t.exp, 0)} · alacak ${TL(t.owed, 0)}</span></div><div class="lv">${TL(t.net, 0)}<span>net satış</span></div></button></li>`; }).join('')}</ul></section>
  <p class="note">${db ? 'Kayıtlar buluta kaydedilir ve her açılışta eşitlenir.' : 'Kayıtlar bu telefonda saklanır.'} İsterseniz menüden (•••) ayrıca yedek alabilirsiniz.</p>`;
}

/* ---------- Halci hesabı ve çek vadeleri ---------- */
const dayDiff = d => Math.round((pd(d) - pd(today())) / 864e5);
function anaCard() {
  const t = totals(), inv = S.invoices.filter(inSeason);
  if (!inv.length) return '';
  const billed = sum(inv, i => Number(i.payable)), valid = t.p.filter(x => x.status !== 'bounced');
  const cash = sum(valid.filter(x => x.type === 'cash'), x => x.amount), chq = valid.filter(x => x.type === 'cheque');
  const chqIn = sum(chq.filter(x => x.status === 'collected'), x => x.amount), chqWait = sum(chq.filter(x => x.status === 'pending'), x => x.amount);
  const left = billed - cash - chqIn - chqWait, r = (a, b, c) => `<tr><td>${a}</td><td class="r"${c ? ` style="color:${c}"` : ''}>${b}</td></tr>`;
  return `<section class="card"><div class="hd"><h3>${esc(HALCI())} hesabı${ib('ana')}</h3><span>${inv.length} fatura</span></div>
  <div class="inv" style="border:0;padding-top:6px"><table>
  ${r('Faturaların toplamı (net)', TL(billed))}
  ${r('Alınan nakit / havale', '−' + TL(cash))}
  ${r('Tahsil edilen çekler', '−' + TL(chqIn))}
  ${r('Bekleyen çekler', '−' + TL(chqWait))}
  ${r('<b>Kalan borç</b><br><small>Hiç ödenmemiş kısım</small>', '<b style="font-size:19px">' + TL(left) + '</b>', left < 0 ? 'var(--red)' : '')}
  ${r('Eline geçen toplam', TL(cash + chqIn))}
  ${r('Çekler tahsil edilince geçecek', TL(chqWait))}
  </table>
  ${fark(billed, t)}
  <p style="margin-top:10px"${ix('ana')}>Tahsilattaki tüm ödemeler ${esc(HALCI())} ödemesi sayılır.</p></div></section>`;
}
/* Faturaların toplamı ile hasat tablosunun neti neden farklı: faturadaki başka ürün (tabloya girmez) ve faturası henüz gelmemiş hasat, rakamıyla gösterilir */
/* Tablodaki satırlar: şimdiki ürüne uyanlar ve ürün adı değişmeden önce hasada girmiş olanlar */
function tabloSatir(i) {
  const H = id => S.harvests.find(h => h.id === id), L = i.lines || [], h = i.added && H(i.added), ayni = (a, b) => a.item === b.item && Number(a.qty) === Number(b.qty) && Number(a.price) === Number(b.price);
  return L.filter((l, k) => isUrun(l) || (i.links || []).some(x => x.line === k && x.harvestIds.some(H)) || (h && (Array.isArray(i.addedLines) ? i.addedLines.includes(k) : (h.lines || []).some(x => ayni(x, l)))));
}
function otherShare(i) {
  const ur = tabloSatir(i), all = (i.lines || []).length;
  if (!ur.length) return Number(i.payable) || 0;
  if (ur.length === all) return 0;
  return r2((Number(i.payable) || 0) - payShare(sum(ur, l => Number(l.amount)), i));
}
function fark(billed, t) {
  const inv = S.invoices.filter(inSeason), other = r2(sum(inv, otherShare)), wait = t.h.filter(h => !invOf(h.id) && !h.invoiceNo), waitNet = r2(sum(wait, h => h.net));
  const acik = inv.map(i => ({i, ks: acikSatir(i)})).filter(x => x.ks.length), acikNt = r2(sum(acik, x => acikNet(x.i, x.ks)));
  const rest = r2(t.net - (billed - other - acikNt) - waitNet), U = esc((URUN() || 'ürün').toLocaleLowerCase('tr-TR'));
  const difference = r2(billed - t.net);
  if (difference === 0) return `<p style="margin-top:10px">Hasat tablosundaki net satış (${TL(t.net)}) faturalarla aynı.</p>`;
  const r = (a, b) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`;
  return `<p style="margin-top:12px;font-weight:700">Hasat tablosuyla fark</p><table>
  ${r('Faturaların toplamı (net)', TL(billed))}
  ${other >= .01 ? r(`Faturalardaki ${U} dışı ürün payı<br><small>Tabloya ve sezon toplamlarına girmez</small>`, '−' + TL(other)) : ''}
  ${acikNt >= .01 ? r(`Tabloya bağlanmamış ${acik.length} fatura<br><small>Hasat sayfasında cevap bekliyor ya da hasadı silinmiş</small>`, '−' + TL(acikNt)) : ''}
  ${waitNet >= .01 ? r(`Faturası henüz gelmemiş ${wait.length} hasat`, '+' + TL(waitNet)) : ''}
  ${rest !== 0 ? r('Açıklanamayan fark<br><small>Elle girilen tutarları kontrol et</small>', (rest > 0 ? '+' : '−') + TL(Math.abs(rest))) : ''}
  ${r('<b>Hasat tablosundaki net satış</b>', '<b>' + TL(t.net) + '</b>')}
  </table><p style="margin-top:6px"${ix('ana')}>Yukarıdaki "Kalan borç" gelen faturalara göredir${other >= .01 ? ` (${U} dışı ürünün parası dahil)` : ''}. Hasat sayfasındaki "Kalan alacak" hasat tablosuna göredir. Aradaki fark ${TL(Math.abs(difference))}.</p>`;
}
function dueText(x) {
  if (!x.due) return {t: 'Vade tarihi girilmemiş', c: 'var(--mut)'};
  const n = dayDiff(x.due);
  if (n < 0) return {t: 'Vadesi ' + (-n) + ' gün geçti', c: 'var(--red)'};
  if (n === 0) return {t: 'Vadesi bugün', c: 'var(--red)'};
  return {t: n + ' gün kaldı', c: n <= 7 ? 'var(--warn)' : 'var(--gt)'};
}
/* Bekleyen çekler bütün sezonlardan gelir: yeni sezona geçince eski sezonda alınmış çekin uyarısı kaybolmaz */
const waiting = () => S.payments.filter(x => x.type === 'cheque' && x.status === 'pending').sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
const otherSeason = x => x.season && x.season !== S.active ? ' · ' + esc((S.seasons.find(s => s.id === x.season) || {}).name || 'eski sezon') : '';
function dueCard() {
  const w = waiting(); if (!w.length) return '';
  return `<section class="card"><div class="hd"><h3>Çek vadeleri</h3><span>${w.length} bekleyen · ${TL(sum(w, x => x.amount), 0)}</span></div><ul class="list">${w.map(x => { const d = dueText(x);
    return `<li><div class="lm"><b class="tut">${TL(x.amount, 0)}</b><span><span style="color:${d.c};font-weight:700">${d.t}</span>${x.due ? ' · ' + fd(x.due) : ''}<br>${[x.party, x.bank, x.no && 'no ' + x.no].filter(Boolean).map(esc).join(' · ')}${otherSeason(x)}</span></div><button class="sec" style="min-height:44px;font-size:14px" data-collect="${esc(x.id)}">Tahsil edildi</button></li>`; }).join('')}</ul></section>`;
}
function dueBanner() {
  const w = waiting().filter(x => x.due && dayDiff(x.due) <= 7); if (!w.length) return '';
  if (w.length > 1) return `<a href="#tahsilat" class="alert cekler"><b>${w.length} çekin vadesi geldi ya da yaklaşıyor · ${TL(sum(w, x => x.amount), 0)}</b>${w.slice(0, 2).map(x => { const d = dueText(x); return `<span class="cs"><span>${TL(x.amount, 0)}${x.party ? ' · ' + esc(x.party) : ''}${otherSeason(x)}</span><span style="color:${dayDiff(x.due) <= 0 ? 'var(--red)' : 'inherit'};font-weight:700">${d.t}</span></span>`; }).join('')}<span class="cs">${w.length > 2 ? `ve ${w.length - 2} çek daha · ` : ''}Tahsilat sayfasını aç →</span></a>`;
  return w.map(x => { const d = dueText(x); return `<a href="#tahsilat" class="alert" style="display:block;text-decoration:none;color:inherit"><b>${TL(x.amount, 0)} çek · ${d.t}</b>Vade ${fd(x.due)} · ${esc(x.party || '')}${otherSeason(x)}. Tahsil ettiysen Tahsilat sayfasından işaretle.</a>`; }).join('');
}

/* ---------- Ayrı tutulan ikinci alıcı: ayrı sayfa, hiçbir hesaba katılmaz ---------- */
let ayri = [], ayriDb = [];
function ayriSet(list) { if (list) ayriDb = list; const ek = [...(S.ayriKayit || []), ...(S.ornekAyri || [])]; ayri = [...ayriDb, ...ek.filter((x, k) => x && x.no && !ayriDb.some(y => sameInv(y, x)) && ek.findIndex(y => sameInv(y, x)) === k)]; }
const recVkn = x => String(x && (x.vkn || x.partyVkn || x.toVkn || x.linkVkn) || '').replace(/\D/g, '');
const recName = x => norm(x && (x.seller || x.party || x.toName || x.linkName) || '');
function activeAyriInv(x) {
  if (ST().ornek && (S.ornekAyri || []).includes(x)) return true;
  const av = VKN('ayriVkn'), xv = recVkn(x), an = norm(AYRI()), xn = recName(x);
  if (av && xv) return av === xv;
  if (xv && av && av !== xv) return false;
  if (an && xn) return an === xn;
  return false; // Kimliği belirsiz fatura korunur, aktif bir alıcının hesabına yazılmaz.
}
const activeAyri = () => ayri.filter(activeAyriInv);
const activeTpay = () => TP().filter(x => {
  if (x.partyVkn && VKN('ayriVkn')) return String(x.partyVkn).replace(/\D/g, '') === VKN('ayriVkn');
  if (x.party && AYRI()) return norm(x.party) === norm(AYRI());
  return false;
});
function shipmentIsCurrent(s) {
  if (!s || s.to !== 'ayri') return true;
  if ((s.toVkn || s.linkVkn) && VKN('ayriVkn')) return String(s.toVkn || s.linkVkn).replace(/\D/g, '') === VKN('ayriVkn');
  if ((s.toName || s.linkName) && AYRI()) return norm(s.toName || s.linkName) === norm(AYRI());
  if (s.no) { const found = ayri.filter(i => String(i.no) === String(s.no)); if (found.length === 1) return activeAyriInv(found[0]); }
  return true; // Kimliği olmayan eski bekleyen kasa kullanıcıya seçtirilebilir, otomatik bağlanmaz.
}
/* ---------- Fatura hesap kontrolü (faturaya dokunmaz, sadece kontrol eder) ---------- */
const KURAL = 'her satırın kg × fiyatı, brüt, oranı yazan her kesinti ve net tek tek hesaplandı';
const BASE = {HKSKOMISYONKDV: 'HKSKOMISYON', HKSDIGERKDV: 'HKSDIGERMASRAFLAR'};
function checkInv(i, kind) {
  const P = [], g = Number(i.gross), bad = d => Math.abs(d) > .05, got = {};
  (i.lines || []).forEach(l => { const e = r2(Number(l.qty) * Number(l.price)); if (bad(Number(l.amount) - e)) P.push(`${esc(l.item)} satırı: ${num(Number(l.qty), 1)} kg × ${TL(Number(l.price))} = ${TL(e)} olmalı, faturada ${TL(Number(l.amount))} yazıyor`); });
  const ls = r2(sum(i.lines || [], l => Number(l.amount))); if (bad(ls - g)) P.push(`Brüt ${TL(g)} yazıyor, satırların toplamı ${TL(ls)}`);
  const L = i.lines || [], DD = i.deductions || [];
  DD.forEach(d => got[d.reason] = r2((got[d.reason] || 0) + Number(d.amount)));
  DD.forEach(d => {
    const rt = Number(d.rate), base = BASE[d.reason] ? got[BASE[d.reason]] : g; if (!(rt > 0) || base == null) return;
    const e = r2(base * rt / 100), df = r2(Number(d.amount) - e);
    if (bad(df)) P.push(`${esc(DED[d.reason] || d.reason)} %${num(rt, 0)}: ${TL(e)} olmalı, ${TL(Number(d.amount))} kesilmiş · <b>${TL(Math.abs(df))} ${df > 0 ? 'fazla' : 'eksik'}</b>`);
  });
  const pay = r2(g - sum(DD, d => Number(d.amount))); if (bad(pay - Number(i.payable))) P.push(`Net ${TL(pay)} olmalı, faturada ${TL(Number(i.payable))} yazıyor`);
  if (kind === 'ana' || kind === 'ayri') P.push(...usualDed(i, kind === 'ana' ? S.invoices : ayri));
  return P;
}
/* Faturada, aynı alıcının diğer faturalarında olmayan bir kesinti ya da alışılmışın dışında bir tutar var mı.
   Her kesinti iki ölçüyle karşılaştırılır: brütün yüzdesi ve kap başına tutar; diğer faturalarda hangisi sabitse o kullanılır. */
const KAP = i => { const n = (i.notes || []).map(x => String(x).match(/Toplam Kap\s*:\s*([\d.,]+)/)).find(Boolean); return n ? parse(n[1]) : 0; };
/* Kasa eşleştirmede kap sayısına ancak gerçek kasa sayısı gibi duruyorsa güvenilir. ADL'nin faturalarında "Toplam Kap" çoğu zaman 1 ya da 2'dir
   (920 kg için 1 kap); bu kasa sayısı değildir. Kasa başına 40 kg'dan (ya da kayıtlardaki kasa ortalamasının iki katından, hangisi büyükse) fazla düşüyorsa kap sayısı bilinmiyor sayılır; 50 kg'lık çuvalla çalışanda sınır kendi ortalamasına göre yükselir. */
const KASA = i => { const k = KAP(i), kg = sum(i.lines || [], x => x.qty); return k > 0 && (!(kg > 0) || kg / k <= Math.max(40, 2 * kgKasaOf(S.harvests))) ? k : 0; };
/* Kesinti sayımları liste başına bir kez hazırlanır; her fatura için bütün faturalar yeniden taranmaz. */
let dedMemo = new Map();
function dedSay(list) {
  const m = dedMemo.get(list); if (m && m.n === list.length) return m;
  const x = {n: list.length, by: new Map(), nos: new Map()}, inc = (c, v) => c.set(v, (c.get(v) || 0) + 1);
  list.forEach(f => { if (!f || !(Number(f.gross) > 0) || !Array.isArray(f.deductions)) return;
    const kap = KAP(f), rows = f.deductions.map(d => ({r: d.reason, p: r2(Number(d.amount) / Number(f.gross) * 100), k: kap > 0 ? r2(Number(d.amount) / kap) : null}));
    if (!x.nos.has(f.no)) x.nos.set(f.no, []); x.nos.get(f.no).push(rows); x.top = (x.top || 0) + 1;
    rows.forEach(y => { if (!x.by.has(y.r)) x.by.set(y.r, {p: new Map(), k: new Map(), np: 0, nk: 0}); const e = x.by.get(y.r); inc(e.p, y.p); e.np++; if (y.k !== null) { inc(e.k, y.k); e.nk++; } }); });
  if (!dedMemo.size) Promise.resolve().then(() => { dedMemo = new Map(); });
  dedMemo.set(list, x); return x;
}
function usualDed(i, list) {
  const x = dedSay(list), own = x.nos.get(i.no) || [], P = [], g = Number(i.gross), k = KAP(i);
  if ((x.top || 0) - own.length < 3 || !(g > 0)) return P;
  /* Faturanın kendisi (aynı numara) sayımdan çıkarılır; en sık görülen değer ve payı bulunur */
  const mode = (c, n, mine) => { const eks = new Map(); mine.forEach(v => eks.set(v, (eks.get(v) || 0) + 1)); let u = null, best = 0; c.forEach((q, v) => { const t = q - (eks.get(v) || 0); if (t > best) { best = t; u = v; } }); return u === null ? null : {u, f: best / n}; };
  (i.deductions || []).forEach(d => {
    const nm = esc(DED[d.reason] || d.reason), a = Number(d.amount), e0 = x.by.get(d.reason), mine = own.flat().filter(y => y.r === d.reason), mk = mine.filter(y => y.k !== null);
    const np = e0 ? e0.np - mine.length : 0, nk = e0 ? e0.nk - mk.length : 0;
    if (!np) { P.push(`<b>Yeni kesinti: ${nm} ${TL(a)}</b> · diğer faturalarda bu kesinti yok`); return; }
    const pg = mode(e0.p, np, mine.map(y => y.p)), pk = k > 0 && nk >= 3 ? mode(e0.k, nk, mk.map(y => y.k)) : null;
    const byKap = pk && pk.f > pg.f, m = byKap ? pk : pg; if (m.f < .6) return;
    const e = r2(byKap ? k * m.u : g * m.u / 100);
    if (Math.abs(a - e) > 1) P.push(`${nm} ${TL(a)} kesilmiş; diğer faturalardaki gibi (${byKap ? 'kap başına ' + TL(m.u) + ' × ' + num(k, 0) + ' kap' : '%' + num(m.u)}) ${TL(e)} olmalıydı · <b>${TL(Math.abs(a - e))} ${a > e ? 'fazla' : 'eksik'}</b>`);
  });
  return P;
}
const chkList = (list, kind) => list.map(i => ({i, p: checkInv(i, kind)})).filter(x => x.p.length);
const SEEN = () => Array.isArray(ST().chkSeen) ? ST().chkSeen : (ST().chkSeen = []);
/* Eski sürümler uyarıyı yalnız fatura numarasıyla kapatırdı; o kayıtlar da geçerli sayılır. */
const seenInv = i => SEEN().includes(invKey(i)) || SEEN().includes(i.no);
const unseen = (list, kind) => chkList(list, kind).filter(x => !seenInv(x.i));
function chkCard(list, kind) {
  if (!list.length) return '';
  const bad = unseen(list, kind), old = chkList(list, kind).length - bad.length;
  return `<section class="card"><div class="hd"><h3>Kesinti kontrolü</h3><span style="color:${bad.length ? 'var(--red)' : 'var(--gt)'};font-weight:700">${bad.length ? bad.length + ' faturada fark' : old ? '✓ Kontrol edildi' : '✓ Hepsi doğru'}</span></div>
  <p class="sub" style="color:var(--mut);margin:6px 0 0">${list.length} faturada ${KURAL}.${old ? ` Daha önce gördüğün ${old} fark listede "kesinti farkı" diye işaretli; faturaya dokununca açılır.` : ''}</p>
  ${bad.length ? `<ul class="list" style="margin-top:8px">${bad.map(x => `<li><button class="it" data-chk="${kind}:${esc(invKey(x.i))}">${dtile(x.i.date)}<div class="lm"><b style="color:var(--red)">${esc(x.i.no)}</b><span>${x.p.join('<br>')}</span></div></button><button class="sec" style="min-height:44px;font-size:14px" data-chkok="${esc(invKey(x.i))}">Tamam</button></li>`).join('')}</ul>` : ''}</section>`;
}
/* "ayriEksik" yalnızca o anki yedeğin işaretidir; kayıtlara girmez. Eski bir yedekten kayda geçmişse burada atılır, Drive yedeğini durdurmaz. */
const fullBackup = () => { const {ayriEksik, ...rest} = S; return JSON.stringify({...rest, ayriFaturalar: ayriDb, ...(ayriErr && !tReady ? {ayriEksik: true} : {})}, null, 1); };
/* Android'de Chrome .json dosyasını paylaşamaz; aynı içerik .txt olarak paylaşılır. İkisi de "Yedekten geri yükle" ile açılır. */
async function yedekVer(ad, js) {
  if (!await dlGet()) try {
    const f = new File([js], ad + '.json', {type: 'application/json'}), t = new File([js], ad + '.txt', {type: 'text/plain'});
    if (navigator.canShare && !navigator.canShare({files: [f]}) && navigator.canShare({files: [t]})) { await navigator.share({files: [t], title: ad}); return true; }
  } catch (e) { if (e && e.name === 'AbortError') { toast('Yedek gönderilmedi'); return false; } }
  return deliver(ad + '.json', js, 'application/json');
}
/* Yedek tarihi ancak dosya gerçekten kaydedilince/paylaşılınca güncellenir; iptal edilirse değişmez */
async function exportBackup() {
  if (db && (!tReady || ayriErr)) { toast('Diğer alıcının faturaları henüz doğrulanmadı. Eksik JSON yedeği alınmadı.'); return; }
  if (db && !ready && !conflict && !pendingCloud) { toast('Bulut kayıtları henüz doğrulanmadı. Yükleme tamamlanınca yeniden deneyin.'); return; }
  const x = new Date();
  if (!await yedekVer(`sera-hasat-takip-yedek-${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`, fullBackup())) return;
  const tamam = () => { ST().lastExport = today(); if (save('Telefona yedek alındı')) keepRender(); };
  if (!indiBelirsiz) return tamam();
  confirmDlg('Yedek dosyası indi mi?', 'İndirilenler klasörüne bak. Dosya oradaysa onayla; değilse "Vazgeç"e basıp yeniden dene.', 'Evet, indi', tamam);
}
/* ---------- Google Drive: her gün bir kopya "Sera Hasat Takip Yedekleri" klasörüne ---------- */
const GD = 'Google Drive', GD_DIR = 'Sera Hasat Takip Yedekleri', FOLDER = 'application/vnd.google-apps.folder';
let gdBusy = false, ayriErr = false;
/* Drive'a gidecek yedek: bütün kayıtlar yüklenmeden hazırlanmaz, gönderilmeden önce içeriği kontrol edilir */
const driveReady = () => !db || (ready && tReady && !ayriErr);
function verifiedBackup() {
  if (!driveReady()) return null;
  const js = fullBackup(); let o; try { o = JSON.parse(js); } catch (e) { return null; }
  const a = Array.isArray(o.ayriFaturalar) ? o.ayriFaturalar : [];
  const current = {...S}; delete current.ayriEksik;
  if (!validState(o) || o.ayriEksik || CNT(o) !== CNT(S) || canonical(a) !== canonical(ayriDb) || canonical({...o, ayriFaturalar: undefined}) !== canonical({...current, ayriFaturalar: undefined})) return null;
  return js;
}
const gdPay = r => { let p = r && r.payload; if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { p = null; } } return p || {}; };
function gdMsg(e) {
  const c = e && e.code;
  if (c === 'needs_reauth') return 'Drive bağlantısı yenilenmeli: claude.ai → Ayarlar → Bağlayıcılar';
  if (c === 'server_not_connected' || c === 'selection_required') return 'Google Drive bağlı değil: claude.ai → Ayarlar → Bağlayıcılar';
  if (c === 'approval_required' || c === 'not_in_manifest' || c === 'consent_required') return 'Drive izni verilmedi; Menü → Drive\'a yedekle ile tekrar dene';
  if (c === 'blocked_by_policy') return 'Google Drive bu hesapta kapalı';
  return 'Drive\'a yedeklenemedi (' + (c || 'hata') + '); yarın yeniden denenecek';
}
async function gdFolder(mcp, fresh) {
  if (!fresh && ST().driveFolder) return ST().driveFolder;
  const q = "title = '" + GD_DIR + "' and mimeType = '" + FOLDER + "' and trashed = false and owner = 'me'";
  const f = (gdPay(await mcp.callTool(GD, 'search_files', {query: q, excludeContentSnippets: true}, {cache: false})).files || [])[0];
  const id = f ? f.id : gdPay(await mcp.callTool(GD, 'create_file', {title: GD_DIR, contentMimeType: FOLDER}, {cache: false})).id;
  if (!id) throw {code: 'klasör'};
  ST().driveFolder = id; return id;
}
async function driveBackup(manual) {
  if (DEMO || gdBusy || !CNT(S)) return;
  if (ayriErr) {
    const warning = 'Diğer alıcının faturaları doğrulanamadı. Drive yedeği alınmadı. Bağlantıyı kontrol edip tekrar deneyin.';
    if (manual) toast(warning); else status(warning);
    return;
  }
  if (!driveReady()) { if (manual) toast('Kayıtlar hâlâ yükleniyor; birkaç saniye sonra tekrar dene'); else setTimeout(() => driveBackup(false), 15000); return; }
  if (!manual && (ST().ornek || ST().lastDrive === today())) return;
  const js = verifiedBackup(); if (!js) { if (manual) toast('Yedek doğrulanamadı; Drive\'a gönderilmedi. Biraz sonra tekrar dene'); return; }
  let mcp = null; if (hasClaude) try { mcp = await window.claude.use('mcp'); } catch (e) {}
  if (!mcp) { if (KOPRU()) return kopruDrive(manual); if (manual) toast('Drive yedeği için Gmail köprüsünü kur: Menü → Ayarlar → E-fatura'); return; }
  gdBusy = true; if (manual) toast('Drive\'a yedekleniyor…');
  const x = new Date(), name = `SeraHasatTakip-uygulama-${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}-${pad(x.getHours())}${pad(x.getMinutes())}.json`;
  const up = async fresh => gdPay(await mcp.callTool(GD, 'create_file', {title: name, parentId: await gdFolder(mcp, fresh), textContent: js, contentMimeType: 'application/json', disableConversionToGoogleType: true}, {cache: false}));
  try {
    let f; try { f = await up(false); } catch (e) { if (!ST().driveFolder || /approval|consent|not_in_manifest|policy|reauth|not_connected|selection/.test(e && e.code || '')) throw e; f = await up(true); }
    if (!f || !f.id) throw {code: 'dosya oluşmadı'};
    ST().lastDrive = today(); ST().driveFails = 0;
    let xl = false, xlTried = false; const lx = ST().lastDriveXl;
    if (manual || !lx || -dayDiff(lx) >= 7) { xlTried = true;
      try { const b = new Uint8Array(await buildXlsx().arrayBuffer()); let bin = ''; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
        const xf = gdPay(await mcp.callTool(GD, 'create_file', {title: name.replace('-uygulama-', '-tablo-').replace(/\.json$/, '.xlsx'), parentId: ST().driveFolder, base64Content: btoa(bin), contentMimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', disableConversionToGoogleType: true}, {cache: false}));
        if (xf && xf.id) { ST().lastDriveXl = today(); xl = true; } } catch (e) {}
    }
    const saved = save('Google Drive\'a yedeklendi'); soft();
    const result = 'JSON yedeği Google Drive\'a alındı' + (xl ? ' · Excel tablosu da alındı' : xlTried ? ' · Excel tablosu alınamadı' : '');
    toast(result + (saved ? ' · ' + GD_DIR : ' · Yedek tarihi bu cihaza kaydedilemedi'));
  } catch (e) { ST().driveFails = (ST().driveFails || 0) + 1; if (manual) toast(gdMsg(e)); else status(gdMsg(e)); }
  gdBusy = false;
}
/* Claude olmadan: yedeği kişinin kendi Google hesabındaki köprüye gönderir, köprü Drive'a yazar */
async function kopruDrive(manual) {
  if (!manual && navigator.onLine === false) return;
  const js = verifiedBackup(); if (!js) { if (manual) toast('Yedek doğrulanamadı; Drive\'a gönderilmedi. Biraz sonra tekrar dene'); return; }
  gdBusy = true; if (manual) toast('Drive\'a yedekleniyor…');
  const x = new Date(), ad = `SeraHasatTakip-uygulama-${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}-${pad(x.getHours())}${pad(x.getMinutes())}.json`;
  const lx = ST().lastDriveXl, body = {anahtar: ST().kopruAnahtar || '', islem: 'yedek', ad, json: js};
  let xlTried = false;
  if (manual || !lx || -dayDiff(lx) >= 7) { xlTried = true;
    try { const b = new Uint8Array(await buildXlsx().arrayBuffer()); let bin = ''; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      body.xlsx = btoa(bin); body.xlsxAd = ad.replace('-uygulama-', '-tablo-').replace(/\.json$/, '.xlsx'); } catch (e) {}
  }
  let m = '';
  try {
    const r = await fetch(KOPRU(), {method: 'POST', body: JSON.stringify(body), redirect: 'follow'});
    if (!r.ok) throw 'ag';
    let j; try { j = await r.json(); } catch (e) { throw 'eski'; }
    if (j && j.hata === 'anahtar') throw 'anahtar';
    if (!j || !j.tamam) throw 'eski';
    ST().lastDrive = today(); ST().driveFails = 0; const xl = body.xlsx && j.excel === true, xlUnknown = body.xlsx && j.excel == null; if (xl) ST().lastDriveXl = today();
    const saved = save('Google Drive\'a yedeklendi'); soft();
    const result = 'JSON yedeği Google Drive\'a alındı' + (xl ? ' · Excel tablosu da alındı' : xlUnknown ? ' · Mevcut köprü Excel sonucunu ayrı bildirmiyor. Drive klasörünü kontrol edin.' : xlTried ? ' · Excel tablosu alınamadı' : '') + ': ' + GD_DIR;
    if (!saved || manual) toast(result + (saved ? '' : ' · Yedek tarihi bu cihaza kaydedilemedi'));
    else status(result);
  } catch (e) {
    ST().driveFails = (ST().driveFails || 0) + 1;
    m = e === 'anahtar' ? 'Drive yedeği alınamadı: köprü anahtarı tutmuyor (Ayarlar → Köprü anahtarı)' : e === 'eski' ? 'Drive yedeği için köprü kodunu güncelle: Ayarlar → Köprü kodunu kopyala, Google\'da yapıştırıp yeni sürüm olarak dağıt' : 'Drive yedeği alınamadı: internet bağlantısını kontrol et';
    if (manual) toast(m); else status(m);
  }
  gdBusy = false;
}
function bkBanner() {
  let snz = 0; try { snz = Number(localStorage.getItem('seraTakip.bkSnooze')) || 0; } catch (e) {}
  const n = yedekYas(), top = CNT(S);
  if (DEMO || !top || ST().ornek || (n !== null && n < 7) || Date.now() < snz) return '';
  const btn = (a, b) => `<div style="display:flex;gap:8px;margin-top:10px"><button class="pri" style="flex:1;min-height:48px" data-act="export">${a}</button><button class="sec" style="min-height:48px" data-act="snooze">${b}</button></div>`;
  if (db) return `<div class="alert" style="background:var(--g2);color:inherit"><b>Telefona da yedek al</b>${n === null ? 'Kayıtlar bulutta ve her gün otomatik yedekleniyor. Ek güvence için haftada bir telefona da bir kopya al.' : 'Son telefon yedeği ' + n + ' gün önce alındı.'}${btn('Yedek al', 'Sonra')}</div>`;
  const acil = top >= 5 && (n === null || n >= 21), yeni = yedeksiz(), gd = ST().lastDrive ? -dayDiff(ST().lastDrive) : null;
  return `<div class="alert" id="yedek"${acil ? '' : ' style="background:var(--g2);color:inherit"'}><b>${n === null ? 'Hiç yedeğin yok' : 'Son yedek ' + n + ' gün önce'}</b>${n === null ? num(top, 0) + ' kaydın sadece bu telefonda. Telefon kaybolur ya da bozulursa geri gelmez.' : yeni ? 'O günden sonra eklediğin ' + num(yeni, 0) + ' kayıt sadece bu telefonda.' : 'Haftada bir yenilemek iyi olur.'}${KOPRU() && (gd === null || gd >= 7) ? ` <b style="display:inline;font-size:inherit">Google Drive yedeği ${gd === null ? 'henüz alınmadı' : gd + ' gündür alınamıyor'}.</b>` : ''}<br>${yedekNot()}${btn('Yedeği gönder', 'Sonra')}</div>`;
}
const yedekYas = () => [ST().lastExport, ST().lastDrive].filter(Boolean).map(x => -dayDiff(x)).sort((a, b) => a - b)[0] ?? null;
/* Son yedekten sonra eklenen kayıtlar (yedek gününün kendisi sayılmaz) */
const yedeksiz = () => { const g = [ST().lastExport, ST().lastDrive].filter(Boolean).sort().pop() || ''; return ['harvests', 'expenses', 'payments'].reduce((n, k) => n + (S[k] || []).filter(x => String(x.created || '').slice(0, 10) > g).length, 0); };
const yedekNot = () => 'WhatsApp\'ta kendine gönder ya da Dosyalar\'a kaydet.' + (KOPRU() ? ' İçinde Gmail köprünün anahtarı da var, başkasına verme.' : ' İçinde bütün kayıtların var, başkasına verme.');
function chkBanner() {
  const bad = [...unseen(S.invoices.filter(inSeason), 'ana').map(x => ({...x, k: 'ana'})), ...unseen(activeAyri(), 'ayri').map(x => ({...x, k: 'ayri'}))]; if (!bad.length) return '';
  return bad.map(x => `<div class="alert" style="display:flex;gap:10px;align-items:center"><button style="flex:1;text-align:left;font:inherit;font-size:15px;color:inherit;background:none;border:0;padding:0;cursor:pointer" data-chk="${x.k}:${esc(invKey(x.i))}"><b style="display:block">${esc(x.k === 'ana' ? HALCI() : AYRI())} faturasında kesinti farkı · ${esc(x.i.no)}</b>${x.p.join(' · ')}</button><button class="sec" style="min-height:44px;font-size:14px;flex:none" data-chkok="${esc(invKey(x.i))}">Tamam</button></div>`).join('');
}
function tDetail(key) { const i = activeAyri().find(x => invKey(x) === key); if (i) invDlg(i, 'ayri'); }
function invDlg(i, kind) {
  const P = checkInv(i, kind);
  const lr = (a, b) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`;
  dialog(`<div class="card det"><h3>Fatura ${esc(i.no)}</h3><div class="inv" style="border:0"><p>${esc(i.seller)} · ${fd(i.date)}${i.time ? ' ' + esc(String(i.time).slice(0, 5)) : ''}</p><table>
  ${(i.lines || []).map(l => lr(esc(l.item) + '<br><small>' + esc(num(Number(l.qty), 1)) + ' kg × ' + TL(Number(l.price)) + (l.kunye ? ' · künye ' + esc(l.kunye) : '') + '</small>', TL(Number(l.amount)))).join('')}
  ${lr('<b>Brüt</b>', '<b>' + TL(Number(i.gross)) + '</b>')}${(i.deductions || []).map(d => lr(esc(DED[d.reason] || d.reason) + (d.rate ? ' %' + esc(num(Number(d.rate), 0)) : ''), '−' + TL(Number(d.amount)))).join('')}
  ${lr('<b>Net (ödenecek)</b>', '<b>' + TL(Number(i.payable)) + '</b>')}</table>
  <div class="${P.length ? 'alert' : ''}" style="margin-top:10px${P.length ? '' : ';color:var(--gt);font-weight:700'}">${P.length ? '<b>Kesinti farkı</b>' + P.join('<br>') : '✓ Kesintiler doğru'}</div>
  <p>${kind === 'ayri' ? 'Bu fatura hasat, tahsilat ve sezon hesaplarına katılmaz.' : 'Kontrol: ' + KURAL + '.'}</p></div><div class="dact"><button class="sec" data-close style="margin-left:auto">Kapat</button></div></div>`);
}
const TP = () => S.tpay || (S.tpay = []);
const TPT = {cash: 'Nakit', bank: 'Havale / EFT', cheque: 'Çek'};
function tpayCard(tp) {
  const l = [...tp].sort((a, b) => byDate(a, b));
  return `<form class="card" id="ft" novalidate><div class="hd"><h3>${esc(AYRI() || 'Diğer alıcı')} ödemeleri</h3><span>${l.length} ödeme · ${TL(sum(l, x => Number(x.amount)), 0)}</span></div>
  ${l.length ? `<ul class="list">${l.map(x => `<li>${dtile(x.date)}<div class="lm"><b>${TL(Number(x.amount))} · ${TPT[x.type] || esc(x.type)}</b><span>${[x.type === 'cheque' && x.due ? 'vade ' + fd(x.due) : '', x.note ? esc(x.note) : ''].filter(Boolean).join(' · ') || esc(AYRI())}</span></div><button type="button" class="sec" style="min-height:44px;font-size:14px" data-tpdel="${esc(x.id)}">Sil</button></li>`).join('')}</ul>` : '<p class="sub">Henüz ödeme girilmedi. Para aldıkça buraya yaz; kalan alacak kendiliğinden düşer.</p>'}
  <div class="row2"><div><label for="t-date">Alınan gün</label><input type="date" id="t-date" value="${today()}"></div>
  <div><label for="t-amt">Tutar (TL)</label><input id="t-amt" data-tutar inputmode="decimal" placeholder="Örn. 10.000"></div></div>
  <div class="row2"><div><label for="t-type">Nasıl</label><select id="t-type"><option value="cash">Nakit</option><option value="bank">Havale / EFT</option><option value="cheque">Çek</option></select></div>
  <div><label for="t-due">Çek vadesi</label><input type="date" id="t-due"></div></div>
  <label for="t-note">Not</label><input id="t-note" placeholder="İsteğe bağlı">
  <div class="btns"><button class="pri" type="submit" style="flex:1">Ödemeyi kaydet</button></div></form>`;
}
function submitT() {
  const date = $('#t-date').value, a = tutarOku($('#t-amt').value), type = $('#t-type').value;
  if (!date) return uyar('Tarih seçin', 't-date');
  if (kurusFazla('t-amt')) return uyar(KURUS_MSG, 't-amt');
  if (!(r2(a) > 0) || !Number.isFinite(r2(a))) return uyar('En az 1 kuruş tutarında geçerli bir ödeme girin', 't-amt');
  yeniEkle('t', TP(), {id: uid(), date, amount: r2(a), type, due: type === 'cheque' ? ($('#t-due').value || null) : null, note: $('#t-note').value.trim() || null, party: AYRI() || null, partyVkn: VKN('ayriVkn') || null, created: stamp()});
  if (!save('Ödeme kaydedildi')) return;
  ui.deneme = {};
  render(); toast(TL(r2(a)) + ' ödeme kaydedildi');
}
function vAyri() {
  if (!AYRI()) return hero('Diğer alıcı', 'Hasat hesabına katmak istemediğin ikinci bir alıcı için ayrı sayfa.') + `<section class="card"><h3>Bu sayfa kapalı</h3><p class="sub">Malının bir kısmını başka bir yere (örneğin bir kooperatife) veriyorsan ve bunu hasat toplamlarına katmak istemiyorsan, Ayarlar'dan bu alıcının adını yaz. Faturaları ve aldığın paralar burada ayrı tutulur.</p><div class="btns"><button class="pri" data-act="ayarlar">Ayarları aç</button></div></section>`;
  const l = [...activeAyri()].sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no));
  const iade = i => norm(i.type).includes('IADE'), sat = l.filter(i => !iade(i)), iadeN = l.length - sat.length, kg = sum(sat, i => sum(i.lines, x => x.qty)), net = r2(sum(sat, i => Number(i.payable))), tp = activeTpay(), got = r2(sum(tp, x => Number(x.amount))), left = r2(net - got);
  const belirsiz = ayri.filter(i => !activeAyriInv(i)).length;
  return hero(esc(AYRI()), 'Bu alıcının faturaları ve ödemeleri, faturada nasıl yazıyorsa öyle. Hasat toplamlarına ve hesaplara girmez.', 'h-ayri') +
  `<div class="stats">${stat('Toplam kazanılan (net)', TL(net), true, sat.length + ' fatura · kesintiler düşülmüş')}${stat('Toplam miktar', KG(kg), false, 'Tüm satırlar')}
  ${stat('Alınan para', TL(got), false, tp.length + ' ödeme')}${stat('Kalan alacak', TL(left), false, left < 0 ? 'Fazla ödeme alınmış' : 'Net − alınan para')}</div>
  ${belirsiz ? `<p class="note">${belirsiz} diğer alıcı faturası kimlik bilgisi bu hesaba uymadığı veya belirsiz olduğu için hesaba katılmadı; Excel ve yedekte saklanıyor.</p>` : ''}
  ${TP().length > tp.length ? `<p class="note" style="color:var(--red)">${TP().length - tp.length} ödeme, alıcının adı ya da vergi numarası şimdiki ayara uymadığı için hesaba katılmadı. Kayıtlar duruyor; Ayarlar'daki alıcı adını kontrol et.</p>` : ''}
  ${iadeN ? `<p class="note" style="color:var(--red)">${iadeN} iade faturası toplamlara katılmadı; alıcınla kontrol et.</p>` : ''}
  <p class="note" style="margin:0 2px 12px">${esc(AYRI())} faturaları ve ödemeleri ayrı tutulur; hasat tablosuna, ${esc(HALCI())} tahsilatına ve sezon toplamlarına eklenmez.</p>
  ${tpayCard(tp)}
  ${chkCard(l, 'ayri')}
  <section class="card"><div class="hd"><h3>Faturalar</h3><span>${l.length} fatura</span></div>${l.length ? `<ul class="list">${l.map(i => `<li><button class="it" data-tinv="${esc(invKey(i))}">${dtile(i.date)}<div class="lm"><b>${esc(num(sum(i.lines, x => x.qty), 1))} kg${i.lines.length > 1 ? ' · ' + i.lines.length + ' satır' : i.lines.length ? ' × ' + TL(Number(i.lines[0].price), 0) : ''}</b><span>${esc([...new Set(i.lines.map(x => String(x.item || '').toLocaleLowerCase('tr-TR')))].join(', '))} · ${esc(i.no)}${iade(i) ? ' · <b style="color:var(--red)">iade, hesaba girmez</b>' : ''}${checkInv(i, 'ayri').length ? ' · <b style="color:var(--red)">kesinti farkı</b>' : ''}</span></div><div class="lv">${TL(Number(i.payable))}</div></button></li>`).join('')}</ul>` : `<p class="note">Henüz fatura yok. ${VKN('ayriVkn') ? 'Faturalar e-postaya geldikçe buraya kendiliğinden eklenir.' : 'Ayarlar\'a bu alıcının vergi numarasını yazarsan, uygulama Claude içinde açıldığında e-faturaları buraya kendiliğinden gelir.'}</p>`}</section>`;
}

/* ---------- Excel (.xlsx) dışa aktarma ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  for (const [name, text] of files) {
    const nb = enc.encode(name), data = enc.encode(text), c = crc32(data);
    const h = [0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nb.length), ...u16(0)];
    parts.push(new Uint8Array(h), nb, data);
    cd.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += h.length + nb.length + data.length;
  }
  const cdl = cd.reduce((t, a) => t + a.length, 0);
  return new Blob([...parts, ...cd, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdl), ...u32(off), 0, 0])], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xe = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
const D = s => ({date: s});
function sheetXml(head, rows, widths) {
  const cell = (v, r, c) => { const ref = col(c) + r;
    if (v == null || v === '') return '';
    if (typeof v === 'object' && !/^\d{4}-\d{2}-\d{2}/.test(String(v.date || ''))) { if (!v.date) return ''; v = String(v.date); }
    if (typeof v === 'number' && !Number.isFinite(v)) return '';
    if (typeof v === 'object' && v.date) { const [y, m, d] = v.date.slice(0, 10).split('-').map(Number); return `<c r="${ref}" s="2"><v>${Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5)}</v></c>`; }
    if (typeof v === 'number') return `<c r="${ref}" s="${Number.isInteger(v) ? 0 : 3}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${r === 1 ? ' s="1"' : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`; };
  const all = [head, ...rows];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${all.map((row, ri) => `<row r="${ri + 1}">${row.map((v, ci) => cell(v, ri + 1, ci)).join('')}</row>`).join('')}</sheetData></worksheet>`;
}
function xlsx(sheets) {
  const f = [['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6EFEA"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]];
  sheets.forEach((s, i) => f.push([`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.head, s.rows, s.widths)]));
  return zip(f);
}
/* Miktar serbest yazılır: "12,5" ve "1.000" sayı, "2 kova" yazı olarak geçer */
const miktar = v => { const n = parse(v); return Number.isFinite(n) ? n : v || null; };
const n2 = v => v == null || v === '' ? null : Number(v);
function buildXlsx() {
  /* Excel bütün sezonları alır; her sayfanın sonunda "Sezon" sütunu var, hasattaki net toplam her sezonda sıfırdan başlar. */
  const so = id => { const k = S.seasons.findIndex(x => x.id === id); return k < 0 ? S.seasons.length : k; }, SZ = id => (S.seasons.find(x => x.id === id) || {}).name || null;
  const bySeason = (a, b, sa, sb) => so(sa) - so(sb);
  const t = {p: S.payments.slice(), e: S.expenses.slice().sort((a, b) => bySeason(a, b, a.season, b.season) || (a.date || '').localeCompare(b.date || ''))};
  const h = [...S.harvests].sort((a, b) => bySeason(a, b, a.season, b.season) || (a.date || '').localeCompare(b.date || '') || (a.created || '').localeCompare(b.created || ''));
  let run = 0, runS;
  const PT = {cash: 'Nakit / havale', cheque: 'Çek'};
  const inv = S.invoices.slice().sort((a, b) => bySeason(a, b, invSeason(a), invSeason(b)) || (a.date + a.no).localeCompare(b.date + b.no));
  const urunOnly = i => {
    const lines = tabloSatir(i);
    if (!lines.length) return null;
    if (lines.length === i.lines.length) return i;
    const gross = r2(sum(lines, l => l.amount)), f = Number(i.gross) > 0 ? gross / Number(i.gross) : 0;
    const deductions = (i.deductions || []).map(d => ({...d, amount: r2(Number(d.amount) * f)}));
    // Kesinti dökümü eksik olabilir. Net için hasat ekranıyla aynı fatura payını kullan.
    return {...i, lines, gross, deductions, payable: payShare(gross, i), note: 'Faturada başka ürün satırı da vardı (' + TL(r2(Number(i.gross) - gross)) + '), burada sadece ' + (URUN() || 'ürün').toLocaleLowerCase('tr-TR') + ' payı var'};
  };
  const invRowsX = (list, sellerCol = false) => list.flatMap(i => {
    const deductions = i.deductions || [];
    const ded = k => { const rows = deductions.filter(x => x.reason === k); return rows.length ? sum(rows, x => x.amount) : null; };
    const other = r2(sum(deductions.filter(x => !/^HKS(KOMISYON|KOMISYONKDV|GVTEVKIFAT)$/.test(x.reason)), x => x.amount));
    return (i.lines || []).map((l, k) => [D(i.date), i.no, l.item, n2(l.qty), n2(l.price), n2(l.amount), k ? null : n2(i.gross),
      k ? null : ded('HKSKOMISYON'), k ? null : ded('HKSKOMISYONKDV'), k ? null : ded('HKSGVTEVKIFAT'), k ? null : other,
      k ? null : n2(i.payable), k ? null : i.note || null, ...(sellerCol ? [i.seller || 'Belirsiz', i.vkn || 'Belirsiz', SZ(i.season) || 'Belirtilmemiş'] : [])]);
  });
  const invHead = ['Fatura tarihi', 'Fatura no', 'Ürün', 'Kg', 'Fiyat (TL/kg)', 'Satır tutarı (TL)', 'Brüt (TL)', 'Komisyon (TL)', 'Komisyon KDV (TL)', 'Stopaj (TL)', 'Diğer kesintiler (TL)', 'Net ödenecek (TL)'], invW = [14, 20, 26, 10, 14, 16, 14, 14, 16, 12, 18, 18];
  const used = new Set(), sn = n => { const b = String(n).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || 'Sayfa'; let x = b, k = 2; while (used.has(x.toLocaleLowerCase('tr-TR'))) x = b + ' ' + k++; used.add(x.toLocaleLowerCase('tr-TR')); return x; };
  const blob = xlsx([
    {name: sn((URUN() || 'Ürün') + ' Hasat'), head: ['Tarih', 'Kg', 'Fiyat (TL/kg)', 'Net tutar (TL)', 'Net toplam (TL)', 'Kime gitti', 'Sera / bölüm', 'Dönüm', 'Kg/dönüm', 'Kasa', 'Kayıt kimliği', 'Oluşturulma', 'Son güncelleme', 'Sezon'], widths: [14, 12, 18, 18, 18, 18, 16, 10, 12, 10, 38, 28, 28, 20],
      rows: h.map(x => { if (x.season !== runS) { runS = x.season; run = 0; } return [x.date ? D(x.date) : null, n2(x.kg), n2(x.price), n2(x.net), r2(run += Number(x.net) || 0), x.kime || null, x.area || null, n2(x.donum), x.donum ? r2(x.kg / x.donum) : null, n2(x.kasa), x.id, x.created, x.updated, SZ(x.season)]; })},
    {name: sn('Alınan Çekler'), head: ['Alınma tarihi', 'Ödeme türü', 'Halci / firma', 'Tutar (TL)', 'Vade tarihi', 'Durum', 'Tahsil tarihi', 'Çek numarası', 'Banka', 'Açıklama', 'Sezon'], widths: [14, 22, 24, 16, 14, 18, 14, 18, 22, 34, 20],
      rows: [...t.p].sort((a, b) => bySeason(a, b, a.season, b.season) || (a.date || '').localeCompare(b.date || '')).map(x => [x.date ? D(x.date) : null, PT[x.type] || x.type, x.party, n2(x.amount), x.due ? D(x.due) : null, x.type === 'cash' ? 'Nakit' : PST[x.status] || x.status, x.collectedOn ? D(x.collectedOn) : null, x.no, x.bank, x.note, SZ(x.season)])},
    {name: sn('Masraf Kalemleri'), head: ['Tarih', 'Kategori', 'Açıklama', 'Miktar', 'Birim', 'Tutar (TL)', 'Üretim alanı', 'Kayıt kimliği', 'Sezon'], widths: [14, 22, 40, 16, 14, 16, 24, 38, 20],
      rows: t.e.map(x => [x.date ? D(x.date) : null, x.cat, x.desc, miktar(x.qty), x.unit, n2(x.amount), x.area, x.id, SZ(x.season)])},
    {name: sn(HALCI() + ' Faturaları'), head: [...invHead, 'Not', 'Sezon'], widths: [...invW, 50, 20], rows: inv.map(urunOnly).filter(Boolean).flatMap(i => invRowsX([i]).map(r => [...r, SZ(invSeason(i))]))},
    {name: sn('Giden Kasa'), head: ['Götürülen gün', 'Kasa', 'Kime', 'Alıcı VKN', 'Fatura no', 'Not', 'Sezon'], widths: [14, 10, 24, 18, 22, 30, 20],
      rows: SH().slice().sort((a, b) => bySeason(a, b, a.season, b.season) || String(a.date || '').localeCompare(String(b.date || ''))).map(s => [s.date ? D(s.date) : null, n2(s.kasa), s.to === 'ana' ? (s.toName || HALCI()) : (s.toName || s.linkName || 'Belirsiz'), s.toVkn || s.linkVkn || 'Belirsiz', s.no || 'Fatura bekleniyor', s.note, SZ(s.season)])},
    ...(AYRI() || ayri.length || (S.tpay || []).length ? [{name: sn('Diğer alıcılar'), head: [...invHead, 'Not', 'Satıcı', 'VKN', 'Sezon'], widths: [...invW, 50, 28, 18, 20], rows: invRowsX([...ayri].sort((a, b) => bySeason(a, b, a.season, b.season) || (a.date + a.no).localeCompare(b.date + b.no)), true)},
    {name: sn('Diğer alıcı ödemeleri'), head: ['Alınan gün', 'Alıcı', 'Alıcı VKN', 'Tutar (TL)', 'Nasıl', 'Çek vadesi', 'Not', 'Sezon'], widths: [14, 24, 18, 16, 16, 14, 40, 20],
      rows: [...(S.tpay || [])].sort((a, b) => bySeason(a, b, a.season, b.season) || (a.date || '').localeCompare(b.date || '')).map(x => [x.date ? D(x.date) : null, x.party || 'Belirsiz', x.partyVkn || 'Belirsiz', n2(x.amount), TPT[x.type] || x.type, x.due ? D(x.due) : null, x.note, SZ(x.season) || 'Belirtilmemiş'])}] : [])
  ]);
  return blob;
}
async function exportXlsx() {
  try { const x = new Date(), ok = await deliverBlob(`sera-hasat-takip-${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}.xlsx`, buildXlsx());
    if (!ok) return false; return true;
  } catch (e) { toast('Excel dosyası hazırlanamadı veya indirilemedi'); return false; }
}
let dlNs, indiBelirsiz = false; /* bağlantıyla indirmede tarayıcı dosyanın kaydedildiğini bildirmez */
async function dlGet() { if (dlNs === undefined) { try { dlNs = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dlNs = null; } } return dlNs; }
setTimeout(dlGet, 0);
async function deliverBlob(name, blob) {
  indiBelirsiz = false;
  const dl = await dlGet();
  if (dl) {
    try { await dl.save({filename: name, data: blob}); toast('Dosya hazır: ' + name); return true; }
    catch (e) { const c = e && e.code;
      if (c === 'declined') { toast('İndirme iptal edildi'); return false; }
      if (c === 'rate_limited') { toast('Bir indirme penceresi zaten açık; biraz sonra tekrar dene'); return false; }
      if (c === 'host_unavailable') { toast('Bu uygulama dosya kaydedemiyor; sayfayı tarayıcıda açıp tekrar dene'); return false; }
      if (c === 'too_large') { toast('Dosya çok büyük'); return false; } }
  }
  try { const f = new File([blob], name, {type: blob.type}); if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: name}); return true; } } catch (e) { if (e.name === 'AbortError') { toast('İndirme iptal edildi'); return false; } }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); indiBelirsiz = true; return true; } catch (e) { toast('Dosya indirilemedi'); return false; }
}

/* ---------- Kayıt kontrolü: sadece bakar, hiçbir kaydı değiştirmez ---------- */
function kontrol() {
  const out = [], T = today(), once = d => -dayDiff(d), ekle = (t, d, l) => { if (l.length) out.push({t, d, l}); };
  const H = S.harvests.filter(h => h.date), sz = x => { const s = S.seasons.find(y => y.id === x.season); return s && s.id !== S.active ? ' · ' + s.name : ''; };
  const hy = h => `${fd(h.date)} · ${num(h.kg, 0)} kg${h.kasa ? ' · ' + num(h.kasa, 0) + ' kasa' : ''}${h.price ? ' · ' + TL(h.price) : ''}${sz(h)}`, hs = h => ({y: hy(h), h: h.id});
  const bagli = claimedIds(), fat = h => bagli.has(h.id) || !!h.invoiceNo, ayri = h => !!AYRI() && norm(h.kime) === norm(AYRI());
  const orta = l => { l = [...l].sort((a, b) => a - b); return l.length ? l[l.length >> 1] : 0; };
  const bek = S.invoices.filter(i => acikSatir(i).length || copteki(i)).map(i => ({y: `${fd(i.date)} · ${i.no}${sz({season: invSeason(i)})}`, tab: inSeason(i) ? 'hasat' : ''}));
  ekle('Tabloya bağlanmamış fatura', 'Hasat sayfasında cevabını bekliyor ya da hasadı silinmiş.', bek);
  /* Çift hasat: aynı gün aynı kilo ya da elle yazılanla faturadan gelen çok benzer */
  const cift = [], ciftte = new Set();
  H.forEach((a, n) => H.slice(n + 1).forEach(b => {
    if (fat(a) && fat(b)) return; const g = Math.abs(days(a.date, b.date)), f = Math.abs(a.kg - b.kg), el = fat(a) ? b : a;
    const ayni = g === 0 && f < .01, benzer = fat(a) !== fat(b) && !ayri(el) && f <= Math.max(a.kg, b.kg) * .03 && (g <= 3 || (g <= 10 && once(el.date) > 10));
    if ((ayni || benzer) && !ciftte.has(el.id)) { ciftte.add(el.id); cift.push({y: hy(el) + '  ↔  ' + hy(el === a ? b : a), h: el.id}); }
  }));
  ekle('Aynı hasat iki kez yazılmış olabilir', 'Ayrı hasatlarsa bir şey yapma. Aynıysa elle yazdığını sil.', cift);
  if (S.invoices.length >= 3) { const ilk = S.invoices.map(i => i.date).filter(Boolean).sort()[0];
    ekle('10 günü geçti, faturası gelmedi', 'Halciden faturayı sor. Faturasız sattıysan sorun yok.', H.filter(h => !fat(h) && !ayri(h) && !closedS(h.season) && !ciftte.has(h.id) && h.date >= ilk && once(h.date) > 10).map(hs));
    const no = new Map(); S.invoices.forEach(i => { const k = i.no + '|' + (i.vkn || ''); no.set(k, [...(no.get(k) || []), i]); });
    ekle('Aynı fatura iki kez kayıtlı', 'Fatura numarası aynı.', [...no.values()].filter(l => l.length > 1).map(l => ({y: `${fd(l[0].date)} · ${l[0].no}`, tab: 'hasat'})));
  }
  ekle('Giden kasanın faturası gecikti', '15 günden fazla oldu.', SH().filter(s => s.season === S.active && s.to === 'ana' && shipmentIsCurrent(s) && !s.no && once(s.date) > 15).map(s => ({y: `${fd(s.date)} · ${s.kasa ? num(s.kasa, 0) + ' kasa' : 'kasa yazılmamış'}`, tab: 'hasat'})));
  ekle('Tarihi ileride', 'Tarih yanlış yazılmış olabilir.', H.filter(h => h.date > T).map(hs));
  ekle('Tutarı yok', 'Fiyat yazılmadığı için net satışa 0 olarak giriyor.', H.filter(h => !(Number(h.net) > 0) && !(Number(h.price) > 0) && !fat(h)).map(hs));
  ekle('Net tutar, kilo × fiyattan büyük', 'Kilo, fiyat ya da tutardan biri yanlış olabilir.', H.filter(h => h.price > 0 && h.net > h.kg * h.price + 1).map(h => ({y: hy(h) + ' · net ' + TL(h.net), h: h.id})));
  /* Kasa ve fiyat: kendi kayıtlarının ortasından çok uzak olanlar */
  const ks = H.filter(h => h.kasa > 0 && h.kg > 0), ko = orta(ks.map(h => h.kg / h.kasa));
  if (ks.length >= 5) ekle('Kasa sayısı kiloya uymuyor', `Sende bir kasa genelde ${num(ko, 0)} kg geliyor.`, ks.filter(h => { const r = h.kg / h.kasa / ko; return r > 2.5 || r < .4; }).map(h => ({y: hy(h) + ' · kasası ' + num(h.kg / h.kasa, 1) + ' kg', h: h.id})));
  ekle('Fiyat o günlere göre çok farklı', 'Virgül ya da sıfır hatası olabilir.', H.filter(h => { if (!(h.price > 0) || fat(h)) return false; const y = H.filter(x => x !== h && x.price > 0 && Math.abs(days(x.date, h.date)) <= 10).map(x => Number(x.price)), o = orta(y); return y.length >= 3 && (h.price > o * 5 || h.price < o / 5); }).map(hs));
  /* Ürün adı fazla dar: atlanan satırın adı, tabloya giren bir satırın adının içinde geçiyor (SALATALIK ⊂ SALATALIK SİLÖR) */
  const sat = S.invoices.flatMap(i => (i.lines || []).map(l => ({l, i}))), gir = [...new Set(sat.filter(x => isUrun(x.l)).map(x => norm(x.l.item)))];
  const dar = [...new Set(sat.filter(x => !isUrun(x.l) && norm(x.l.item) && gir.some(g => g.includes(norm(x.l.item)))).map(x => x.l.item))];
  ekle('Ürün adı bazı satırları dışarıda bırakıyor', `Ayarlar'da ürün "${URUN()}" yazıyor. Yeni faturalarda şu satırlar tabloya girmez. Bilerek yaptıysan sorun yok.`, dar.map(x => ({y: x, ayar: 1})));
  const tek = (k, f) => { const m = new Map(); (S[k] || []).forEach(x => { const a = f(x); m.set(a, [...(m.get(a) || []), x]); }); return [...m.values()].filter(l => l.length > 1).map(l => l[0]); };
  ekle('Aynı gün aynı tutarda iki tahsilat', 'Gerçekten iki ödemeyse sorun yok.', tek('payments', x => [x.date, x.amount, x.type, x.no || '', x.due || ''].join('|')).map(x => ({y: `${fd(x.date)} · ${TL(x.amount)}${sz(x)}`, tab: 'tahsilat'})));
  ekle('Aynı masraf iki kez yazılmış olabilir', 'Gerçekten iki masrafsa sorun yok.', tek('expenses', x => [x.date, x.amount, x.cat, x.desc || ''].join('|')).map(x => ({y: `${fd(x.date)} · ${x.desc || x.cat || ''} · ${TL(x.amount)}${sz(x)}`, tab: 'masraflar'})));
  if (!db && navigator.standalone === false) out.push({t: 'Uygulama Safari sekmesinde açık', d: 'Safari uzun süre açılmayan sitelerin kayıtlarını silebilir. Önce yedeği gönder, sonra Paylaş → Ana Ekrana Ekle. Ana ekrandaki uygulama boş açılır; yedeği orada Menü → Yedekten geri yükle ile aç.', l: []});
  return out;
}
function kontrolDlg() {
  const L = kontrol(), R = [], n = yedekYas(), yed = n === null ? 'Hiç yedeğin yok.' : n === 0 ? 'Son yedek bugün alındı.' : `Son yedek ${n} gün önce alındı.`;
  const satir = x => { const k = R.push(x) - 1; return `<li style="display:flex;gap:10px;align-items:center;justify-content:space-between"><span style="flex:1;font-size:15px">${esc(x.y)}</span>${x.h || x.tab || x.ayar ? `<button class="sec" style="min-height:44px;font-size:14px;flex:none" data-kon="${k}">${x.ayar ? 'Ayarlar' : 'Göster'}</button>` : ''}</li>`; };
  dialog(`<h3>Kayıt kontrolü</h3><p class="note" style="font-size:15px">${L.length ? `<b>${L.length} konuya bakman iyi olur.</b> Hiçbir kaydın değiştirilmedi.` : `<b style="color:var(--gt)">✓ Sorun görünmüyor.</b> ${num(S.harvests.length, 0)} hasat ve ${num(S.invoices.length, 0)} faturaya bakıldı.`}</p>
  ${L.map(x => `<div class="card" style="margin:10px 0"><b>${esc(x.t)}</b><p class="sub" style="margin:4px 0 0">${esc(x.d)}</p>${x.l.length ? `<ul class="list" style="margin-top:6px">${x.l.slice(0, 8).map(satir).join('')}</ul>${x.l.length > 8 ? `<p class="sub">ve ${x.l.length - 8} tane daha</p>` : ''}` : ''}</div>`).join('')}
  <p class="note" style="font-size:15px">${yed}</p>
  <div class="btns"><button class="sec" data-close>Kapat</button><button class="pri" id="kon-yedek">Yedeği gönder</button></div>`, d => {
    d.querySelector('#kon-yedek').onclick = () => { d.remove(); exportBackup(); };
    d.querySelectorAll('[data-kon]').forEach(b => b.onclick = () => { const x = R[Number(b.dataset.kon)]; d.remove(); if (x.ayar) ayarDlg(); else if (x.h) hDetail(x.h); else { location.hash = x.tab; window.scrollTo(0, 0); } });
  });
}

/* ---------- Kurulum ve ayarlar ---------- */
function ayarAlan() {
  const s = ST(), v = k => esc(s[k] == null ? '' : s[k]);
  return `<label for="k-ad">Adın</label><input id="k-ad" autocomplete="given-name" placeholder="İsteğe bağlı · açılışta seni adınla selamlar" value="${v('ad')}">
  <label for="k-urun">Ne yetiştiriyorsun?</label><input id="k-urun" placeholder="Örn. kabak, domates, biber" value="${v('urun')}">
  <p class="note">Faturalarda bu ürünün satırları hasat tablosuna eklenir. Boş bırakırsan bütün satırlar eklenir.</p>
  <label for="k-halci">Malı verdiğin halci / komisyoncu</label><input id="k-halci" placeholder="Örn. 12 numara" value="${v('halci')}">
  <div class="row2"><div><label for="k-kes">Halci kesintisi (%)</label><input id="k-kes" inputmode="decimal" value="${s.kesinti == null ? '12,8' : esc(plain(s.kesinti))}"></div>
  <div><label for="k-don">Sera alanı (dönüm)</label><input id="k-don" inputmode="decimal" placeholder="İsteğe bağlı" value="${s.donum ? esc(plain(s.donum)) : ''}"></div></div>
  <p class="note">Kesinti, faturada brütten düşülenlerin toplam oranıdır (komisyon, KDV, stopaj…). Bilmiyorsan 12,8 ile başla, ilk faturan gelince düzeltirsin. Yeni hasatların net tutarı bu orana göre hesaplanır; eski kayıtlar değişmez.</p>
  <label for="k-area">Sera / bölüm adı</label><input id="k-area" placeholder="İsteğe bağlı, örn. 1. sera" value="${v('area')}">
  <details${s.halciVkn || s.ayri || s.gmailFrom || s.kopru ? ' open' : ''}><summary>E-fatura ve ikinci alıcı (isteğe bağlı)</summary>
  <label for="k-hvkn">Halcinin vergi numarası</label><input id="k-hvkn" inputmode="numeric" placeholder="10 haneli vergi numarası" value="${v('halciVkn')}">
  <p class="note">Bu numarayla gelen e-faturalar Gmail'den okunup hasat tablosuna eklenir (Claude içinde ya da aşağıdaki Gmail köprüsüyle).</p>
  <label for="k-gfrom">Faturayı gönderen e-posta adresi</label><input id="k-gfrom" type="email" inputmode="email" autocapitalize="off" placeholder="İsteğe bağlı, örn. fatura@firma.com" value="${v('gmailFrom')}">
  <div class="row2"><div><label for="k-gkonu">Konuda geçen kelime</label><input id="k-gkonu" placeholder="İsteğe bağlı" value="${v('gmailKonu')}"></div>
  <div><label for="k-ggun">Kaç gün geriye</label><input id="k-ggun" inputmode="numeric" placeholder="14" value="${v('gmailGun')}"></div></div>
  <p class="note">Gmail'de sadece bu adresten gelen, konusunda bu kelime geçen e-postalara bakılır. Boş bırakırsan son günlerin XML ekli bütün e-postalarına bakılır. Birden çok adresi virgülle ayırabilirsin.</p>
  <label for="k-ayri">Ayrı tutulacak ikinci alıcı</label><input id="k-ayri" placeholder="Örn. bir kooperatif" value="${v('ayri')}">
  <label for="k-avkn">İkinci alıcının vergi numarası</label><input id="k-avkn" inputmode="numeric" placeholder="İsteğe bağlı" value="${v('ayriVkn')}">
  <p class="note">İkinci alıcının faturaları ve ondan aldığın paralar ayrı bir sayfada tutulur; hasat toplamlarına katılmaz.</p>
  <label for="k-kopru">Gmail köprüsü adresi</label><input id="k-kopru" type="url" inputmode="url" autocapitalize="off" placeholder="https://script.google.com/macros/s/…/exec" value="${v('kopru')}">
  <label for="k-kanahtar">Köprü anahtarı</label><input id="k-kanahtar" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Kod kopyalanınca kendiliğinden oluşur" value="${v('kopruAnahtar')}">
  <p class="note">Köprüyü ikinci bir telefonda da kullanacaksan bu anahtarı oraya da aynen yaz. Boş bırakırsan mevcut anahtar silinmez.</p>
  <div class="btns"><button type="button" class="sec" style="flex:1" data-kopru-kod="1">Köprü kodunu kopyala</button></div>
  <p class="note">Claude olmadan Gmail'den fatura almak için: 1) script.google.com'da Yeni proje aç, içini sil, kopyaladığın kodu yapıştır, kaydet. 2) Dağıt → Yeni dağıtım → Web uygulaması; "Şu kullanıcı olarak yürüt: Ben", "Erişimi olanlar: Herkes". 3) İzin ver (uyarı çıkarsa Gelişmiş → … sayfasına git). 4) Verilen /exec adresini buraya yapıştır. Kod senin hesabında çalışır; içindeki gizli anahtarı bilmeyen kullanamaz.</p></details>`;
}
function ayarOku(root) {
  const g = id => root.querySelector('#' + id).value.trim(), k = parse(g('k-kes')), dn = parse(g('k-don'));
  const hv = g('k-hvkn').replace(/\D/g, ''), av = g('k-avkn').replace(/\D/g, ''), gf = g('k-gfrom').toLowerCase(), gg = g('k-ggun') ? parse(g('k-ggun')) : null;
  if (!(k >= 0 && k < 100)) return 'Kesinti oranını 0 ile 100 arasında yaz.';
  if (g('k-don') && !(dn > 0)) return 'Sera alanını sayı olarak yaz.';
  if (hv && !/^\d{10,11}$/.test(hv)) return 'Halcinin vergi numarası 10 (şahıssa 11) haneli olmalı.';
  if (av && !/^\d{10,11}$/.test(av)) return 'İkinci alıcının vergi numarası 10 (şahıssa 11) haneli olmalı.';
  if (gf && !gf.split(/[\s,;]+/).filter(Boolean).every(a => /^[^@\s]*@?[^@\s]+\.[a-z]{2,}$/.test(a))) return 'E-posta adresini kontrol et (örn. fatura@firma.com).';
  if (gg !== null && !(gg >= 1 && gg <= 365)) return 'Gün sayısını 1 ile 365 arasında yaz.';
  const kp = g('k-kopru'), eskiKp = KOPRU(), eskiV = [VKN('halciVkn'), VKN('ayriVkn'), ST().gmailFrom || '', ST().gmailKonu || '', ST().gmailGun || null].join('|');
  if (kp && !/^https:\/\/script\.google(usercontent)?\.com\/\S+$/.test(kp)) return 'Gmail köprüsü adresi https://script.google.com/macros/s/…/exec biçiminde olmalı.';
  const ka = g('k-kanahtar').replace(/\s/g, ''), eskiKa = ST().kopruAnahtar || '';
  if (ka && !/^[0-9a-f]{16,128}$/i.test(ka)) return 'Köprü anahtarı sadece rakam ve a–f harflerinden oluşmalı.';
  const remoteBridge = lastCloud && lastCloud.settings || {};
  const cloudBridgeLocked = !!(db || lastCloud);
  const localKp = eskiKp, localKey = eskiKa, cloudKp = String(remoteBridge.kopru || '').trim(), cloudKey = remoteBridge.kopruAnahtar || '';
  if (cloudBridgeLocked) {
    if (localKp && (localKp !== cloudKp || (localKey && localKey !== cloudKey))) return 'Bu cihazdaki köprü ile buluttaki köprü farklı. Ayarlar kaydedilmedi; hiçbir köprü adresi veya anahtarı değiştirilmedi.';
    const lockedKp = localKp || cloudKp, lockedKey = localKey || cloudKey;
    if (lockedKp && (kp !== lockedKp || (lockedKey && (ka || localKey) !== lockedKey))) return 'Buluttaki Gmail/Drive köprüsü korunuyor. Bu cihazda kayıtlı adresi ve anahtarı kullan; diğer ayarlar değiştirilmedi.';
  }
  if (ka && eskiKa && ka !== eskiKa && !window.confirm('Köprü anahtarını değiştirmek istediğinizden emin misiniz? Anahtar Google\'daki köprü kodundakiyle aynı olmalı.')) return 'Mevcut köprü anahtarı korundu.';
  if (eskiKp && kp !== eskiKp && !window.confirm('Gmail ve Drive köprüsünü değiştirmek istediğinizden emin misiniz? Mevcut bağlantı ayarlarını korumak için iptal edin.')) return 'Mevcut köprü korundu.';
  Object.assign(ST(), {ad: g('k-ad'), urun: g('k-urun'), halci: g('k-halci'), kesinti: k, donum: dn > 0 ? dn : null, area: g('k-area'), halciVkn: hv, ayri: g('k-ayri'), ayriVkn: av, gmailFrom: gf, gmailKonu: g('k-gkonu'), gmailGun: gg ? Math.round(gg) : null, kopru: kp, ...(ka ? {kopruAnahtar: ka} : {})});
  const yeniV = [hv, av, gf, g('k-gkonu'), gg ? Math.round(gg) : null].join('|');
  if (kp !== eskiKp || (ka && ka !== eskiKa) || yeniV !== eskiV) { gm.state = ''; const m = gmLoad(); delete m.last; if (yeniV !== eskiV) delete m.msgs; gmSave(m); if (kp || (hasClaude && (hv || av))) setTimeout(() => gmailCheck(true), 400); }
  return '';
}
function vKurulum() {
  return `<section class="hero"><div><h2>Hoş geldin</h2><p>Birkaç bilgiyle başlayalım. Hepsini sonra Menü (•••) → Ayarlar'dan değiştirebilirsin.</p></div></section>
  ${yedekVar().length ? geriCard() : ''}
  <form class="card" id="fk" novalidate>${ayarAlan()}<div class="btns"><button class="pri">Başla</button></div><p class="err" id="err"></p></form>
  ${yedekVar().length ? '' : geriCard()}
  <section class="card"><h3>Önce bakmak mı istersin?</h3><p class="sub">Uygulamayı uydurma örnek kayıtlarla gez. Sonra Menü → Örnek verileri sil ile kendi kayıtlarına başlarsın.</p>
  <div class="btns"><button class="sec" style="flex:1" data-act="ornek">Örnek verilerle dene</button></div></section>`;
}
/* Kayıtlar boş ama yedek varsa ya da telefon değiştiyse geri dönüş yolu ilk ekranda görünür */
const yedekVar = () => DEMO || db ? [] : lbkList().filter(x => validState(x.state) && CNT(x.state) && !(x.state.settings || {}).ornek);
function geriCard() {
  const y = yedekVar();
  return `<section class="card"><h3>${y.length ? 'Bu telefonda yedeğin var' : 'Daha önce kullandın mı?'}</h3><p class="sub">${y.length ? `Kayıtlar boş görünüyor ama ${y.length} otomatik yedek duruyor. Son yedekte ${num(y[0].state.harvests.length, 0)} hasat var.` : 'Telefon değiştirdiysen ya da uygulamayı yeniden kurduysan yedek dosyanla kaldığın yerden devam et.'}</p>
  ${y.length ? '<div class="btns"><button class="pri" data-act="yedekler">Yedekleri göster</button></div>' : ''}<div class="btns"><button class="sec" style="flex:1" data-act="dosyadan">Yedek dosyasından yükle</button></div></section>`;
}
function submitK() { const m = ayarOku(document); if (m) return fail(m); ST().kurulum = today(); if (!save('Ayarlar kaydedildi')) return; location.hash = 'hasat'; render(true); toast('Hazır, ilk hasadını girebilirsin'); }
function ayarDlg() {
  dialog(`<h3>Ayarlar</h3><form class="card" id="fa" novalidate>${ayarAlan()}<div class="btns"><button type="button" class="sec" data-close>Vazgeç</button><button class="pri">Kaydet</button></div><p class="err" id="a-err"></p></form>`, d => {
    d.querySelector('#fa').onsubmit = e => {
      e.preventDefault();
      const m = ayarOku(d);
      if (m) { d.querySelector('#a-err').textContent = m; return; }
      if (!save('Ayarlar kaydedildi')) { d.querySelector('#a-err').textContent = 'Ayarlar kaydedilemedi. Depolama alanını ve açık sekmeleri kontrol edin.'; return; }
      d.remove(); render(); toast('Ayarlar kaydedildi');
    };
  });
}
/* ---------- Örnek veriler: uygulamayı denemek için uydurma kayıtlar ---------- */
// Yalnızca menüden açılır. Eski görüldü işaretleri olduğu gibi kalır.
function yeniliklerDlg() {
  dialog(`<h3>Yenilikler · 26.2</h3>
  <ul style="margin:6px 0 0;padding-left:18px">
  <li>Tutar ve hasat kilosu yazarken nokta kendiliğinden konur: 10000 yazınca 10.000 görünür. Kuruş ve küsurat için virgül kullan.</li>
  <li>Yarım yazdığın form artık silinmez: başka düğmeye basman ya da sekme değiştirmen yazdıklarını götürmez.</li>
  <li>Yedekler daha sağlam: art arda geri yükleme eski günlük yedekleri silmez, telefonda yer azalınca yeni kayıt engellenmez.</li>
  <li>Bir kayıt bozulursa sayfa boş kalmaz; yedeğe uygulamanın içinden dönebilirsin.</li>
  <li>Hasat sayfasında "+ Hasat ekle" düğmesi, haftalık hasat grafiği, geçen sezonla kıyas ve masraf çıkınca kalan para var.</li>
  <li>Kayıtlar ay ay gruplanır; ayın toplam kilosu ve parası başlıkta yazar.</li>
  <li>İkinci alıcının iade faturası gelir sayılmaz. Nokta ile yazılan 0.500 artık yarım okunur.</li>
  </ul><p style="margin:14px 0 0;font-weight:700">Önceki güncellemeler</p><ul style="margin:6px 0 0;padding-left:18px">
  <li>Menü'de "Kayıtlarımı kontrol et": çift hasat, gelmeyen fatura, yanlış kasa ya da fiyat olabilecek kayıtları gösterir. Hiçbir şeyi değiştirmez.</li>
  <li>Yedeği tek düğmeyle WhatsApp'ta kendine ya da Dosyalar'a gönderebilirsin. Yedeğin yoksa uygulama daha açık uyarır.</li>
  <li>Fatura elle girdiğin bir hasada benziyorsa artık iki kez yazılmaz: sayfanın başında "Bu, elle girdiğin hasat mı?" diye sorulur.</li>
  <li>Faturası önce gelmiş bir hasadı elle yazarsan uyarır.</li>
  <li>"Kime gitti" kutusu son yazdığın ismi tekrarlamaz, halcinin adıyla gelir.</li>
  <li>İade faturaları hasada eklenmez. Fatura çoğalınca sayfa yavaşlamaz.</li>
  <li>Kasayı fatura geldikten sonra girsen de uygun fatura varsa kendiliğinden bağlanır. Hasadın tarihi kasayı götürdüğün gün olur.</li>
  <li>Faturası gelmemiş kasaların tahmini parası "Giden kasa"nın altında görünür. Sadece tahmindir, hiçbir hesaba girmez.</li>
  <li>Açıklamalar başlıkların yanındaki ⓘ düğmesinde; okumak için ona bas.</li>
  <li>Faturada "Toplam Kap: 1" yazınca kasa bağlanamıyordu, düzeldi.</li></ul>
  <p style="margin:6px 0 0">Güncelleme kendiliğinden gelir; bir şey yapman gerekmez. Kayıtların olduğu gibi duruyor.${KOPRU() ? ' Gmail köprüsünü yeniden kurman gerekmez.' : ''}</p>
  <div class="btns"><button type="button" class="sec" data-close>Tamam</button></div>`);
}
const ornekBanner = () => ST().ornek ? `<div class="alert" style="background:var(--g2);color:inherit"><b>Örnek verilerle bakıyorsun</b>Buradaki kayıtların hepsi uydurma. Kendi kayıtlarına başlamak için Menü (•••) → Örnek verileri sil.</div>` : '';
function ornekVeri() {
  const base = pd(today()), dd = n => { const d = new Date(base); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const sid = 's' + uid().slice(0, 8), st = stamp(), k = 12.8, H = 'Örnek Hal', A = 'Örnek Kooperatif';
  const X = {v: 1, settings: {urun: 'Kabak', halci: H, kesinti: k, donum: 5, area: '1. sera', halciVkn: '', ayri: A, ayriVkn: '', kurulum: today(), ornek: true},
    active: sid, seasons: [{id: sid, name: 'Örnek sezon', start: dd(60), closed: null}], harvests: [], payments: [], expenses: [], invoices: [], shipments: [], tpay: [], trash: [], ornekAyri: []};
  const kgs = [180, 240, 310, 420, 380, 460, 520, 495, 610, 580, 640, 700, 655, 590, 720, 680], prs = [38, 36, 35, 32, 30, 30, 28, 28, 26, 27, 25, 25, 26, 28, 30, 32], gun = i => 56 - Math.round(i * 3.6);
  kgs.forEach((kg, i) => X.harvests.push({id: uid(), season: sid, date: dd(gun(i)), kg, price: prs[i], net: r2(kg * prs[i] * (1 - k / 100)), area: '1. sera', donum: 5, kasa: Math.round(kg / 10), created: st, updated: st}));
  const fat = (no, date, seller, item, kg, pr, kom, dig, digKdv) => {
    const g = r2(kg * pr), km = r2(g * kom / 100), d = [{reason: 'HKSKOMISYON', rate: String(kom), amount: km}, {reason: 'HKSKOMISYONKDV', rate: '20', amount: r2(km * .2)}, {reason: 'HKSGVTEVKIFAT', rate: '2', amount: r2(g * .02)}, {reason: 'HKSDIGERMASRAFLAR', rate: null, amount: dig}];
    if (digKdv) d.push({reason: 'HKSDIGERKDV', rate: '20', amount: r2(dig * .2)});
    return {no, uuid: null, date, time: '10:00:00', type: 'SATIS', seller, vkn: null, notes: ['Örnek fatura, gerçek değildir'], lines: [{item, qty: String(kg), unit: 'KGM', price: String(pr), amount: String(g), kunye: null}],
      deductions: d.map(x => ({...x, amount: String(x.amount)})), gross: String(g), charges: null, payable: String(r2(g - sum(d, x => x.amount)))};
  };
  const hf = kgs.slice(0, 14).map((kg, i) => fat('ORN2026' + String(i + 1).padStart(9, '0'), dd(gun(i) - 2), 'ÖRNEK HAL KOMİSYONCULUĞU', 'KABAK SİVRİ', kg, prs[i], 8, r2(kg * prs[i] * .01), true));
  X.ornekAyri = [[45, 450, 27], [25, 520, 24], [9, 380, 29]].map(([n, kg, pr], i) => fat('ORK2026' + String(i + 1).padStart(9, '0'), dd(n), 'ÖRNEK TARIM KOOPERATİFİ', 'KABAK', kg, pr, 10, 250, false));
  X.shipments.push({id: uid(), season: sid, date: dd(1), kasa: 64, to: 'ana', skip: [], note: null, no: null, created: st});
  const pay = (date, type, amount, extra) => X.payments.push({id: uid(), season: sid, date, type, party: H, amount, due: null, status: type === 'cash' ? 'not_applicable' : 'pending', no: '', bank: '', note: '', collectedOn: type === 'cash' ? date : null, created: st, updated: st, ...extra});
  pay(dd(40), 'cash', 15000, {note: 'Elden'});
  pay(dd(30), 'cheque', 40000, {due: dd(4), status: 'collected', collectedOn: dd(4), no: '1001', bank: 'Örnek Bank'});
  pay(dd(12), 'cheque', 35000, {due: dd(-18), no: '1002', bank: 'Örnek Bank'});
  pay(dd(3), 'cash', 20000, {note: 'Havale'});
  [['Tohum / fide', 'Fide', 18000, 62, '3000', 'adet'], ['Gübre', 'Taban gübresi', 9500, 60, '20', 'çuval'], ['Su / sulama', 'Damla sulama borusu', 6500, 58, '', ''], ['İlaç', 'Mantar ilacı', 3200, 40, '', ''],
   ['Mazot / yakıt', 'Traktör mazotu', 4800, 35, '100', 'lt'], ['Ambalaj / kasa', 'Kasa', 5400, 25, '300', 'adet'], ['İşçilik', 'Hasat işçiliği', 12000, 20, '', ''], ['Bakım / tamirat', 'Sera naylonu tamiri', 2750, 15, '', ''],
   ['Mazot / yakıt', 'Soba yakıtı', 3600, 6, '', ''], ['İşçilik', 'Hasat işçiliği', 9000, 4, '', '']].forEach(([cat, desc, amount, n, qty, unit]) => X.expenses.push({id: uid(), season: sid, date: dd(n), cat, desc, qty, unit, amount, created: st, updated: st}));
  X.tpay.push({id: uid(), date: dd(20), amount: 8000, type: 'cash', due: null, note: null, party: A, created: st});
  const keep = S; S = X; try { hf.forEach(importInvoice); } finally { S = keep; }
  return X;
}
function ornekYukle() {
  const go = async () => { if (!await restoreState(ornekVeri(), 'Örnek verilerden önceki hal', 'Örnek veriler yüklendi')) return; location.hash = 'hasat'; render(true); toast('Örnek veriler yüklendi'); };
  if (CNT(S)) confirmDlg('Örnek veriler yüklensin mi?', `Bu telefondaki ${CNT(S)} kayıt örnek verilerle değiştirilecek.`, 'Yükle', go); else go();
}
function ornekSil() {
  confirmDlg('Örnek veriler silinsin mi?', 'Bütün örnek kayıtlar silinir ve kurulum ekranı açılır. Örneklerin üstüne kendi kaydını girdiysen o da silinir.', 'Sil', async () => {
    if (!ST().ornek) { render(); toast('Örnek veriler zaten silinmiş; hiçbir kayıt değiştirilmedi.'); return; }
    if (!await restoreState(window.SEED, 'Örnek veriler silinmeden önce', 'Örnek veriler silindi')) return; location.hash = 'hasat'; render(true); toast('Örnek veriler silindi');
  });
}

/* ---------- Genel ---------- */
const VIEWS = {hasat: vHasat, masraflar: vMasraf, tahsilat: vTahsilat, ayri: vAyri, sezonlar: vSezon};
const cur = () => VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'hasat';
function render(top) {
  dedMemo = new Map(); ui.deneme = {}; /* form boşaldı: sıradaki kayıt yeni bir kayıttır */
  ayriSet();
  const v = cur(), d = new Date(), kur = !ST().kurulum && !CNT(S);
  $('#today').textContent = d.getDate() + ' ' + MONTHS_L[d.getMonth()] + ' ' + DAYS[d.getDay()];
  const nv = $('#nav'), na = $('#nav a[data-v="ayri"]'); nv.classList.toggle('hid', kur); na.classList.toggle('hid', !AYRI()); na.querySelector('span').textContent = AYRI().split(/\s+/)[0] || 'Diğer'; nv.style.gridTemplateColumns = `repeat(${AYRI() ? 5 : 4},minmax(0,1fr))`;
  /* Klavye ve ekran okuyucu yerini kaybetmesin: basılan düğme yeniden çizilince odak ona döner */
  const ak = document.activeElement, oz = ak && ak.tagName === 'BUTTON' && ak.closest('#view') && [...ak.attributes].find(x => x.name.startsWith('data-')), odak = oz ? `[${oz.name}="${CSS.escape(oz.value)}"]` : '';
  let ic; try { ic = kur ? vKurulum() : VIEWS[v](); } catch (e) { ic = hataSayfa(e); }
  const el = $('#view'); el.innerHTML = `<div class="view">${ic}</div>`;
  document.querySelectorAll('#nav a').forEach(a => { a.classList.toggle('on', a.dataset.v === v); if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if ($('#h-kg')) calcH();
  { const x = duzenlenen(); if (x && !ui.edit.asil) ui.edit.asil = JSON.stringify(x); } /* form ilk açıldığındaki hali; arka planda değişirse kaydederken sorulur */
  ui.gor = kur ? 'kurulum' : v; ui.cizilen = ui.edit ? ui.edit.id : null;
  if (odak) { const x = document.querySelector(odak); if (x && x.focus) x.focus({preventScroll: true}); }
  if (top) scrollTo(0, 0);
}
/* Tek bir bozuk kayıt sayfayı boş bırakmasın: kayıtlara dokunulmaz, menü ve yedekler açık kalır */
function hataSayfa(e) {
  return `<section class="card"><h3>Bu sayfa açılamadı</h3><p role="alert">Kayıtların silinmedi, bu telefonda duruyor. Bir kayıt eksik ya da bozuk olabilir. Önce yedeği gönder, sonra son iyi yedeğe dönebilirsin.</p>
  <div class="btns"><button class="pri" data-act="export">Yedeği gönder</button></div><div class="btns"><button class="sec" style="flex:1" data-act="yedekler">Otomatik yedekler</button></div>
  <p class="note">Hata: ${esc(e && e.message || 'bilinmiyor')}</p></section>`;
}
/* Hata, ilgili kutunun hemen altında yazar ve kutuya gidilir; kutu yoksa düğmenin altında kalır */
function alanHata(id, m) {
  const x = id && $('#' + id); if (!x || !x.closest || !x.after) return false;
  document.querySelectorAll('.alan-hata').forEach(y => y.remove()); document.querySelectorAll('[aria-invalid]').forEach(y => y.removeAttribute('aria-invalid'));
  const p = document.createElement('p'); p.className = 'err alan-hata'; p.id = id + '-hata'; p.setAttribute('role', 'alert'); p.textContent = m;
  const det = x.closest('details'); if (det) det.open = true;
  x.after(p); x.setAttribute('aria-invalid', 'true'); x.setAttribute('aria-describedby', p.id); x.focus();
  x.addEventListener('input', () => { p.remove(); x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }, {once: true});
  return true;
}
function fail(m, id) { const e = $('#err'), yerinde = alanHata(id, m); if (e) e.textContent = yerinde ? '' : m; }
function uyar(m, id) { if (!alanHata(id, m)) toast(m); }
function done(msg) { const ed = ui.edit; ui.edit = null; const saved = save(msg); if (!saved) { ui.edit = ed; const x = duzenlenen(); if (x) ed.asil = JSON.stringify(x); keepRender(); return; } ui.deneme = {}; render(); toast(msg); }
let tt;
function toast(msg, undo) {
  document.querySelector('.toast')?.remove(); clearTimeout(tt);
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Geri al</button>' : ''}`;
  if (undo) t.querySelector('button').onclick = async () => { if (await undo() !== false) t.remove(); };
  document.body.append(t); tt = setTimeout(() => t.remove(), undo ? 8000 : Math.min(9000, Math.max(2600, String(msg).length * 65))); /* uzun uyarı okunacak kadar kalır */
}
function dialog(html, bind) {
  const d = document.createElement('div'); d.className = 'dlg';
  d.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  /* Yanına yanlışlıkla dokununca yazılanlar gitmesin: değişmiş form yalnızca düğmesiyle kapanır */
  d.addEventListener('click', e => { if (e.target === d ? ![...d.querySelectorAll('input,select,textarea')].some(formDegisti) : e.target.closest('[data-close]')) d.remove(); });
  const once = document.activeElement, sil = d.remove.bind(d), p = d.querySelector('[role=dialog]'), h = d.querySelector('h3');
  d.remove = () => { sil(); if (once && once.isConnected && once.focus && !document.querySelector('.dlg')) once.focus({preventScroll: true}); };
  if (p && h && h.textContent && p.setAttribute) p.setAttribute('aria-label', h.textContent);
  document.body.append(d); if (p && p.focus) p.focus({preventScroll: true}); bind && bind(d); return d;
}
document.addEventListener('keydown', e => {
  const d = [...document.querySelectorAll('.dlg')].pop(); if (!d) return;
  if (e.key === 'Escape') { if (![...d.querySelectorAll('input,select,textarea')].some(formDegisti)) d.remove(); return; }
  if (e.key !== 'Tab') return;
  const l = [...d.querySelectorAll('button,a[href],input,select,textarea,summary')].filter(x => !x.disabled && x.getClientRects().length); if (!l.length) return;
  const i = l.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
});
function confirmDlg(title, text, ok, fn) {
  dialog(`<h3>${title}</h3><p class="note" style="font-size:15px">${text}</p><div class="btns"><button class="sec" data-close>Vazgeç</button><button class="pri" id="ok">${ok}</button></div>`,
    d => d.querySelector('#ok').onclick = () => { d.remove(); fn(); });
}
const ARR = {h: 'harvests', e: 'expenses', p: 'payments', t: 'tpay'};

/* tutarSon: değişmeden hemen önceki yazı ve seçim; tutarDeger: bilinen son yazı (beforeinput göndermeyen klavyeler için) */
const tutarSon = new WeakMap(), tutarDeger = new WeakMap(), tutarNokta = new WeakSet(), tutarMi = x => !!(x && x.matches && x.matches('input[data-tutar]'));
const tutarHal = x => ({o: x.value, a: x.selectionStart ?? x.value.length, b: x.selectionEnd ?? x.value.length});
function tutarIsle(x, tip) {
  const v = x.value, yer = x.selectionStart ?? v.length, d = tutarDeger.get(x) || '', s = tutarSon.get(x) || {o: d, a: d.length, b: d.length}; tutarSon.delete(x);
  const y = tutarYaz({...s, v, yer, tip, nokta: tutarNokta.has(x)});
  tutarNokta[y.nokta ? 'add' : 'delete'](x); tutarDeger.set(x, y.v); if (y.v === v) return;
  /* İmleç, solunda aynı sayıda rakam (ve virgül) kalacak yere konur */
  let n = y.n, k = 0; while (k < y.v.length && n > 0) if (y.v[k++] !== '.') n--;
  if (tip === 'deleteContentForward' && y.v[k] === '.') k++;
  x.value = y.v; if (document.activeElement === x) x.setSelectionRange(k, k);
}
document.addEventListener('focusin', e => { if (tutarMi(e.target)) tutarDeger.set(e.target, e.target.value); }, true);
/* Klavye harfleri birleştirirken (bazı Android klavyeleri) kutuya dokunulmaz; bitince baştaki halle karşılaştırılır */
document.addEventListener('compositionstart', e => { if (tutarMi(e.target)) tutarSon.set(e.target, tutarHal(e.target)); }, true);
document.addEventListener('compositionend', e => { if (tutarMi(e.target)) tutarIsle(e.target, 'insertText'); }, true);
document.addEventListener('beforeinput', e => { if (tutarMi(e.target) && !e.isComposing) tutarSon.set(e.target, tutarHal(e.target)); }, true);
document.addEventListener('input', e => { if (tutarMi(e.target) && !e.isComposing) tutarIsle(e.target, e.inputType || ''); }, true);
document.addEventListener('focusout', e => { if (tutarMi(e.target)) tutarNokta.delete(e.target); }, true);
/* 10,000 gibi üç haneli kuruş ne demek istendiği belli olmadan kaydedilmez */
const kurusFazla = id => { const x = $('#' + id); if (!x || x.value === x.defaultValue) return false; const n = parse(x.value); return /,\d{3}/.test(x.value) || (Number.isFinite(n) && Math.abs(n - r2(n)) > 1e-7 * Math.max(1, Math.abs(n) / 1e6)); };
const KURUS_MSG = 'Kuruş en fazla iki hane olur. On bin için 10000 yazman yeterli.';
const KILO_MSG = 'Kiloda virgülden sonra en fazla iki hane olur. On bin kilo için 10000 yazman yeterli.';
document.addEventListener('input', e => { if (e.target.id === 'h-kg' || e.target.id === 'h-price') calcH(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'fs') submitS(); else if (e.target.id === 'fh') submitH(); else if (e.target.id === 'fe') submitE(); else if (e.target.id === 'fp') submitP(); else if (e.target.id === 'ft') submitT(); else if (e.target.id === 'fk') submitK();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-season]'); if (!b || b.closest('.dlg')) return;
  if (b.dataset.detail) { hDetail(b.dataset.detail); return; }
  if (b.dataset.tinv) { tDetail(b.dataset.tinv); return; }
  if (b.dataset.git) { const x = document.getElementById(b.dataset.git); if (x) { x.closest('form').scrollIntoView({behavior: 'smooth', block: 'start'}); x.focus({preventScroll: true}); } return; }
  if (b.dataset.daha) { ui.say[b.dataset.daha] = (ui.say[b.dataset.daha] || 30) + 60; keepRender(); return; }
  if (b.dataset.chkok) { if (!SEEN().includes(b.dataset.chkok)) SEEN().push(b.dataset.chkok); const saved = save('Uyarı kapatıldı'); keepRender(); if (saved) toast('Uyarı kapatıldı'); return; }
  if (b.dataset.chk) { const c = b.dataset.chk.indexOf(':'), k = b.dataset.chk.slice(0, c), key = b.dataset.chk.slice(c + 1), i = (k === 'ana' ? S.invoices : activeAyri()).find(x => invKey(x) === key); if (i) invDlg(i, k); return; }
  if (b.dataset.tpdel) { const x = TP().find(y => y.id === b.dataset.tpdel); if (x) confirmDlg('Ödeme silinsin mi?', `${fd(x.date)} · ${TL(Number(x.amount))}. Silinen kayıtlar menüsünden geri getirilebilir.`, 'Sil', () => remove('t', x.id)); return; }
  if (b.dataset.shipun) { confirmDlg('Kasa bu faturadan ayrılsın mı?', 'Kasa tekrar "Fatura bekleniyor" olur ve bu faturaya bir daha bağlanmaz. Faturaya ve hasat kayıtlarına başka bir şey olmaz.', 'Ayır', () => unShip(b.dataset.shipun)); return; }
  if (b.dataset.shiplink) { shipLinkDlg(b.dataset.shiplink); return; }
  if (b.dataset.shipdel) { deleteShip(b.dataset.shipdel); return; }
  if (b.dataset.gmail) { gmailCheck(true); return; }
  if (b.dataset.bagla) { bagliyorum(b.dataset.bagla, b.dataset.hid); return; }
  if (b.dataset.copten) { const x = (S.trash || []).find(y => y.t === 'h' && y.item && y.item.id === b.dataset.copten); if (x && restoreTrash('h', x.at, x.item.id)) toast('Hasat geri getirildi'); return; }
  if (b.dataset.addinv) { const i = S.invoices.find(i => invKey(i) === b.dataset.addinv), before = stateCopy(); if (i && tabloyaEkle(i) && saveRollback(before, 'Fatura satırı tabloya eklendi')) toast('Tabloya eklendi'); return; }
  if (b.dataset.edit) { const [t, id] = b.dataset.edit.split(':'); ui.edit = {t, id}; render(); ($({h: '#fh', e: '#fe', p: '#fp'}[t]) || $('#view')).scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  if (b.dataset.cat) { ui.cat = b.dataset.cat; ui.say.e = 0; keepRender(); return; }
  if (b.dataset.ptype) { ui.ptype = b.dataset.ptype; ui.ptypeId = ui.edit ? ui.edit.id : null; keepForm(render); return; }
  if (b.dataset.collect) { collectPayment(b.dataset.collect); return; }
  if (b.dataset.season) { const z = S.seasons.find(s => String(s.id) === b.dataset.season); if (!z) return; S.active = z.id; ui.edit = null; save('Sezon değişti'); location.hash = 'hasat'; render(true); return; }
  const a = b.dataset.act;
  if (a === 'ayarlar') { ayarDlg(); return; }
  if (a === 'ornek') { ornekYukle(); return; }
  if (a === 'export') { exportBackup(); return; }
  if (a === 'yedekler') { backupsDlg(); return; }
  if (a === 'dosyadan') { yedekSec(); return; }
  if (a === 'snooze') { try { localStorage.setItem('seraTakip.bkSnooze', String(Date.now() + 3 * 864e5)); } catch (e) {} keepRender(); return; }
  if (a === 'more') { ui.more = !ui.more; b.setAttribute('aria-expanded', String(ui.more)); b.querySelector('i').textContent = ui.more ? '−' : '+'; const m = document.querySelector('.mini'); if (m) m.classList.toggle('hid', !ui.more); return; }
  if (a === 'cancel') { ui.edit = null; render(); }
  if (a === 'delete') { const e = ui.edit; confirmDlg('Kayıt silinsin mi?', 'Silinen kayıtlar menüsünden geri getirilebilir.', 'Sil', () => remove(e.t, e.id)); return; }
  if (a === 'season-merge') { mergeSeasonsDlg(); return; }
  if (a === 'season-save') { const s = season(); s.name = $('#s-name').value.trim() || s.name; s.start = $('#s-start').value || s.start; if (!save('Sezon kaydedildi')) return; render(); toast('Sezon kaydedildi'); }
  if (a === 'season-new') dialog(`<h3>Yeni sezon</h3><p class="note" style="font-size:15px">${esc(season().name)} kapanır ve arşive geçer. Kayıtları silinmez, Sezonlar sekmesinden her zaman açılabilir.</p>
    <label for="n-name">Yeni sezonun adı</label><input id="n-name" value="${new Date().getFullYear() + 1} Bahar sezonu"><div class="btns"><button class="sec" data-close>Vazgeç</button><button class="pri" id="ok">Başlat</button></div>`,
    d => { const sid = S.active; d.querySelector('#ok').onclick = async () => { const ok = d.querySelector('#ok'); if (ok.disabled) return; ok.disabled = true; const snap = canonical(S);
      if (S.active !== sid || season().closed) { d.remove(); render(); toast('Sezon bu arada değişmiş; yeni sezon açılmadı.'); return; }
      if (!await bkSaveVerified('onceki', S, 'Yeni sezon öncesi')) { ok.disabled = false; toast('Güvenlik yedeği alınamadı; yeni sezon açılmadı. Kayıtlar değişmedi.'); return; }
      if (snap !== canonical(S)) { ok.disabled = false; toast('Kayıtlar bu arada değişti; tekrar dene.'); return; }
      season().closed = today(); const id = 's' + uid().slice(0, 8); S.seasons.push({id, name: d.querySelector('#n-name').value.trim() || 'Yeni sezon', start: today(), closed: null}); S.active = id;
      if (!save('Yeni sezon başladı')) { ok.disabled = false; return; }
      d.remove(); location.hash = 'hasat'; render(true); }; });
});
/* İki açık sezon tek sezonda toplanır: önce doğrulanmış yedek alınır, sonra diğer açık sezonların kayıtları seçilen sezona taşınır. Kapalı sezonlara dokunulmaz. */
function mergeSeasonsDlg() {
  const opens = S.seasons.filter(s => !s.closed); if (opens.length < 2) return;
  const def = opens.some(s => s.id === S.active) ? S.active : opens[opens.length - 1].id;
  dialog(`<h3>Açık sezonları birleştir</h3><p class="note" style="font-size:15px">Hangi sezonda toplansın? Diğer açık sezonların hasat, masraf, çek, kasa ve faturaları bu sezona taşınır. Önce yedek alınır; hiçbir kayıt silinmez.</p>
    <label for="m-to">Toplanacak sezon</label><select id="m-to">${opens.map(s => `<option value="${esc(s.id)}"${s.id === def ? ' selected' : ''}>${esc(s.name)} · ${KG(totals(s.id).kg)}</option>`).join('')}</select>
    <div class="btns"><button class="sec" data-close>Vazgeç</button><button class="pri" id="ok">Birleştir</button></div>`,
    d => d.querySelector('#ok').onclick = async () => { const ok = d.querySelector('#ok'); if (ok.disabled) return; ok.disabled = true;
      const to = (d.querySelector('#m-to') || {}).value; if (!to) { ok.disabled = false; return; }
      const snap = canonical(S);
      if (!await bkSaveVerified('onceki', S, 'Sezon birleştirme öncesi')) { ok.disabled = false; toast('Güvenlik yedeği alınamadı; sezonlar birleştirilmedi. Kayıtlar değişmedi.'); return; }
      if (snap !== canonical(S)) { ok.disabled = false; toast('Kayıtlar bu arada değişti; tekrar dene.'); return; }
      d.remove(); mergeSeasons(to); });
}
function mergeSeasons(to) {
  const from = new Set(S.seasons.filter(s => !s.closed && s.id !== to).map(s => s.id)); if (!from.size || !S.seasons.some(s => s.id === to && !s.closed)) return false;
  const before = stateCopy(), mv = x => { if (x && from.has(x.season)) { x.season = to; if ('updated' in x) x.updated = stamp(); } };
  [S.harvests, S.expenses, S.payments, S.shipments || [], S.invoices, S.tpay || []].forEach(a => a.forEach(mv));
  (S.trash || []).forEach(x => mv(x.item));
  const t = S.seasons.find(s => s.id === to), gone = S.seasons.filter(s => from.has(s.id));
  gone.forEach(g => { if (g.start && (!t.start || g.start < t.start)) t.start = g.start; });
  S.seasons = S.seasons.filter(s => !from.has(s.id)); S.active = to;
  if (!saveRollback(before, 'Açık sezonlar birleştirildi')) return false;
  toast(gone.length + ' sezon ' + t.name + ' içine taşındı'); return true;
}
function remove(t, id) {
  const before = stateCopy(), arr = S[ARR[t]] || (S[ARR[t]] = []), i = arr.findIndex(x => x.id === id); if (i < 0) { ui.edit = null; render(); return; } const [gone] = arr.splice(i, 1);
  const at = stamp(), tr = S.trash || (S.trash = []); tr.unshift({t, at, item: gone}); if (tr.length > 200) tr.length = 200;
  /* Faturaya bağlı hasat silinirse fatura bunu hatırlar: silinenler listesi taşsa bile faturadan yeniden eklenmez */
  if (t === 'h') { const inv = invOf(id); if (inv) inv.deleted = [...new Set([...(inv.deleted || []), id])]; }
  ui.edit = null; const saved = saveRollback(before, 'Kayıt silindi'); render();
  /* Geri al: bu arada başka cihazdan güncelleme geldiyse bile kayıt güncel listeye geri konur, kaybolmaz */
  if (saved) toast('Kayıt silindi', () => undoRemoved(t, gone, at, i));
}
function undoRemoved(t, gone, at, index) {
  if (t === 'h' && baskaBagli(gone.id)) return false;
  const before = stateCopy(), a = S[ARR[t]] || (S[ARR[t]] = []);
  if (!a.some(x => x.id === gone.id)) a.splice(Math.min(index, a.length), 0, gone);
  S.trash = (S.trash || []).filter(x => !(x.item && x.item.id === gone.id && x.at === at));
  if (t === 'h') S.invoices.forEach(v => { if (v.deleted) v.deleted = v.deleted.filter(x => x !== gone.id); });
  return saveRollback(before, 'Geri alındı');
}
function undoShipDelete(gone, index) {
  const before = stateCopy(), a = SH();
  if (!a.some(x => x.id === gone.id)) a.splice(Math.min(index, a.length), 0, gone);
  return saveRollback(before, 'Geri alındı');
}
function deleteShip(id) {
  const before = stateCopy(), a = SH(), index = a.findIndex(s => s.id === id);
  if (index < 0) return false;
  const [gone] = a.splice(index, 1), saved = saveRollback(before, 'Giden kasa silindi');
  if (saved) toast('Giden kasa silindi', () => undoShipDelete(gone, index));
  return saved;
}
function undoCollected(prev) {
  const before = stateCopy(), y = S.payments.find(p => p.id === prev.id);
  if (!y) return false;
  Object.assign(y, {status: prev.status, collectedOn: prev.collectedOn ?? null, updated: stamp()});
  return saveRollback(before, 'Geri alındı');
}
function collectPayment(id) {
  const before = stateCopy(), x = S.payments.find(p => p.id === id);
  if (!x) { render(); return false; }
  const prev = {...x}; Object.assign(x, {status:'collected', collectedOn:today(), updated:stamp()});
  const saved = saveRollback(before, 'Çek tahsil edildi');
  if (saved) toast('Çek tahsil edildi', () => undoCollected(prev));
  return saved;
}
const dot = s => { if (!s) return '—'; const [y, m, d] = String(s).slice(0, 10).split('-').map(esc); return d + '.' + m + '.' + y; };
function invDetail(x) {
  const i = invOf(x.id); if (!i && !x.lines) return '';
  const lines = x.lines || [];
  const lr = (a, b, c) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`;
  return `<div class="inv"><h4>${i ? 'Fatura ' + esc(i.no) : 'Fatura satırları'}</h4>${i ? `<p>${esc(i.seller)} · ${fd(i.date)}${i.added ? ' · faturadan eklendi' : ' · elle girilen hasatla eşleşti'}</p>` : ''}
  <table>${(i ? i.lines : lines).map(l => lr(esc(l.item) + '<br><small>' + esc(num(Number(l.qty), 2)) + ' kg × ' + TL(Number(l.price)) + (isUrun(l) ? '' : ' · tabloya eklenmez') + '</small>', TL(Number(l.amount)))).join('')}
  ${i && i.addedNetComputed ? '<tr><td colspan=2><small>Faturada başka ürün satırı da olduğu için net tutar, ' + esc((URUN() || 'ürün').toLocaleLowerCase('tr-TR')) + ' satırlarının payına göre hesaplandı.</small></td></tr>' : ''}${i ? lr('<b>Brüt</b>', '<b>' + TL(Number(i.gross)) + '</b>') + (i.deductions || []).map(d => lr(esc(DED[d.reason] || d.reason) + (d.rate ? ' %' + esc(num(Number(d.rate), 0)) : ''), '−' + TL(Number(d.amount)))).join('') + lr('<b>Net (ödenecek)</b>', '<b>' + TL(Number(i.payable)) + '</b>') : ''}</table>
  ${i && new Set((i.links || []).flatMap(L => L.harvestIds)).size > 1 ? '<p>Bu fatura birden fazla hasat gününü kapsıyor.</p>' : ''}</div>`;
}
function invCard() {
  const inv = S.invoices.filter(inSeason);
  const gmRow = `<div style="display:flex;gap:10px;align-items:center;margin-top:10px">${hasClaude || KOPRU() ? `<span class="sub" style="flex:1;color:var(--mut)">${esc(gm.state || (gm.at ? 'Gmail son kontrol ' + new Date(gm.at).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) : 'Uygulama açılınca Gmail kontrol edilir'))}${gm.rej ? `<b style="display:block;color:var(--red)">${gm.rej} fatura eksik ya da bozuk bilgi (ya da açık sezon olmaması) yüzünden tabloya eklenmedi; sonraki kontrolde yeniden denenir.</b>` : ''}</span><button class="sec" style="min-height:44px;font-size:14px" data-gmail="1" ${gm.busy ? 'disabled' : ''}>Gmail'den kontrol et</button>` : '<span class="sub" style="flex:1;color:var(--mut)">E-postadan fatura almak için Menü → Ayarlar\'dan Gmail köprüsünü kur ya da uygulamayı Claude içinde aç.</span>'}</div>`;
  if (!inv.length) return VKN('halciVkn') ? `<section class="card"><div class="hd"><h3>${esc(HALCI())} faturaları</h3><span>0 fatura</span></div><p class="sub" style="color:var(--mut);margin:6px 0 0">Henüz fatura yok. Halcinin e-faturaları Gmail'e geldikçe hasat tablosuna kendiliğinden eklenir.</p>${gmRow}</section>` : '';
  const last = [...inv].sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no))[0];
  return `<section class="card"><div class="hd"><h3>${esc(HALCI())} faturaları${ib('fatura')}</h3><span>${inv.length} fatura</span></div>
  <p class="sub" style="color:var(--mut);margin:6px 0 0">Son fatura ${esc(last.no)} · ${fd(last.date)} · ${TL(Number(last.payable))}</p>
  <p class="sub" style="color:var(--mut);margin:6px 0 0"${ix('fatura')}>Yeni faturalar e-postadan gelince hasat tablosuna kendiliğinden eklenir. Kilosu birebir tutan hasata bağlanır; emin olunamazsa sayfanın başında sana sorulur.${AYRI() ? ' ' + esc(AYRI()) + ' faturaları bu listeye ve hesaplara girmez.' : ''}</p>
  ${gmRow}
  ${(b => `<p class="sub" style="margin:8px 0 0;font-weight:700;color:${b.length ? 'var(--red)' : 'var(--gt)'}">${b.length ? '⚠ ' + b.length + ' faturada kesinti farkı var (yukarıda)' : chkList(inv, 'ana').length ? '✓ Kesinti kontrolü yapıldı · ' + chkList(inv, 'ana').length + ' fark görüldü' : '✓ Kesinti kontrolü: ' + inv.length + ' faturanın hepsi doğru'}</p>`)(unseen(inv, 'ana'))}
  <ul class="list" style="margin-top:8px">${[...inv].sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no)).slice(0, 5).map(i => { const r = invRows(i); return `<li><button class="it" data-chk="ana:${esc(invKey(i))}" style="flex:1"><div class="lm"><b>${fd(i.date)} · ${esc(r.any ? num(r.kg, 0) + ' kg' : (URUN() || 'ürün').toLocaleLowerCase('tr-TR') + ' yok')}</b><span>${esc(i.no)} · ${TL(Number(i.payable))}${checkInv(i, 'ana').length ? ' · <b style="color:var(--red)">kesinti farkı</b>' : ''}</span></div></button><span style="font-weight:600;color:${!r.any ? 'var(--mut)' : r.ok ? 'var(--gt)' : 'var(--red)'}">${!r.any ? '—' : r.ok ? '✓ Tabloda' : '✗ Tabloda yok'}</span></li>`; }).join('')}</ul>
  ${iadeler.size ? `<p class="sub" style="margin:8px 0 0;color:var(--red)">İade faturası geldi (${esc([...iadeler].join(', '))}). Tabloya ve hesaplara eklenmedi; halcinle kontrol et.</p>` : ''}${soruCard(true)}</section>`;
}
function hDetail(id) {
  const x = S.harvests.find(x => x.id === id); if (!x) return;
  const list = inS(S.harvests).sort(byDate); let run = sum(list, y => y.net);
  for (const y of list) { if (y.id === id) break; run -= y.net; }
  const f = (n, d) => n == null || n === '' ? '—' : num(n, d);
  const kgd = x.donum ? (x.kg / x.donum).toLocaleString('tr-TR', {maximumFractionDigits: 3}) : '—';
  const cell = (l, v, big) => `<div><span>${l}</span><b class="${big ? 'big' : ''}">${v}</b></div>`;
  dialog(`<div class="card det"><h3>${dot(x.date)}</h3><div class="dg">
    ${cell('Kg', f(x.kg, 1), 1)}${cell('Kime gitti', esc(x.kime || '—'))}${cell('Sera / bölüm', esc(x.area || '—'))}
    ${cell('Dönüm', x.donum ? num(x.donum, 0) + ' dönüm<br><small>' + num(x.donum * 1000, 0) + ' m²</small>' : '—')}${cell('Kg/dönüm', kgd)}
    ${cell('Kasa', x.kasa ? num(x.kasa, 0) : '—')}${cell('Fiyat (TL/kg)', x.price ? TL(x.price) : '—')}
    ${cell('Tutar (net TL)', TL(x.net), 1)}${cell('Toplam (net TL)', TL(run))}
  </div>${invDetail(x)}<div class="dact"><button class="sec" data-close style="margin-right:auto">Kapat</button><button class="sec ed" id="d-ed">Düzelt</button><button class="sec del" id="d-del">Sil</button></div></div>`, d => {
    d.querySelector('#d-ed').onclick = () => { d.remove(); if (cur() !== 'hasat') location.hash = 'hasat'; ui.duzelt = ui.edit = {t: 'h', id}; render(); $('#fh').scrollIntoView({behavior: 'smooth', block: 'start'}); };
    d.querySelector('#d-del').onclick = () => { d.remove(); confirmDlg('Hasat kaydı silinsin mi?', `${fd(x.date)} · ${num(x.kg, 0)} kg. Silinen kayıtlar menüsünden geri getirilebilir.`, 'Sil', () => remove('h', id)); };
  });
}
const TK = {h: 'Hasat', e: 'Masraf', p: 'Tahsilat', t: 'Diğer alıcı ödemesi'};
function baskaBagli(id) {
  if (!S.invoices.some(v => (v.deleted || []).includes(id) && v.added !== id && !(v.links || []).some(L => L.harvestIds.includes(id)))) return false;
  toast('Bu hasadın faturası artık başka bir hasada bağlı; geri getirilirse iki kez sayılır.'); return true;
}
function restoreTrash(t, at, id) {
  const before = stateCopy(), tr = S.trash || [], index = tr.findIndex(x => x.t === t && x.at === at && x.item && x.item.id === id);
  if (index < 0) return false;
  /* Faturası bu arada başka bir hasada bağlandıysa geri getirmek aynı malı iki kez saydırır */
  if (t === 'h' && baskaBagli(id)) return false;
  const [x] = tr.splice(index, 1), arr = S[ARR[x.t]] || (S[ARR[x.t]] = []);
  if (!arr.some(y => y.id === x.item.id)) arr.push(x.item);
  if (x.t === 'h') S.invoices.forEach(v => { if (v.deleted) v.deleted = v.deleted.filter(k => k !== x.item.id); });
  return saveRollback(before, 'Kayıt geri getirildi');
}
function trashDlg() {
  const tr = (S.trash || []).slice();
  const desc = x => x.t === 'h' ? `${fd(x.item.date)} · ${num(x.item.kg, 0)} kg · ${TL(x.item.net)}` : x.t === 'e' ? `${fd(x.item.date)} · ${esc(x.item.desc || x.item.cat)} · ${TL(x.item.amount, 0)}` : `${fd(x.item.date)} · ${esc(x.item.party || '')} · ${TL(x.item.amount, 0)}`;
  dialog(`<h3>Silinen kayıtlar</h3><p class="note" style="font-size:15px">Sildiğin hasat, masraf ve tahsilat kayıtları burada saklanır (son 200). Geri getirince eski yerine döner.</p>
  ${tr.length ? `<ul class="list">${tr.map((x, k) => `<li><div class="lm"><b>${TK[x.t]}</b><span>${desc(x)}<br><small>Silinme: ${new Date(x.at).toLocaleString('tr-TR')}</small></span></div><button class="sec" style="min-height:44px;font-size:14px" data-un="${k}">Geri getir</button></li>`).join('')}</ul>` : '<p class="empty">Silinen kayıt yok.</p>'}
  <div class="btns"><button class="sec" style="flex:1" data-close>Kapat</button></div>`, d => d.querySelectorAll('[data-un]').forEach(b => b.onclick = () => {
    const x = tr[Number(b.dataset.un)];
    if (!x || !restoreTrash(x.t, x.at, x.item && x.item.id)) { render(); return; }
    d.remove(); render(); toast(TK[x.t] + ' kaydı geri getirildi');
  }));
}
async function backupsDlg() {
  const dl = dialog(`<h3>Otomatik yedekler</h3><p class="note" style="font-size:15px">Yükleniyor…</p>`);
  let list = [];
  try { if (db) { const q = await db.collection('backups').get(); list = q.docs.map(x => ({id: x.id, ...x.data()})); } else list = lbkList(); list = list.filter(x => x.state).sort((a, b) => b.at.localeCompare(a.at)); } catch (e) {}
  try {
    const previous = JSON.parse(localStorage.getItem(KEY + '.beforeSync'));
    if (previous && validState(previous.state)) list.unshift(previous);
  } catch (e) {}
  dl.remove();
  const c = x => `${x.counts.hasat} hasat · ${x.counts.masraf} masraf · ${x.counts.tahsilat} tahsilat · ${x.counts.fatura} fatura`;
  dialog(`<h3>Otomatik yedekler</h3><p class="note" style="font-size:15px">${db ? 'Uygulama her gün buluta bir yedek alır. Son 31 günün günlük yedeği ve her ayın ilk yedeği kalıcı olarak saklanır. Birden çok kayıt aynı anda kaybolursa önceki hali ayrıca korunur.' : 'Uygulama her gün bu telefonda bir yedek alır. Örnek veri ya da yedek dosyası yüklemeden önceki hal de saklanır. Son 5 yedek tutulur. Telefon değişirse bunlar da gider; Drive yedeği ya da telefona yedek al bu yüzden önemli.'}</p>
  <p class="note">Şu an: ${c({counts: cnts(S)})}</p>
  ${list.length ? `<ul class="list">${list.map((x, k) => `<li><div class="lm"><b>${new Date(x.at).toLocaleString('tr-TR', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})}</b><span>${esc(x.why || '')}<br>${c(x)}</span></div><button class="sec" style="min-height:44px;font-size:14px" data-bk="${k}">Bu yedeğe dön</button></li>`).join('')}</ul>` : '<p class="empty">Henüz otomatik yedek yok; uygulama açıldıktan birkaç saniye sonra ilki alınır.</p>'}
  <div class="btns"><button class="sec" style="flex:1" data-close>Kapat</button></div>`, d => d.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => {
    const x = list[Number(b.dataset.bk)]; d.remove();
    confirmDlg('Bu yedeğe dönülsün mü?', `${new Date(x.at).toLocaleString('tr-TR')} tarihli yedek (${c(x)}) şimdiki kayıtların yerine geçecek. Şimdiki hal de önce ayrıca yedeklenir, istersen ona geri dönebilirsin.`, 'Yedeğe dön', async () => {
      if (!await restoreState(x.state, 'Yedeğe dönmeden önceki hal', 'Yedeğe dönüldü')) return; render(true); toast('Yedeğe dönüldü');
    });
  }));
}
function keepForm(fn) {
  const vals = {}; document.querySelectorAll('form input,form select').forEach(i => vals[i.id] = i.value);
  const deneme = ui.deneme; fn(); ui.deneme = deneme; Object.entries(vals).forEach(([id, v]) => { const i = document.getElementById(id); if (i && id !== 'p-status') i.value = v; });
}

/* ---------- Menü: ayarlar, yedek, dışa aktarma ---------- */
function deliver(name, text, type) { return deliverBlob(name, new Blob([text], {type})); }
const csvCell = v => { v = v ?? ''; if (typeof v === 'number') return num(v, v % 1 ? 2 : 0).replace(/\./g, ''); v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; /* Excel yazıyı formül sanmasın */ return /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const csv = (head, rows) => '﻿' + [head, ...rows].map(r => r.map(csvCell).join(';')).join('\r\n');
function exportCsv(kind) {
  const t = totals(), n = String(season().name || 'sezon').replace(/\s+/g, '-');
  if (kind === 'h') deliver(`hasat-${n}.csv`, csv(['Tarih', 'Kg', 'Fiyat (TL/kg)', 'Net tutar (TL)', 'Kime gitti'], [...t.h].sort(byDate).reverse().map(x => [x.date, x.kg, x.price, x.net, x.kime || ''])), 'text/csv');
  if (kind === 'e') deliver(`masraf-${n}.csv`, csv(['Tarih', 'Kategori', 'Açıklama', 'Miktar', 'Birim', 'Tutar (TL)'], [...t.e].sort(byDate).reverse().map(x => [x.date, x.cat, x.desc, x.qty, x.unit, x.amount])), 'text/csv');
  if (kind === 'p') deliver(`tahsilat-${n}.csv`, csv(['Alınma tarihi', 'Tür', 'Halci / firma', 'Tutar (TL)', 'Vade', 'Durum', 'Tahsil tarihi', 'Çek no', 'Banka', 'Açıklama'], [...t.p].sort(byDate).reverse().map(x => [x.date, x.type === 'cash' ? 'Nakit' : 'Çek', x.party, x.amount, x.due, PST[x.status] || x.status, x.collectedOn, x.no, x.bank, x.note])), 'text/csv');
}
$('#more').onclick = () => dialog(`<h3>Menü</h3>
  <button type="button" class="kapat" data-close aria-label="Kapat">×</button>
  <div class="card menu">
    <button id="m-ay">Ayarlar<small>Ürün, halci, kesinti oranı, sera alanı, e-fatura · ${esc([URUN(), ST().halci ? HALCI() : '', '%' + num(ST().kesinti || 0, 1)].filter(Boolean).join(' · '))}</small></button>
    <button id="m-kon">Kayıtlarımı kontrol et<small>Çift kayıt, eksik fatura, yanlış kasa ya da fiyat var mı bakar</small></button>
    <button id="m-tr">Silinen kayıtlar<small>${(S.trash || []).length} kayıt · geri getirilebilir</small></button>
  </div><p class="grup">Yedek</p><div class="card menu">
    ${hasClaude || KOPRU() ? `<button id="m-gd">Google Drive'a yedekle<small>Her gün yedek, haftada bir Excel tablosu · "Sera Hasat Takip Yedekleri" klasörü · ${ST().lastDrive ? 'son ' + fd(ST().lastDrive) : 'henüz alınmadı'}</small></button>` : ''}
    <button id="m-bk">Yedeği gönder<small>WhatsApp'ta kendine ya da Dosyalar'a · tüm sezonlar, tek dosya · ${ST().lastExport ? 'son ' + fd(ST().lastExport) : 'henüz alınmadı'}</small></button>
    <button id="m-ab">Otomatik yedekler<small>${db ? 'Her gün buluta kendiliğinden alınır' : 'Her gün bu telefonda kendiliğinden alınır'} · geri dönmek için</small></button>
    <button id="m-rs">Yedekten geri yükle<small>Bu telefondaki kayıtların yerine geçer</small></button>
  </div><p class="grup">Excel</p><div class="card menu">
    <button id="m-xl">Tümünü Excel'e aktar<small>Bütün sezonlar: hasat, çekler, masraflar ve faturalar · .xlsx</small></button>
    <button data-x="h">Hasatları Excel'e aktar<small>Görüntülenen sezon, .csv</small></button>
    <button data-x="e">Masrafları Excel'e aktar<small>Görüntülenen sezon, .csv</small></button>
    <button data-x="p">Tahsilatları Excel'e aktar<small>Görüntülenen sezon, .csv</small></button>
  </div><div class="card menu">
    <button id="m-yeni">Yenilikler<small>Son güncellemede neler değişti?</small></button>
    ${ST().ornek ? '<button id="m-os" class="del">Örnek verileri sil<small>Baştan, kendi kayıtlarınla başla</small></button>' : ''}
  </div>
  <p class="note">Telefonda: Safari'de Paylaş → Ana Ekrana Ekle ile uygulama olarak kullanın.</p>
  <p class="note">Sera Hasat Takip ücretsiz ve açık kaynaklıdır. Hesaplar bilgi amaçlıdır, muhasebecinin yerine geçmez. Kesinti oranları zamanla değişebilir; faturanı kontrol et.</p>
  <div class="btns"><button class="sec" style="flex:1" data-close>Kapat</button></div>`, d => {
  const on = (q, fn) => { const x = d.querySelector(q); if (x) x.onclick = () => { d.remove(); fn(); }; };
  on('#m-yeni', yeniliklerDlg); on('#m-kon', kontrolDlg);
  on('#m-ay', ayarDlg); on('#m-ab', backupsDlg); on('#m-tr', trashDlg); on('#m-bk', exportBackup); on('#m-gd', () => driveBackup(true)); on('#m-os', ornekSil);
  d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { d.remove(); exportCsv(b.dataset.x); });
  d.querySelector('#m-xl').onclick = () => { d.remove(); exportXlsx(); };
  on('#m-rs', yedekSec);
});
/* Yedek dosyası seçtirir; menüden ve ilk kurulum ekranından kullanılır */
function yedekSec() {
  const f = document.createElement('input');
  f.type = 'file'; f.accept = '.json,.txt,application/json,text/plain'; f.className = 'hid';
  document.body.append(f); /* iPhone'da sayfaya eklenmemiş dosya seçicinin sonucu kaybolabiliyor */
  f.onchange = async () => {
    try {
      const data = JSON.parse(await f.files[0].text());
      if (!Array.isArray(data.seasons) || !data.seasons.length || !Array.isArray(data.harvests)) throw 0;
      if (!data.seasons.some(x => x && x.id === data.active)) data.active = (data.seasons.filter(x => !x.closed).slice(-1)[0] || data.seasons[0]).id;
      for (const k of ['expenses', 'payments', 'invoices', 'shipments']) if (!(k in data)) data[k] = [];
      if (!data.settings) data.settings = {};
      if (!validState(data) || (data.ayriFaturalar != null && !Array.isArray(data.ayriFaturalar))) throw 0;
      if (data.ayriEksik) { toast('Bu JSON yedeğinde diğer alıcının faturaları eksik. Yedek yüklenmedi; tam yedeği alın.'); return; }
      const problem = restoreProblem(data);
      if (problem) { toast('Yedekte geçersiz kayıt bulundu (' + problem + '). Yedek yüklenmedi.'); return; }
      confirmDlg('Yedek yüklensin mi?', `${data.harvests.length} hasat, ${data.expenses.length} masraf, ${data.payments.length} tahsilat kaydı bu telefondaki verilerin yerine geçecek.`, 'Yükle', async () => {
        const tf = Array.isArray(data.ayriFaturalar) ? data.ayriFaturalar : [], eksik = !!data.ayriEksik;
        delete data.ayriFaturalar; delete data.ayriEksik;
        if (!db) data.ayriKayit = [...(data.ayriKayit || []), ...tf.filter(t => t && t.no && !(data.ayriKayit || []).some(i => sameInv(i, t)))];
        if (!await restoreState(data, 'Dosyadan yükleme öncesi', 'Yedek yüklendi')) return;
        let missed = 0;
        if (db) {
          for (const t of tf) if (t && t.no && !ayri.some(i => sameInv(i, t))) {
            try { await db.doc('ayri/' + invoiceDocId(t)).set(t); } catch (e) { missed++; }
          }
        }
        location.hash = 'hasat'; render(true);
        toast(missed ? missed + ' ayrı fatura yüklenemedi. Diğer kayıtlar yüklendi.' : eksik ? 'Yedek yüklendi. Bu yedekte ' + (AYRI() || 'diğer alıcı') + ' faturaları eksik olabilir; e-postadan yeniden gelirler.' : 'Yedek yüklendi');
      });
    } catch (e) { toast('Bu dosya Sera Hasat Takip yedeği değil'); }
    f.remove();
  };
  f.click();
}

/* Taslak, yazıldığı sezona ve alıcıya aittir: alıcı ya da sezon değiştiyse başka hesaba taşınmaz */
const taslakYeri = v => JSON.stringify([v, S.active, norm(HALCI()), VKN('halciVkn') || '', norm(AYRI()), VKN('ayriVkn') || '']);
/* Sekme değişince yarım kalan yeni kayıt formu hatırlanır, geri dönünce aynı yerden devam edilir (yalnızca uygulama açıkken) */
addEventListener('hashchange', () => {
  const v = cur(), d = ui.duzelt; ui.duzelt = null;
  if (ui.gor && ui.gor !== v && !ui.cizilen) ui.taslak[taslakYeri(ui.gor)] = formOku();
  if (d && v === 'hasat' && ui.edit === d) return;
  document.querySelectorAll('.dlg').forEach(x => x.remove());
  ui.edit = null; ui.say = {}; ui.deneme = {}; render(true);
  const yer = taslakYeri(v); formYaz(ui.taslak[yer]); delete ui.taslak[yer];
});
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
}
