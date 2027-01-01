// Orkestra düzeninde ofis sahnesi. Motoru tanımaz; yalnızca olaylara tepki verir.
// Şef (yönetici) ortada, uzman masaları onun etrafında yay çizer. Koordinatlar 1200 x 640 sanal birimdir.
import { AJANLAR } from './core/ajanlar.mjs';

const GEN = 1200, YUK = 640;
const YER = { arastirmaci: [175, 462], yazar: [375, 384], tasarimci: [600, 358], gelistirici: [825, 384], elestirmen: [1025, 462], yonetici: [600, 560] };
const TOPLANTI = { arastirmaci: [325, 522], yazar: [425, 474], tasarimci: [508, 444], gelistirici: [692, 444], elestirmen: [790, 492], yonetici: [600, 560] };
const SELAM = { arastirmaci: [320, 530], yazar: [425, 538], yonetici: [535, 542], tasarimci: [665, 542], gelistirici: [775, 538], elestirmen: [880, 530] };
const GORUNUM = {
  yonetici: { ten: '#E8B68F', sac: '#D8D5DC' }, arastirmaci: { ten: '#F2CDAE', sac: '#B5652B' }, yazar: { ten: '#C98E66', sac: '#1F1A1C' },
  tasarimci: { ten: '#F0C6A3', sac: '#5B3A29' }, gelistirici: { ten: '#9A6544', sac: '#17130F' }, elestirmen: { ten: '#EBBE9B', sac: '#7A4A2A' },
};
const ORG = [600, 150], PARTISYON = [112, 42, 318, 150], ISIK = [800, 50];

const ton = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
const saydam = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const olcek = (y) => 0.86 + ((y - 358) / 220) * 0.3;

export function ofisKur(tuval, { secildi, hiz }) {
  const c = tuval.getContext('2d');
  let s = 1, ox = 0, oy = 0, dpr = 1, gen = 0, yuk = 0, zaman = 0, secili = null, selam = 0, orgIsik = 0, calismaVar = false, denetim = null;
  const ucanlar = [], gorevler = [];

  const ajanlar = Object.values(AJANLAR).map((a, i) => ({ ...a, ...GORUNUM[a.id], x: YER[a.id][0], y: YER[a.id][1], yol: [], kuyruk: [], masada: true, calisiyor: false, isik: 0, yon: 1, balon: null, bekle: 0, faz: i * 1.7, onden: a.id !== 'yonetici' }));
  const bul = Object.fromEntries(ajanlar.map((a) => [a.id, a]));

  // ---------- hareket ----------
  // Masanın arkasından çıkarken önce yana adım atılır, böylece kimse masanın içinden geçmez.
  const yan = (id) => { const [x, y] = YER[id]; const d = x <= 600 ? 78 : -78; return id === 'yonetici' ? [[x, y]] : [[x + d, y - 4], [x + d, y + 34]]; };
  function git(id, hedef, sonra) { bul[id].kuyruk.push({ hedef, sonra }); }
  const bekle = (id, sn) => bul[id].kuyruk.push({ bekle: sn });
  const masaya = (id) => bul[id].kuyruk.push({ masa: true });
  const soyle = (id, metin, tur = 'bilgi', sn = 4) => { bul[id].balon = { metin: metin.length > 95 ? metin.slice(0, 92) + '…' : metin, tur, kalan: sn, yas: 0 }; };
  const ucur = (kaynak, hedef, renk) => ucanlar.push({ kaynak, hedef, renk, t: 0 });

  function guncelle(dt) {
    zaman += dt;
    const h = Math.max(1, hiz());
    orgIsik = Math.max(0, orgIsik - dt); selam = Math.max(0, selam - dt);
    for (const u of ucanlar) u.t += dt * 1.05 * Math.sqrt(h);
    for (let i = ucanlar.length - 1; i >= 0; i--) if (ucanlar[i].t >= 1) { if (ucanlar[i].hedef === ORG) orgIsik = 1.8; ucanlar.splice(i, 1); }
    for (const a of ajanlar) {
      a.isik += ((a.calisiyor ? 1 : 0) - a.isik) * Math.min(1, dt * 5);
      if (a.balon) { a.balon.yas += dt; a.balon.kalan -= dt * Math.sqrt(h); if (a.balon.kalan <= 0) a.balon = null; }
      if (a.yol.length) {
        const [hx, hy] = a.yol[0], dx = hx - a.x, dy = hy - a.y, u = Math.hypot(dx, dy * 1.6);
        const adim = dt * 165 * (calismaVar ? h : 1) * (a.kuyruk.length > 2 ? 1.8 : 1);
        if (Math.abs(dx) > 2) a.yon = dx < 0 ? -1 : 1;
        if (u <= adim) { a.x = hx; a.y = hy; a.yol.shift(); if (!a.yol.length) { a.sonra?.(); a.sonra = null; } }
        else { a.x += (dx / u) * adim; a.y += (dy / u) * adim; }
      } else if (a.bekle > 0) a.bekle -= dt * h;
      else if (a.kuyruk.length) {
        const is = a.kuyruk.shift();
        if (is.bekle) a.bekle = is.bekle;
        else if (is.masa) { if (!a.masada) { a.yol = [...yan(a.id).reverse(), YER[a.id]]; a.sonra = () => { a.masada = true; a.onden = a.id !== 'yonetici'; a.yon = 1; }; } }
        else { a.yol = [...(a.masada ? yan(a.id) : []), is.hedef]; a.masada = false; a.sonra = is.sonra; }
      }
    }
  }

  // ---------- sahne ----------
  const yuvar = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const elips = (x, y, rx, ry, renk) => { c.fillStyle = renk; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const yazi = (metin, x, y, punto, renk, hiza = 'center', kalin = 600) => { c.font = `${kalin} ${Math.max(punto, 10.5 / s)}px "Segoe UI",sans-serif`; c.textAlign = hiza; c.fillStyle = renk; c.fillText(metin, x, y); c.textAlign = 'left'; };

  function nota(x, y, r, renk, { bos = false, kuyruk = 30 } = {}) {
    c.strokeStyle = renk; c.lineWidth = r * 0.32; c.beginPath(); c.moveTo(x + r * 0.98, y - 1); c.lineTo(x + r * 0.98, y - kuyruk); c.stroke();
    c.save(); c.translate(x, y); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, r * 1.15, r * 0.82, 0, 0, 7); if (bos) { c.fillStyle = '#FFFDF8'; c.fill(); c.stroke(); } else { c.fillStyle = renk; c.fill(); } c.restore();
  }

  function salon(x0, x1, y0, y1) {
    const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#2B1A38'); g.addColorStop(1, '#553060');
    c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, 360 - y0);
    // akustik paneller
    for (let i = Math.floor(x0 / 60); i * 60 < x1; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; c.fillRect(i * 60, y0, 56, 340 - y0); }
    // zemin
    const z = c.createLinearGradient(0, 300, 0, 620); z.addColorStop(0, '#7A4630'); z.addColorStop(1, '#C07A45');
    c.fillStyle = z; c.fillRect(x0, 300, x1 - x0, 312);
    c.strokeStyle = 'rgba(50,22,18,.2)'; c.lineWidth = 1.5;
    for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(600 + i * 52, 300); c.lineTo(600 + i * 98, 612); c.stroke(); }
    // kademeler: dıştan içe alçalan iki yay
    elips(600, 520, 590, 222, '#4B2A2C'); elips(600, 505, 590, 222, '#D08F58'); elips(600, 505, 574, 212, '#DB9E66');
    elips(600, 538, 375, 128, '#8A5035'); elips(600, 549, 375, 128, '#B4703F'); elips(600, 549, 362, 121, '#C07C48');
    // sahne önü
    c.fillStyle = '#3A1E2B'; c.fillRect(x0, 610, x1 - x0, y1 - 610); c.fillStyle = '#F0C36B'; c.fillRect(x0, 606, x1 - x0, 5);
    for (let x = 60; x <= 1140; x += 90) { elips(x, 612, 15, 7, '#1F1019'); elips(x, 609, 10, 4, '#FFE9AE'); const f = c.createRadialGradient(x, 606, 2, x, 606, 46); f.addColorStop(0, 'rgba(255,233,174,.4)'); f.addColorStop(1, 'rgba(255,233,174,0)'); c.fillStyle = f; c.fillRect(x - 46, 560, 92, 50); }
  }

  function perdeler(x0, x1, y0) {
    for (const [bas, yon] of [[Math.min(x0, 0), 1], [Math.max(x1, GEN), -1]]) {
      const w = 74 + Math.max(0, -x0) * 0.75;
      for (let i = 5; i >= 0; i--) { const a = bas + yon * (w * i) / 6, e = Math.sin(zaman * 0.7 + i) * 1.5; c.fillStyle = i % 2 ? '#9B2440' : '#7C1932'; c.beginPath(); c.moveTo(a, y0); c.lineTo(a + yon * (w / 6 + 3), y0); c.quadraticCurveTo(a + yon * (w / 6 + 6) + e, 260, a + yon * (w / 6) * (i > 3 ? 0.4 : 1) + e, 480); c.lineTo(a - yon * 4, 480); c.fill(); }
    }
    const n = Math.ceil((x1 - x0) / 120);
    for (let i = 0; i < n; i++) { const x = x0 + (i * (x1 - x0)) / n, w = (x1 - x0) / n; c.fillStyle = i % 2 ? '#8A1D38' : '#A32A47'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + w, y0); c.lineTo(x + w, 12); c.quadraticCurveTo(x + w / 2, 42, x, 12); c.fill(); c.strokeStyle = '#F0C36B'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 12); c.quadraticCurveTo(x + w / 2, 42, x + w, 12); c.stroke(); }
  }

  function org() { // paylaşılan bellek: yazılınca borular sırayla parlar
    const boy = [92, 112, 134, 158, 180, 196, 180, 158, 134, 112, 92];
    yuvar(478, 200, 244, 66, 8); c.fillStyle = '#5A3324'; c.fill();
    boy.forEach((h, i) => {
      const x = 487 + i * 20.8, dalga = orgIsik > 0 ? Math.max(0, Math.sin((1.8 - orgIsik) * 7 - Math.abs(i - 5) * 0.55)) : 0;
      const g = c.createLinearGradient(x, 0, x + 17, 0); g.addColorStop(0, '#B98A3C'); g.addColorStop(0.35, '#FBE3A4'); g.addColorStop(1, '#94692A');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, 236 - h, 17, h, [8, 8, 0, 0]); c.fill();
      if (dalga > 0.05) { c.globalAlpha = dalga * 0.85; c.fillStyle = '#9CFFCB'; c.fill(); c.globalAlpha = 1; }
      c.fillStyle = '#3A2114'; c.beginPath(); c.ellipse(x + 8.5, 218, 4.6, 6.5, 0, 0, 7); c.fill();
    });
    c.fillStyle = '#6E4230'; c.fillRect(472, 232, 256, 9);
    yazi('Paylaşılan bellek', 600, 257, 13, '#FFE9BE');
  }

  function partisyon() { // görev panosu: her görev bir nota
    const [x, y, w, h] = PARTISYON;
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14; c.fillStyle = '#FFFDF8'; yuvar(x, y, w, h, 6); c.fill(); c.restore();
    yazi('Görev partisyonu', x + 16, y + 24, 14, '#4A3552', 'left');
    c.strokeStyle = '#B9A9C0'; c.lineWidth = 1.3;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 14, y + 62 + i * 14); c.lineTo(x + w - 14, y + 62 + i * 14); c.stroke(); }
    c.fillStyle = '#4A3552'; c.fillRect(x + w - 18, y + 62, 4, 56); c.fillRect(x + w - 25, y + 62, 1.6, 56);
    c.font = '68px "Segoe UI Symbol",serif'; c.fillText('𝄞', x + 16, y + 113);
    const ara = Math.min(58, 220 / Math.max(1, gorevler.length));
    gorevler.forEach((g, i) => {
      const nx = x + 88 + i * ara, ny = y + 110 - ((i * 2) % 5) * 9 - (g.durum === 'suruyor' ? Math.abs(Math.sin(zaman * 4)) * 5 : 0);
      if (g.durum === 'suruyor') elips(nx, ny, 17, 15, saydam(g.renk, 0.22));
      nota(nx, ny, 9, g.renk, { bos: g.durum === 'bekliyor', kuyruk: 36 });
      if (g.durum === 'bitti') { c.strokeStyle = '#1F7A4D'; c.lineWidth = 3; c.beginPath(); c.moveTo(nx - 6, y + 133); c.lineTo(nx - 1, y + 138); c.lineTo(nx + 8, y + 128); c.stroke(); }
    });
  }

  function denetimIsiklari() { // denetim aracının yedi maddesi
    const [x, y] = ISIK;
    yuvar(x, y, 274, 92, 10); c.fillStyle = '#21142B'; c.fill(); c.strokeStyle = '#F0C36B'; c.lineWidth = 2; c.stroke();
    yazi('Denetim ışıkları', x + 137, y + 25, 14, '#FFE9BE');
    for (let i = 0; i < 7; i++) {
      const d = denetim?.[i], lx = x + 32 + i * 35, r = d ? (d.gecti ? '#4CD68A' : '#FF5A4D') : '#4A3A56';
      if (d) { const g = c.createRadialGradient(lx, y + 58, 3, lx, y + 58, 26); g.addColorStop(0, saydam(r, 0.6)); g.addColorStop(1, saydam(r, 0)); c.fillStyle = g; c.fillRect(lx - 26, y + 32, 52, 52); }
      elips(lx, y + 58, 11, 11, r);
      if (d) { c.strokeStyle = '#21142B'; c.lineWidth = 2.6; c.beginPath(); if (d.gecti) { c.moveTo(lx - 5, y + 58); c.lineTo(lx - 1, y + 62); c.lineTo(lx + 5, y + 53); } else { c.moveTo(lx - 4, y + 54); c.lineTo(lx + 4, y + 62); c.moveTo(lx + 4, y + 54); c.lineTo(lx - 4, y + 62); } c.stroke(); }
    }
  }

  function spot(a, y0) {
    if (a.isik < 0.03) return;
    const k = olcek(a.y), bx = a.x + (a.x - 600) * 0.12;
    c.save(); c.globalAlpha = a.isik; c.globalCompositeOperation = 'screen';
    const g = c.createLinearGradient(0, y0, 0, a.y); g.addColorStop(0, saydam(a.renk, 0.1)); g.addColorStop(1, 'rgba(255,240,200,.42)');
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - 12, y0); c.lineTo(bx + 12, y0); c.lineTo(a.x + 92 * k, a.y + 8); c.ellipse(a.x, a.y + 8, 92 * k, 22 * k, 0, 0, Math.PI); c.closePath(); c.fill(); c.restore();
  }

  // ---------- kişiler ve masalar ----------
  function masa(a) {
    const [x, y] = YER[a.id], k = olcek(y);
    c.save(); c.translate(x, y + 20 * k); c.scale(k, k);
    elips(0, 4, 74, 12, 'rgba(40,15,15,.3)');
    if (a.id === 'yonetici') { c.restore(); return; }
    // kavisli ön panel
    c.fillStyle = ton(a.renk, -0.3); c.beginPath(); c.moveTo(-64, -40); c.quadraticCurveTo(0, -28, 64, -40); c.lineTo(58, 0); c.quadraticCurveTo(0, 12, -58, 0); c.fill();
    c.fillStyle = a.renk; c.beginPath(); c.moveTo(-58, -34); c.quadraticCurveTo(0, -23, 58, -34); c.lineTo(53, -5); c.quadraticCurveTo(0, 6, -53, -5); c.fill();
    c.fillStyle = '#FFF6E8'; c.beginPath(); c.moveTo(-70, -48); c.quadraticCurveTo(0, -36, 70, -48); c.lineTo(66, -39); c.quadraticCurveTo(0, -27, -66, -39); c.fill();
    nota(-4, -8, 6, 'rgba(255,255,255,.85)', { kuyruk: 17 });
    // dizüstü bilgisayar (arkadan), kupa, lamba
    c.fillStyle = '#3B4250'; yuvar(-21, -66, 42, 25, 3); c.fill(); c.fillStyle = a.isik > 0.3 ? '#FFF3C9' : '#6B7484'; c.beginPath(); c.arc(0, -54, 3.4, 0, 7); c.fill();
    c.fillStyle = '#FFFFFF'; yuvar(34, -54, 9, 11, 2); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); c.arc(44, -49, 3.4, -1.4, 1.4); c.stroke();
    c.strokeStyle = '#D9B15C'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-50, -44); c.lineTo(-54, -66); c.lineTo(-43, -75); c.stroke(); c.fillStyle = '#D9B15C'; c.beginPath(); c.moveTo(-50, -79); c.lineTo(-34, -75); c.lineTo(-40, -66); c.fill();
    c.restore();
    if (a.isik > 0.1) for (let i = 0; i < 3; i++) { const t = (zaman * 0.45 + i / 3) % 1; c.globalAlpha = a.isik * Math.sin(Math.PI * t); nota(x + (x < 600 ? -1 : 1) * (52 + Math.sin(t * 6 + i) * 9) * k, y - 48 * k - t * 62, 5, i % 2 ? '#FFF3C9' : ton(a.renk, 0.5), { kuyruk: 16 }); c.globalAlpha = 1; }
  }

  function kursu() {
    elips(600, 580, 66, 19, '#4B2A2C'); elips(600, 571, 66, 19, '#F0C36B'); elips(600, 569, 59, 16, '#A3324C');
  }
  function notaSehpasi() {
    c.strokeStyle = '#2A1B24'; c.lineWidth = 4; c.beginPath(); c.moveTo(600, 536); c.lineTo(600, 500); c.stroke();
    c.fillStyle = '#2A1B24'; c.beginPath(); c.moveTo(566, 478); c.lineTo(634, 478); c.lineTo(628, 504); c.lineTo(572, 504); c.fill(); c.fillStyle = '#FFFDF8'; c.fillRect(574, 474, 25, 25); c.fillRect(601, 474, 25, 25);
  }

  function kisi(a) {
    const yuruyor = a.yol.length > 0, k = olcek(a.y) * (a.id === 'yonetici' ? 1.04 : 1), sal = yuruyor ? Math.sin(zaman * 11 + a.faz) : 0;
    const arka = a.id === 'yonetici' && a.masada, egil = selam > 0 && !yuruyor ? Math.max(0, Math.sin(zaman * 1.9)) : 0;
    c.save(); c.translate(a.x, a.y); c.scale(k, k);
    if (!a.masada || a.id === 'yonetici') elips(0, 2, 22, 6, 'rgba(40,15,15,.35)');
    if (secili === a.id) { c.strokeStyle = '#FFE9AE'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 4, 30, 9, 0, 0, 7); c.stroke(); }
    c.translate(0, -Math.abs(sal) * 2 + Math.sin(zaman * 2 + a.faz) * 0.5); c.scale(a.yon, 1);
    c.fillStyle = '#231B2C'; yuvar(-10 + sal * 4, -32, 9, 32, 3); c.fill(); yuvar(1 - sal * 4, -32, 9, 32, 3); c.fill();
    c.translate(0, -30); c.scale(1, 1 - egil * 0.24); c.rotate(egil * 0.16);
    const kol = (x, aci, el) => { c.save(); c.translate(x, -31); c.rotate(aci); c.fillStyle = ton(a.renk, -0.2); yuvar(-4, -2, 8, 25, 4); c.fill(); c.fillStyle = a.ten; c.beginPath(); c.arc(0, 25, 4, 0, 7); c.fill(); el?.(); c.restore(); };
    const baton = () => { c.strokeStyle = '#FFFDF8'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 25); c.lineTo(5, 48); c.stroke(); };
    const sef = a.id === 'yonetici', yonetiyor = sef && arka && (calismaVar || a.calisiyor), tuslar = a.calisiyor && a.masada && !sef ? Math.sin(zaman * 17 + a.faz) * 0.14 : 0;
    if (yonetiyor) { kol(-14, 2.05 + Math.sin(zaman * 3.2) * 0.35); kol(14, -2.15 - Math.sin(zaman * 3.2 + 0.5) * 0.45, baton); }
    else { kol(-14, a.masada && !sef ? -0.45 + tuslar : sal * 0.5 + 0.08); kol(14, a.masada && !sef ? 0.45 + tuslar : -sal * 0.5 - 0.08, sef ? baton : null); }
    // ceket
    c.fillStyle = a.renk; c.beginPath(); c.moveTo(-15, -33); c.quadraticCurveTo(0, -42, 15, -33); c.lineTo(14, 3); if (arka) { c.lineTo(10, 21); c.lineTo(1, 4); c.lineTo(-1, 4); c.lineTo(-10, 21); } c.lineTo(-14, 3); c.fill();
    if (!arka) { c.fillStyle = '#FFFDF8'; c.beginPath(); c.moveTo(-6, -37); c.lineTo(6, -37); c.lineTo(0, -12); c.fill(); c.fillStyle = '#231B2C'; c.beginPath(); c.moveTo(0, -33); c.lineTo(-7, -37); c.lineTo(-7, -29); c.lineTo(7, -37); c.lineTo(7, -29); c.fill(); } else { c.strokeStyle = ton(a.renk, -0.3); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -36); c.lineTo(0, 4); c.stroke(); }
    // baş
    if (a.id === 'yazar') { c.fillStyle = a.sac; yuvar(-17, -66, 34, 36, 14); c.fill(); }
    c.fillStyle = a.ten; c.fillRect(-4, -43, 8, 8); c.beginPath(); c.ellipse(0, -54, 13.5, 14.5, 0, 0, 7); c.fill();
    c.fillStyle = a.sac;
    if (arka) { c.beginPath(); c.ellipse(0, -57, 14.5, 14.5, 0, 0, 7); c.fill(); for (const q of [-12, 12]) { c.beginPath(); c.arc(q, -50, 6, 0, 7); c.fill(); } }
    else {
      c.beginPath(); c.arc(0, -56, 14.3, Math.PI * 0.97, Math.PI * 2.03); c.quadraticCurveTo(5, -62, -4, -62); c.quadraticCurveTo(-11, -61, -14.3, -54); c.fill();
      if (sef) for (const q of [-13, 13]) { c.beginPath(); c.arc(q, -55, 5.5, 0, 7); c.fill(); }
      c.fillStyle = '#231B2C'; const kirp = Math.sin(zaman * 0.9 + a.faz * 2) > 0.985 ? 0.3 : 2;
      c.beginPath(); c.ellipse(-5, -52, 1.7, kirp, 0, 0, 7); c.ellipse(5, -52, 1.7, kirp, 0, 0, 7); c.fill();
      c.strokeStyle = '#8A4B3A'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -48.5, 3.6, 0.25, Math.PI - 0.25); c.stroke();
      if (a.id === 'arastirmaci' || a.id === 'elestirmen') { c.strokeStyle = '#231B2C'; c.lineWidth = 1.5; c.beginPath(); c.arc(-5, -52, 4.4, 0, 7); c.moveTo(9.4, -52); c.arc(5, -52, 4.4, 0, 7); c.stroke(); }
    }
    if (a.id === 'elestirmen') { c.fillStyle = a.sac; c.beginPath(); c.arc(0, -73, 6.5, 0, 7); c.fill(); }
    if (a.id === 'tasarimci') { c.fillStyle = '#7C1932'; c.beginPath(); c.ellipse(-2, -67, 15.5, 6, -0.12, 0, 7); c.fill(); c.fillRect(-3, -76, 3, 5); }
    if (a.id === 'gelistirici') { c.strokeStyle = '#EFE8F2'; c.lineWidth = 3; c.beginPath(); c.arc(0, -55, 15.5, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.fillStyle = '#EFE8F2'; yuvar(-18, -59, 6, 12, 3); c.fill(); yuvar(12, -59, 6, 12, 3); c.fill(); }
    c.restore();
  }

  function etiket(a) {
    const k = olcek(a.y), y = a.y + (a.masada && a.id !== 'yonetici' ? 32 : 12) * k, b = Math.max(13, 10.5 / s);
    c.font = `600 ${b}px "Segoe UI",sans-serif`; const g = c.measureText(a.rol).width + 18;
    c.fillStyle = a.calisiyor ? '#FFE9AE' : 'rgba(33,20,43,.88)'; yuvar(a.x - g / 2, y, g, b + 8, 10); c.fill();
    yazi(a.rol, a.x, y + b + 1.5, 13, a.calisiyor ? '#21142B' : '#FFFFFF');
  }

  function balonCiz(a, x0, x1, y0) {
    const b = a.balon; if (!b) return;
    const k = olcek(a.y), ust = a.y - 112 * k, punto = Math.max(15, 12 / s);
    c.font = `600 ${punto}px "Segoe UI",sans-serif`;
    const satir = [''];
    for (const q of b.metin.split(/\s+/)) { const d = satir.at(-1) ? satir.at(-1) + ' ' + q : q; if (c.measureText(d).width > punto * 13.5 && satir.at(-1)) satir.push(q); else satir[satir.length - 1] = d; }
    const w = Math.max(...satir.map((t) => c.measureText(t).width)) + 26, h = satir.length * punto * 1.3 + 16;
    const bx = Math.max(x0 + 6, Math.min(x1 - w - 6, a.x - w / 2)), by = Math.max(y0 + 6, ust - h);
    c.save(); c.globalAlpha = Math.min(1, b.yas * 6, b.kalan * 3);
    const [zemin, renk] = { red: ['#C42B22', '#fff'], onay: ['#1F7A4D', '#fff'], gorev: ['#FFE9AE', '#21142B'] }[b.tur] || ['#fff', '#21142B'];
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; c.fillStyle = zemin; yuvar(bx, by, w, h, 12); c.fill(); c.shadowColor = 'transparent';
    c.beginPath(); c.moveTo(a.x - 8, by + h - 1); c.lineTo(a.x + 8, by + h - 1); c.lineTo(a.x, by + h + 10); c.fill();
    c.fillStyle = renk; satir.forEach((t, i) => c.fillText(t, bx + 13, by + 8 + punto + i * punto * 1.3)); c.restore();
  }

  const konum = (q) => (typeof q === 'string' ? [bul[q].x, bul[q].y - 62] : q);
  function ucanCiz(u) { // mesaj: uçan nota kâğıdı
    const A = konum(u.kaynak), B = konum(u.hedef), t = u.t * u.t * (3 - 2 * u.t), yay = 50 + Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.14;
    const n = (q) => [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q - Math.sin(Math.PI * q) * yay];
    for (let i = 1; i <= 4; i++) { const q = t - i * 0.075; if (q > 0) { c.globalAlpha = 1 - i * 0.2; nota(n(q)[0], n(q)[1] + Math.sin(i * 2 + zaman * 6) * 6, 5.5 - i * 0.5, ton(u.renk, 0.35), { kuyruk: 17 }); } } c.globalAlpha = 1;
    const [x, y] = n(t); c.save(); c.translate(x, y); c.rotate(Math.sin(u.t * 9) * 0.22);
    c.fillStyle = '#FFFDF8'; c.strokeStyle = u.renk; c.lineWidth = 2.5; yuvar(-14, -18, 28, 36, 3); c.fill(); c.stroke(); c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9, -10 + i * 7); c.lineTo(9, -10 + i * 7); c.stroke(); } elips(-3, -3, 3.4, 2.6, u.renk); elips(5, 4, 3.4, 2.6, u.renk); c.restore();
  }

  function ciz() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, gen, yuk); c.translate(ox, oy); c.scale(s, s);
    const x0 = -ox / s, x1 = (gen - ox) / s, y0 = -oy / s, y1 = (yuk - oy) / s;
    salon(x0, x1, y0, y1); org(); partisyon(); denetimIsiklari(); perdeler(x0, x1, y0);
    // çalışan varken salon hafifçe kararır, spotlar öne çıkar
    const los = Math.max(...ajanlar.map((a) => a.isik)); if (los > 0.03) { c.fillStyle = `rgba(22,8,32,${0.3 * los})`; c.fillRect(x0, 268, x1 - x0, 338); }
    ajanlar.forEach((a) => spot(a, y0));
    const parca = [{ d: 557, ciz: kursu }, { d: 535, ciz: notaSehpasi }, ...ajanlar.map((a) => ({ d: YER[a.id][1] + 12, ciz: () => masa(a) })), ...ajanlar.map((a) => ({ d: a.y, ciz: () => kisi(a) }))];
    parca.sort((a, b) => a.d - b.d).forEach((o) => o.ciz());
    ajanlar.forEach(etiket); ucanlar.forEach(ucanCiz); ajanlar.forEach((a) => balonCiz(a, x0, x1, y0));
    if (selam > 0) for (let i = 0; i < 60; i++) { const x = x0 + ((i * 137.5) % (x1 - x0)), y = y0 + ((zaman * (55 + (i % 5) * 16) + i * 53) % (y1 - y0)); c.save(); c.globalAlpha = Math.min(1, selam); c.translate(x + Math.sin(zaman * 1.6 + i) * 20, y); c.rotate(zaman * 1.4 + i); elips(0, 0, 7, 3.6, i % 3 ? '#F4A6B7' : '#D63A58'); c.restore(); }
  }

  function boyutla() {
    const r = tuval.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1); gen = r.width; yuk = r.height; tuval.width = gen * dpr; tuval.height = yuk * dpr;
    s = Math.min(gen / GEN, yuk / YUK); ox = (gen - GEN * s) / 2; oy = (yuk - YUK * s) / 2;
  }
  new ResizeObserver(boyutla).observe(tuval); boyutla();

  let onceki = performance.now();
  (function dongu(t) { const dt = Math.min(0.1, Math.max(0, (t - onceki) / 1000)); onceki = t; guncelle(dt); if (gen) ciz(); requestAnimationFrame(dongu); })(onceki);

  const hedefAjan = (e) => { const r = tuval.getBoundingClientRect(), x = (e.clientX - r.left - ox) / s, y = (e.clientY - r.top - oy) / s; return ajanlar.map((a) => [Math.hypot(a.x - x, (a.y - 42 - y) * 0.8), a.id]).filter(([u]) => u < 62).sort((a, b) => a[0] - b[0])[0]?.[1]; };
  tuval.addEventListener('click', (e) => { const id = hedefAjan(e); if (id) secildi(id); });
  tuval.addEventListener('mousemove', (e) => { tuval.style.cursor = hedefAjan(e) ? 'pointer' : 'default'; });

  return {
    sec(id) { secili = id; },
    sifirla() { calismaVar = false; selam = 0; denetim = null; ucanlar.length = 0; gorevler.length = 0; for (const a of ajanlar) { a.calisiyor = false; a.balon = null; a.kuyruk.length = 0; a.bekle = 0; a.yol = []; a.sonra = null; masaya(a.id); } },
    olay(o) {
      const a = o.ajan && bul[o.ajan], gorev = gorevler.find((x) => x.id === o.gorevId);
      switch (o.tip) {
        case 'basladi': calismaVar = true; soyle('yonetici', 'Yeni eser geldi, partisyonu yazıyorum.', 'bilgi', 5); break;
        case 'plan':
          o.plan.gorevler.forEach((g) => gorevler.push({ id: g.id, renk: AJANLAR[g.ajan].renk, durum: 'bekliyor' }));
          for (const b of ajanlar) if (b.id !== 'yonetici') { git(b.id, TOPLANTI[b.id]); bekle(b.id, 2); masaya(b.id); }
          soyle('yonetici', `Plan hazır: ${o.plan.gorevler.length} görev.`, 'gorev', 5); break;
        case 'cagri_basladi': a.calisiyor = true; break;
        case 'cagri_bitti': a.calisiyor = false; break;
        case 'gorev_basladi': if (gorev) gorev.durum = 'suruyor'; break;
        case 'gorev_bitti': if (gorev) gorev.durum = 'bitti'; soyle(o.ajan, 'Bitti, belleğe yazdım.', 'bilgi', 3); break;
        case 'mesaj':
          ucur(o.kimden, o.kime, bul[o.kimden].renk);
          if (o.tur === 'gorev') soyle(o.kime, o.metin, 'gorev', 5); else soyle(o.kimden, o.metin, o.tur, 5.5);
          if (o.tur === 'red' && o.kime === 'gelistirici') { git(o.kimden, [912, 432], () => { bul[o.kimden].yon = -1; soyle(o.kimden, o.metin, 'red', 5); }); bekle(o.kimden, 2.5); masaya(o.kimden); }
          break;
        case 'bellek_yaz': ucur(o.ajan, ORG, '#1F7A4D'); break;
        case 'bellek_oku': ucur(ORG, o.ajan, '#2E86AB'); break;
        case 'arac': denetim = o.sonuc; soyle(o.ajan, `Denetim aracı: ${o.sonuc.filter((d) => d.gecti).length}/${o.sonuc.length} madde geçti`, 'bilgi', 4); break;
        case 'yeniden_deneme': soyle(o.ajan, 'Çıktı geçersiz, yeniden deniyorum.', 'red'); break;
        case 'bitti': calismaVar = false; selam = 11; for (const b of ajanlar) { b.calisiyor = false; b.kuyruk.length = 0; git(b.id, SELAM[b.id], () => { b.yon = 1; }); bekle(b.id, 8); masaya(b.id); } soyle('yonetici', 'Ürün teslim edildi!', 'onay', 6); break;
        case 'hata': calismaVar = false; ajanlar.forEach((b) => { b.calisiyor = false; }); soyle('yonetici', o.durduruldu ? 'Çalışma durduruldu.' : 'Bir sorun çıktı, çalışma kesildi.', 'red', 6); break;
      }
    },
  };
}
