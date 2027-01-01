import { AJANLAR } from './core/ajanlar.mjs';
import { calistir } from './core/orkestrator.mjs';
import { simulasyonSaglayici } from './core/simulasyon.mjs';
import { SENARYOLAR } from './core/senaryolar.mjs';
import { ofisKur } from './ofis.mjs';

const $ = (id) => document.getElementById(id);
const el = (ad, oz = {}, ...cocuk) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(oz)) k.startsWith('--') ? e.style.setProperty(k, v) : k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...cocuk); return e; };
const kim = (id) => el('span', { className: 'kim', '--r': AJANLAR[id].renk }, AJANLAR[id].rol);
const sn = (ms) => `${(ms / 1000).toFixed(1)}`;
const TUR = { plan: 'planlıyor', is: 'görevini yapıyor', inceleme: 'ürünü inceliyor', revizyon: 'düzeltme yapıyor', teslim: 'teslim notu yazıyor' };

const hiz = () => Number($('hiz').value);
const ofis = ofisKur($('tuval'), { secildi: (id) => { ajanSec(id); sekme('ajan'); }, hiz });
let sunucu = null; // /api/durum yanıtı; statik yayında null kalır
let iptal = null, d;

function temizle() {
  d = { gorevler: new Map(), cagrilar: [], bellek: new Map(), surumler: [], not: '', baslik: '', fiyat: [4, 20], tahmini: true, aktif: 0, enCok: 0, t0: performance.now(), son: 0, bitti: false };
  for (const id of ['akis', 'cizelge', 'bellek']) $(id).replaceChildren();
  $('urunAc').hidden = true;
  olcumYaz({ girdi: 0, cikti: 0, cagri: 0 }); $('o-sure').textContent = '0 sn'; $('o-paralel').textContent = '0 ajan';
  panoCiz(); ajanCiz();
}

function olcumYaz(t) {
  const y = d.tahmini ? '≈ ' : '';
  $('o-cagri').textContent = t.cagri;
  $('o-token').textContent = y + (t.girdi + t.cikti).toLocaleString('tr-TR');
  $('o-maliyet').textContent = d.fiyat ? `${y}${((t.girdi * d.fiyat[0] + t.cikti * d.fiyat[1]) / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} $` : 'bilinmiyor';
}

function panoCiz() {
  for (const ul of document.querySelectorAll('#pano ul'))
    ul.replaceChildren(...[...d.gorevler.values()].filter((g) => g.durum === ul.dataset.d).map((g) => el('li', {}, el('span', {}, g.baslik), kim(g.ajan))));
}

function yaz(t, ajan, metin, sinif = '') {
  const li = el('li', {}, el('time', {}, sn(t)), el('div', {}, ...(ajan ? [kim(ajan), ' '] : []), el('span', { className: sinif }, metin)));
  const g = $('s-akis'), dip = g.scrollHeight - g.scrollTop - g.clientHeight < 60;
  $('akis').append(li); if (dip) g.scrollTop = g.scrollHeight;
}

function cizelgeCiz(simdi) {
  if (!d.cagrilar.length) return;
  const ids = Object.keys(AJANLAR), W = 372, sol = 86, sat = 34, son = Math.max(simdi, 1000);
  const x = (t) => sol + ((W - sol - 6) * t) / son;
  const ns = 'http://www.w3.org/2000/svg';
  const s = (ad, oz, metin) => { const e = document.createElementNS(ns, ad); for (const k in oz) e.setAttribute(k, oz[k]); if (metin) e.textContent = metin; return e; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${ids.length * sat + 36}`, role: 'img', 'aria-label': 'Ajanların çalışma zaman çizelgesi' });
  const adim = [1, 2, 5, 10, 20, 30, 60, 120, 300].find((a) => son / 1000 / a <= 6) || 600;
  for (let t = 0; t <= son / 1000; t += adim) { svg.append(s('line', { x1: x(t * 1000), x2: x(t * 1000), y1: 0, y2: ids.length * sat, stroke: '#DCE6E8' }), s('text', { x: x(t * 1000), y: ids.length * sat + 17, 'font-size': 11, fill: '#5A6B77', 'text-anchor': 'middle' }, `${t}`)); }
  ids.forEach((id, i) => svg.append(s('text', { x: 0, y: i * sat + 21, 'font-size': 12.5, 'font-weight': 600, fill: '#26323D' }, AJANLAR[id].rol)));
  for (const c of d.cagrilar) {
    const r = s('rect', { x: x(c.bas), y: ids.indexOf(c.ajan) * sat + 6, width: Math.max(3, x(c.son ?? simdi) - x(c.bas) - 1), height: sat - 12, rx: 4, fill: AJANLAR[c.ajan].renk, opacity: c.son ? 1 : 0.6 });
    r.append(s('title', {}, `${AJANLAR[c.ajan].rol} ${TUR[c.tur]}: ${sn((c.son ?? simdi) - c.bas)} sn`)); svg.append(r);
  }
  svg.append(s('text', { x: W - 4, y: ids.length * sat + 32, 'font-size': 10.5, fill: '#5A6B77', 'text-anchor': 'end' }, 'saniye'));
  $('cizelge').replaceChildren(svg);
}

let seciliAjan = 'yonetici';
function ajanSec(id) { seciliAjan = id; ofis.sec(id); ajanCiz(); }
function ajanCiz() {
  $('ajanlar').replaceChildren(...Object.values(AJANLAR).map((a) => el('button', { type: 'button', 'aria-pressed': a.id === seciliAjan, onclick: () => ajanSec(a.id) }, kim(a.id))));
  const a = AJANLAR[seciliAjan], c = d.cagrilar.filter((x) => x.ajan === a.id);
  $('ajan').replaceChildren(el('h3', {}, `${a.ad}, ${a.rol}`), el('p', {}, a.ozet), el('h4', {}, 'Sistem istemi'), el('pre', {}, a.sistem),
    el('h4', {}, `Model çağrıları (${c.length})`),
    ...(c.length ? c.map((x) => el('details', {}, el('summary', {}, `${TUR[x.tur]}${x.kullanim ? `, ${x.kullanim.girdi + x.kullanim.cikti} token` : ', sürüyor'}`), el('h4', {}, 'Gördüğü bağlam'), el('pre', {}, x.istem), el('h4', {}, 'Çıktısı'), el('pre', {}, x.cikti || 'Henüz bitmedi.'))) : [el('p', { className: 'bos', style: 'display:block' }, 'Bu çalışmada henüz çağrılmadı.')]));
}

function sekme(ad) {
  document.querySelectorAll('#sekmeler button').forEach((b) => b.setAttribute('aria-selected', b.dataset.s === ad));
  document.querySelectorAll('.govde').forEach((g) => { g.hidden = g.id !== `s-${ad}`; });
}

function isle(o) {
  ofis.olay(o); d.son = o.t;
  const g = o.gorevId && d.gorevler.get(o.gorevId);
  const gelistirici = [...d.gorevler.values()].find((x) => x.ajan === 'gelistirici');
  switch (o.tip) {
    case 'basladi': yaz(o.t, null, `Görev alındı: ${o.gorev}`); break;
    case 'plan': d.baslik = o.plan.baslik; o.plan.gorevler.forEach((x) => d.gorevler.set(x.id, { ...x, durum: 'bekliyor' })); yaz(o.t, 'yonetici', `planı çıkardı: ${o.plan.gorevler.length} görev. ${o.plan.gerekce}`); break;
    case 'cagri_basladi': d.cagrilar.push({ id: o.cagriId, ajan: o.ajan, tur: o.tur, bas: o.t, istem: o.istem }); d.aktif++; d.enCok = Math.max(d.enCok, d.aktif); $('o-paralel').textContent = `${d.enCok} ajan`; yaz(o.t, o.ajan, TUR[o.tur]); ajanCiz(); break;
    case 'cagri_bitti': { const c = d.cagrilar.find((x) => x.id === o.cagriId); Object.assign(c, { son: o.t, cikti: o.cikti, kullanim: o.kullanim }); d.aktif--; olcumYaz(o.toplam); ajanCiz(); break; }
    case 'gorev_basladi': g.durum = 'suruyor'; break;
    case 'gorev_bitti': g.durum = g.ajan === 'gelistirici' ? 'inceleme' : 'bitti'; break;
    case 'bellek_yaz': d.bellek.set(o.anahtar, o); yaz(o.t, o.ajan, `belleğe yazdı: ${o.baslik}`);
      $('bellek').replaceChildren(...[...d.bellek].map(([k, v]) => { const c = d.cagrilar.filter((x) => x.ajan === v.ajan && x.cikti).at(-1); return el('details', {}, el('summary', {}, `${k}: ${v.baslik} `, kim(v.ajan)), el('pre', {}, v.icerik ??= c?.cikti || '')); })); break;
    case 'bellek_oku': yaz(o.t, o.ajan, `bellekten okudu: ${d.gorevler.get(o.anahtar).baslik}`); break;
    case 'arac': { const k = o.sonuc.filter((x) => !x.gecti); yaz(o.t, o.ajan, k.length ? `denetim aracını çalıştırdı, kalan: ${k.map((x) => x.ad).join(', ')}` : 'denetim aracını çalıştırdı, bütün maddeler geçti', k.length ? 'kotu' : 'iyi'); break; }
    case 'inceleme': yaz(o.t, 'elestirmen', `${o.onay ? 'onayladı' : 'geri gönderdi'} (${o.puan}/100). ${o.ozet}`, o.onay ? 'iyi' : 'kotu'); if (o.onay) gelistirici.durum = 'bitti'; break;
    case 'urun': d.surumler.push(o.html); $('urunAc').hidden = false; break;
    case 'yeniden_deneme': yaz(o.t, o.ajan, `geçersiz çıktı verdi, yeniden deniyor: ${o.neden}`, 'kotu'); break;
    case 'bitti': d.not = o.not; d.bitti = true; yaz(o.t, 'yonetici', `teslim etti. ${o.not}`, o.onay ? 'iyi' : 'kotu'); break;
    case 'hata': d.bitti = true; yaz(o.t, null, o.mesaj, 'kotu'); if (!o.durduruldu) uyar(o.mesaj); break;
  }
  panoCiz();
  if (o.tip !== 'ilerleme') cizelgeCiz(o.t);
}

const uyar = (m) => { $('uyari').textContent = m || ''; $('uyari').hidden = !m; };

async function canliCalis(gorev, sinyal) {
  const r = await fetch('/api/calistir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ gorev }), signal: sinyal });
  if (!r.ok) throw new Error((await r.json()).hata);
  const ok = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let b = '';
  for (;;) { const { done, value } = await ok.read(); if (done) break; b += value; const s = b.split('\n'); b = s.pop(); s.filter(Boolean).forEach((x) => isle(JSON.parse(x))); }
  if (!d.bitti) throw new Error('Sunucuyla bağlantı koptu.');
  kayitlariYukle();
}

async function kayitOynat(ad, sinyal) {
  const k = await (await fetch(`/api/kayitlar/${ad}`)).json();
  d.fiyat = k.fiyat; d.tahmini = false; $('gorev').value = k.gorev; $('gorev').oninput();
  let once = 0;
  for (const o of k.olaylar) {
    await new Promise((r) => setTimeout(r, Math.min(4000, o.t - once) / hiz())); once = o.t;
    if (sinyal.aborted) { isle({ tip: 'hata', t: o.t, mesaj: 'Kayıt durduruldu.', durduruldu: true }); return; }
    isle(o);
  }
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (iptal) { iptal.abort(); return; }
  const mod = $('mod').value, gorev = $('gorev').value.trim();
  if (mod === 'canli' && !sunucu?.canli) { uyar(sunucu ? 'Canlı mod için .env dosyasına ANTHROPIC_API_KEY ekleyip sunucuyu yeniden başlat.' : 'Canlı mod yalnızca yerel sunucuyla çalışır: uygulama klasöründe "npm start" çalıştır.'); return; }
  uyar(''); const ic = iptal = new AbortController();
  $('basla').textContent = 'Durdur'; $('mod').disabled = true;
  temizle(); ofis.sifirla(); $('not').hidden = mod === 'canli';
  const secili = SENARYOLAR.find((s) => s.gorev === gorev);
  $('not').textContent = mod === 'sim' ? `Simülasyon: metinler hazır, model çağrılmıyor${secili ? `. Bu senaryoda: ${secili.gosterir}` : ''}` : 'Kayıt: daha önce yapılmış canlı çalışma';
  if (mod === 'canli') { d.fiyat = sunucu.fiyat; d.tahmini = false; }
  try {
    if (mod === 'sim') await calistir({ gorev, saglayici: simulasyonSaglayici(gorev, hiz), yay: isle, iptal: ic.signal });
    else if (mod === 'canli') await canliCalis(gorev, ic.signal);
    else await kayitOynat(mod, ic.signal);
  } catch (h) {
    if (!d.bitti) isle({ tip: 'hata', t: d.son, mesaj: ic.signal.aborted ? 'Çalışma durduruldu.' : h.message, durduruldu: ic.signal.aborted });
  } finally {
    iptal = null; $('basla').textContent = 'Başlat'; $('mod').disabled = false;
  }
});

// Ürün, kimliksiz ve ağa kapalı bir kum havuzunda açılır: sandbox + CSP.
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:">`;
function surumGoster(i) {
  const html = d.surumler[i];
  $('cerceve').srcdoc = html.replace(/<head[^>]*>/i, (m) => m + CSP);
  $('surumler').replaceChildren(...d.surumler.map((_, j) => el('button', { type: 'button', 'aria-pressed': i === j, onclick: () => surumGoster(j) }, `Sürüm ${j + 1}`)));
  $('indir').onclick = () => { const a = el('a', { href: URL.createObjectURL(new Blob([html], { type: 'text/html' })), download: `urun-surum-${i + 1}.html` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
}
$('urunAc').onclick = () => { $('urunAd').textContent = d.baslik; $('urunNot').textContent = d.not || 'Ekip hâlâ çalışıyor; bu ara sürüm.'; surumGoster(d.surumler.length - 1); $('urun').showModal(); };
$('kapat').onclick = () => $('urun').close();
$('sekmeler').onclick = (e) => { if (e.target.dataset.s) sekme(e.target.dataset.s); };
$('mod').onchange = () => uyar('');

async function kayitlariYukle() {
  const l = await fetch('/api/kayitlar').then((r) => (r.ok ? r.json() : [])).catch(() => []);
  $('mod').querySelectorAll('optgroup').forEach((g) => g.remove());
  if (l.length) $('mod').append(el('optgroup', { label: 'Kaydedilmiş canlı çalışmalar' }, ...l.map((k) => el('option', { value: k.ad }, `Kayıt: ${k.gorev.slice(0, 40)}`))));
}

setInterval(() => { if (iptal && !d.bitti) { const t = performance.now() - d.t0; $('o-sure').textContent = `${Math.round(t / 1000)} sn`; cizelgeCiz(Math.max(d.son, $('mod').value.endsWith('.json') ? d.son : t)); } }, 500);

$('senaryo').append(...SENARYOLAR.map((s) => el('option', { value: s.gorev }, `${s.ad}: ${s.gosterir}`)));
$('senaryo').value = $('gorev').value = SENARYOLAR[0].gorev;
$('senaryo').onchange = () => { $('gorev').value = $('senaryo').value; if (!$('senaryo').value) $('gorev').focus(); };
$('gorev').oninput = () => { $('senaryo').value = SENARYOLAR.find((s) => s.gorev === $('gorev').value.trim())?.gorev || ''; };
temizle(); ajanSec('yonetici');
fetch('/api/durum').then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null)).then((j) => { sunucu = j; if (j) kayitlariYukle(); }).catch(() => {});
