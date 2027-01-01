// İzometrik ofis sahnesi. Motoru tanımaz; yalnızca olaylara tepki verir.
import { AJANLAR } from './core/ajanlar.mjs';

const W = 16, H = 12, GX = 32, GY = 16, DUVAR = 104;
const MASA = { yonetici: [1, 3], arastirmaci: [5, 3], yazar: [9, 3], elestirmen: [13, 3], tasarimci: [1, 7], gelistirici: [5, 7] };
const TOPLANTI = { yonetici: [9.4, 7], arastirmaci: [10.8, 5.5], yazar: [12.6, 5.4], elestirmen: [13.9, 7.7], tasarimci: [10.8, 8.5], gelistirici: [12.2, 8.5] };
const GORUNUM = {
  yonetici: { ten: '#E8B68F', sac: '#3A2A22' }, arastirmaci: { ten: '#F2CDAE', sac: '#B5652B' }, yazar: { ten: '#C98E66', sac: '#1F1A1C' },
  tasarimci: { ten: '#F0C6A3', sac: '#5B3A29' }, gelistirici: { ten: '#9A6544', sac: '#17130F' }, elestirmen: { ten: '#EBBE9B', sac: '#7A4A2A' },
};
const GEZI = [[1.6, 10.2], [4, 10.6], [8.5, 10.5], [15.3, 9], [4.2, 1.6], [8.4, 1.7]];

const ton = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

export function ofisKur(tuval, { secildi, hiz }) {
  const c = tuval.getContext('2d');
  let s = 1, ox = 0, oy = 0, dpr = 1, gen = 0, yuk = 0, zaman = 0, secili = null, kutlama = 0, bellekIsik = 0, calismaVar = false;
  const ucanlar = [];
  const panoNotlari = [];

  const engel = new Set();
  const kapat = (x, y, w, d) => { for (let i = x; i < x + w; i++) for (let j = y; j < y + d; j++) engel.add(`${i},${j}`); };
  Object.values(MASA).forEach(([x, y]) => kapat(x, y, 2, 1));
  kapat(10, 6, 3, 2); kapat(15, 0, 1, 1); kapat(6, 0, 3, 1); kapat(0, 9, 1, 2); kapat(10, 11, 3, 1); kapat(15, 11, 1, 1); kapat(0, 0, 1, 1); kapat(15, 6, 1, 1);

  const oturma = (id) => [MASA[id][0] + 1, MASA[id][1] + 1.38];
  const ajanlar = Object.values(AJANLAR).map((a, i) => {
    const [x, y] = oturma(a.id);
    return { ...a, ...GORUNUM[a.id], x, y, yol: [], kuyruk: [], oturuyor: true, calisiyor: false, yaziyor: 0, karakter: 0, vx: 0, vy: -1, balon: null, faz: i, bosta: 5 + i * 2.5, bekle: 0 };
  });
  const bul = Object.fromEntries(ajanlar.map((a) => [a.id, a]));

  // ---------- hareket ----------
  function yolBul(a, [hx, hy]) {
    const bas = [Math.floor(a.x), Math.floor(a.y)], son = [Math.floor(hx), Math.floor(hy)];
    const k = (p) => p.join();
    const onceki = new Map([[k(bas), null]]), sira = [bas];
    while (sira.length) {
      const p = sira.shift();
      if (k(p) === k(son)) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = [p[0] + dx, p[1] + dy];
        if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H || engel.has(k(q)) || onceki.has(k(q))) continue;
        onceki.set(k(q), p); sira.push(q);
      }
    }
    const yol = [[hx, hy]];
    for (let p = onceki.get(k(son)); p && k(p) !== k(bas); p = onceki.get(k(p))) yol.unshift([p[0] + 0.5, p[1] + 0.5]);
    return yol;
  }
  const git = (id, hedef, sonra) => bul[id].kuyruk.push({ git: hedef, sonra });
  const bekle = (id, sn) => bul[id].kuyruk.push({ bekle: sn });
  const masaya = (id) => git(id, oturma(id), () => { const a = bul[id]; a.oturuyor = true; a.vx = 0; a.vy = -1; });
  const soyle = (id, metin, tur = 'bilgi', sn = 4) => { bul[id].balon = { metin: metin.length > 95 ? metin.slice(0, 92) + '…' : metin, tur, kalan: sn, yas: 0 }; };
  const ucur = (kaynak, hedef, renk) => ucanlar.push({ kaynak, hedef, renk, t: 0 });
  const RAF = [15.5, 0.8];

  function guncelle(dt) {
    zaman += dt;
    const h = Math.max(1, hiz());
    bellekIsik = Math.max(0, bellekIsik - dt);
    kutlama = Math.max(0, kutlama - dt);
    for (const u of ucanlar) u.t += dt * 1.1 * Math.sqrt(h);
    for (let i = ucanlar.length - 1; i >= 0; i--) if (ucanlar[i].t >= 1) { if (ucanlar[i].hedef === RAF) bellekIsik = 1.2; ucanlar.splice(i, 1); }
    for (const a of ajanlar) {
      if (a.balon) { a.balon.yas += dt; a.balon.kalan -= dt * Math.sqrt(h); if (a.balon.kalan <= 0) a.balon = null; }
      if (a.yol.length) {
        const [hx, hy] = a.yol[0], dx = hx - a.x, dy = hy - a.y, u = Math.hypot(dx, dy);
        const adim = dt * 2.9 * (calismaVar ? h : 1) * (a.kuyruk.length > 2 ? 1.8 : 1);
        if (u <= adim) { a.x = hx; a.y = hy; a.yol.shift(); if (!a.yol.length) { a.sonra?.(); a.sonra = null; } }
        else { a.vx = dx / u; a.vy = dy / u; a.x += a.vx * adim; a.y += a.vy * adim; }
      } else if (a.bekle > 0) a.bekle -= dt * h;
      else if (a.kuyruk.length) {
        const is = a.kuyruk.shift();
        if (is.bekle) a.bekle = is.bekle;
        else { a.oturuyor = false; a.yol = yolBul(a, is.git); a.sonra = is.sonra; }
      } else if (!calismaVar && !kutlama) {
        a.bosta -= dt;
        if (a.bosta <= 0) {
          a.bosta = 9 + Math.random() * 14;
          if (a.oturuyor) { git(a.id, GEZI[Math.floor(Math.random() * GEZI.length)]); bekle(a.id, 2.5); masaya(a.id); }
          else masaya(a.id);
        }
      }
    }
  }

  // ---------- çizim yardımcıları ----------
  const P = (x, y, z = 0) => [ox + (x - y) * GX * s, oy + (x + y) * GY * s - z * s];
  function yuz(noktalar, renk) { c.beginPath(); noktalar.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = renk; c.fill(); }
  function kutu(x, y, w, d, z, h, renk) {
    yuz([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], ton(renk, -0.14));
    yuz([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], ton(renk, -0.3));
    yuz([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], renk);
  }
  /** Dikey bir yüzeye (x eksenine paralel) düz koordinatlarla çizmek için dönüşüm. Birim: 32 px = 1 kare. */
  function duzlemX(x, y, z, ciz) { const [px, py] = P(x, y, z); c.save(); c.transform(s, s / 2, 0, s, px, py); ciz(); c.restore(); }
  function duzlemY(x, y, z, ciz) { const [px, py] = P(x, y, z); c.save(); c.transform(s, -s / 2, 0, s, px, py); ciz(); c.restore(); }
  const yuvar = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  function zemin() {
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      const hali = x >= 9 && x <= 13 && y >= 5 && y <= 8, sosyal = y >= 9 && (x < 9 || y >= 10);
      const r = hali ? '#7FA8A3' : sosyal ? '#C9D5D9' : ['#D9A877', '#D5A26F', '#DDAE7E'][(y * 2 + (x >> 1)) % 3];
      yuz([P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], r);
      if (sosyal) { c.strokeStyle = '#B7C6CB'; c.lineWidth = s * 0.7; c.stroke(); }
    }
    kutu(0, H, W, 0.25, -12, 12, '#8C6A4C'); kutu(W, 0, 0.25, H + 0.25, -12, 12, '#8C6A4C');
    // duvarlar
    yuz([P(0, 0), P(W, 0), P(W, 0, DUVAR), P(0, 0, DUVAR)], '#DCE8E6');
    yuz([P(0, 0), P(0, H), P(0, H, DUVAR), P(0, 0, DUVAR)], '#C6D7D6');
    yuz([P(0, 0), P(W, 0), P(W, 0, 7), P(0, 0, 7)], '#F6FAF9'); yuz([P(0, 0), P(0, H), P(0, H, 7), P(0, 0, 7)], '#E9F1F0');
    kutu(-0.2, -0.2, W + 0.2, 0.2, DUVAR, 4, '#5D7B7A'); kutu(-0.2, 0, 0.2, H, DUVAR, 4, '#5D7B7A');
    // pencereler (sol duvar)
    for (const y of [3.6, 7, 10.4]) duzlemY(0, y, DUVAR - 20, () => {
      c.fillStyle = '#FFFFFF'; c.fillRect(-3, -3, 76, 56); c.fillStyle = '#9AD0E8'; c.fillRect(0, 0, 70, 50);
      c.fillStyle = '#CDEBF6'; c.beginPath(); c.arc(20, 30, 11, 0, 7); c.arc(34, 27, 14, 0, 7); c.arc(48, 32, 10, 0, 7); c.fill();
      c.fillStyle = '#6FAF7F'; c.fillRect(0, 41, 70, 9); c.fillStyle = '#FFFFFF'; c.fillRect(33, 0, 4, 50);
    });
    // görev panosu
    duzlemX(1.4, 0, DUVAR - 16, () => {
      c.fillStyle = '#4A5F60'; c.fillRect(-3, -3, 128, 60); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 122, 54);
      c.fillStyle = '#4A5F60'; c.font = '700 8px "Segoe UI",sans-serif'; c.fillText('GÖREV PANOSU', 6, 11);
      panoNotlari.forEach((n, i) => { const x = 6 + (i % 4) * 29, y = 16 + Math.floor(i / 4) * 19; c.fillStyle = n.renk; c.globalAlpha = n.durum === 'bekliyor' ? 0.4 : 1; c.fillRect(x, y, 25, 15); c.globalAlpha = 1; if (n.durum === 'bitti') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 7, y + 8); c.lineTo(x + 11, y + 11); c.lineTo(x + 18, y + 4); c.stroke(); } });
    });
    // tablo
    duzlemX(10.6, 0, DUVAR - 22, () => { c.fillStyle = '#F4C95D'; c.fillRect(0, 0, 54, 38); c.fillStyle = '#E4572E'; c.beginPath(); c.arc(18, 19, 10, 0, 7); c.fill(); c.fillStyle = '#2E86AB'; c.fillRect(28, 10, 17, 19); });
  }

  function masa(a) {
    const [x, y] = MASA[a.id];
    for (const [i, j] of [[0.08, 0.1], [1.84, 0.1], [0.08, 0.84], [1.84, 0.84]]) kutu(x + i, y + j, 0.08, 0.08, 0, 21, '#6B5646');
    kutu(x, y, 2, 1, 21, 3, '#F3EDE4');
    kutu(x + 0.02, y + 0.97, 1.96, 0.04, 17, 4, a.renk);
    kutu(x + 0.9, y + 0.2, 0.2, 0.14, 24, 5, '#4B5560'); kutu(x + 0.45, y + 0.2, 1.1, 0.07, 28, 24, '#39424D');
    const acik = a.calisiyor && a.oturuyor;
    duzlemX(x + 0.5, y + 0.27, 50.5, () => {
      c.fillStyle = acik ? '#10222E' : '#55626E'; c.fillRect(0, 0, 32, 20);
      if (!acik) return;
      c.save(); c.beginPath(); c.rect(0, 0, 32, 20); c.clip();
      const k = Math.floor(zaman * 6);
      if (a.id === 'tasarimci') ['#E4572E', '#F4C95D', '#2A9D6F', '#2E86AB'].forEach((r, i) => { c.fillStyle = r; c.beginPath(); c.arc(5 + i * 7.4, 10 + Math.sin(zaman * 3 + i) * 4, 3, 0, 7); c.fill(); });
      else for (let i = 0; i < 6; i++) { const u = 8 + ((i * 7 + Math.floor(k / 6) * 5) % 18); c.fillStyle = i % 3 ? ton(a.renk, 0.45) : '#E8F4F8'; c.fillRect(3 + (i % 3) * 2, 2 + i * 3, i === 5 ? ((k % 6) / 6) * u : u, 1.5); }
      c.restore();
    });
    kutu(x + 0.62, y + 0.55, 0.76, 0.22, 24, 1.5, '#CBD5DA');
    kutu(x + 1.66, y + 0.5, 0.16, 0.16, 24, 6, a.renk);
  }

  function sandalye(a, on) {
    const [x, y] = oturma(a.id);
    if (!on) { kutu(x - 0.06, y - 0.04, 0.12, 0.12, 0, 11, '#4B5560'); kutu(x - 0.3, y - 0.26, 0.6, 0.54, 11, 4, '#5E6B77'); } else kutu(x - 0.28, y + 0.3, 0.56, 0.07, 15, 17, '#5E6B77');
  }

  function bitki(x, y, k = 1) {
    kutu(x + 0.28, y + 0.28, 0.44, 0.44, 0, 13 * k, '#E98A5B');
    const [px, py] = P(x + 0.5, y + 0.5, 13 * k);
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; c.save(); c.translate(px, py); c.rotate(a + Math.sin(zaman + i) * 0.03); c.fillStyle = i % 2 ? '#3E8E5A' : '#57A870'; c.beginPath(); c.ellipse(17 * k * s, 0, 17 * k * s, 5 * k * s, 0, 0, 7); c.fill(); c.restore(); }
  }

  const mobilya = [
    { d: 15.5 + 0.5, ciz() { // paylaşılan bellek: sunucu dolabı
      kutu(15.05, 0.1, 0.9, 0.8, 0, 74, '#3F4C5A');
      duzlemX(15.12, 0.9, 70, () => { for (let i = 0; i < 6; i++) { c.fillStyle = '#26313C'; c.fillRect(0, i * 11, 24, 8); for (let j = 0; j < 3; j++) { c.fillStyle = bellekIsik > 0 || (Math.sin(zaman * 4 + i * 2 + j) > 0.4) ? (bellekIsik > 0 ? '#8CFFB8' : '#4FC38A') : '#3B4A57'; c.fillRect(3 + j * 5, i * 11 + 3, 3, 2.5); } } });
    } },
    { d: 7.5 + 0.5, ciz() { // kitaplık
      kutu(6, 0.05, 3, 0.6, 0, 62, '#A9744A');
      duzlemX(6.1, 0.65, 58, () => { for (let r = 0; r < 3; r++) { c.fillStyle = '#6E4A2E'; c.fillRect(0, r * 19, 89, 15); let x = 2; for (let i = 0; x < 82; i++) { const w = 3 + ((i * 5 + r * 3) % 4), h = 9 + ((i * 7 + r) % 5); c.fillStyle = ['#E4572E', '#2E86AB', '#F4C95D', '#2A9D6F', '#8E5BB5', '#E8EEF0'][(i * 5 + r * 2) % 6]; c.fillRect(x, r * 19 + 15 - h, w, h); x += w + 1 + ((i + r) % 5 === 0 ? 5 : 0); } } });
    } },
    { d: 11.5 + 7, ciz() { // toplantı masası
      kutu(11, 6.6, 1, 0.8, 0, 19, '#5F4636'); kutu(10, 6, 3, 2, 19, 4, '#B97F52');
      for (const [x, y] of [[10.4, 6.3], [11.9, 6.25], [10.5, 7.3], [12, 7.35]]) kutu(x, y, 0.42, 0.32, 23, 0.8, '#FFFFFF');
    } },
    { d: 0.5 + 10, ciz() { // kahve köşesi
      kutu(0.05, 9, 0.9, 2, 0, 27, '#5D7B7A'); kutu(0, 8.97, 1, 2.06, 27, 3, '#F3EDE4');
      kutu(0.25, 9.3, 0.5, 0.55, 30, 23, '#B8423A'); kutu(0.3, 10.2, 0.16, 0.16, 30, 6, '#FFFFFF'); kutu(0.55, 10.5, 0.16, 0.16, 30, 6, '#F4C95D');
      const [x, y] = P(0.55, 9.6, 56); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2 * s; c.beginPath(); for (let i = 0; i < 12; i++) c.lineTo(x + Math.sin(zaman * 2 + i * 0.6) * 3 * s, y - i * 1.7 * s); c.stroke();
    } },
    { d: 11.5 + 11.6, ciz() { kutu(10, 11, 3, 0.9, 0, 12, '#2E86AB'); kutu(10, 11.7, 3, 0.28, 12, 15, '#3A97BE'); kutu(10, 11, 0.25, 0.9, 12, 7, '#3A97BE'); kutu(12.75, 11, 0.25, 0.9, 12, 7, '#3A97BE'); kutu(10.5, 11.3, 0.5, 0.35, 12, 8, '#F4C95D'); } },
    { d: 1, ciz: () => bitki(0, 0, 1.25) }, { d: 27, ciz: () => bitki(15, 11, 1.3) }, { d: 22, ciz: () => bitki(15, 6) },
  ];

  function kisi(a) {
    const yuruyor = a.yol.length > 0, [px, py0] = P(a.x, a.y);
    const zipla = kutlama > 0 && !yuruyor && !a.oturuyor ? Math.abs(Math.sin(zaman * 7 + a.faz)) * 9 : 0;
    const arka = a.vx + a.vy < -0.01, ayna = a.vx - a.vy < 0 ? -1 : 1;
    const sal = yuruyor ? Math.sin(zaman * 11 + a.faz) : 0, nefes = Math.sin(zaman * 2 + a.faz) * 0.5;
    if (a.oturuyor) sandalye(a, false);
    c.save(); c.translate(px, py0); c.scale(s, s);
    c.fillStyle = 'rgba(30,40,50,.2)'; c.beginPath(); c.ellipse(0, 0, 14, 6.5, 0, 0, 7); c.fill();
    if (secili === a.id) { c.strokeStyle = a.renk; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, 19, 9.5, 0, 0, 7); c.stroke(); }
    c.translate(0, -zipla - Math.abs(sal) * 1.5); c.scale(ayna, 1);
    const kalk = a.oturuyor ? 4 : 0;
    if (!a.oturuyor) { c.fillStyle = '#34404C'; yuvar(-6.5 + sal * 2.5, -14, 5.5, 14, 2.5); c.fill(); yuvar(1 - sal * 2.5, -14, 5.5, 14, 2.5); c.fill(); }
    c.translate(0, -kalk + nefes * 0.6);
    const daktilo = a.calisiyor && a.oturuyor ? Math.sin(zaman * 18 + a.faz) * 1.5 : 0;
    const el = (x, y, aci) => { c.save(); c.translate(x, y); c.rotate(aci); c.fillStyle = ton(a.renk, -0.16); yuvar(-2.6, 0, 5.2, 13, 2.6); c.fill(); c.fillStyle = a.ten; c.beginPath(); c.arc(0, 13.5, 2.8, 0, 7); c.fill(); c.restore(); };
    const kolAci = kutlama && !yuruyor ? 2.7 : a.oturuyor ? -1.05 : sal * 0.5;
    if (a.oturuyor) el(8, -29 + daktilo, kolAci); else el(-9, -30, kutlama && !yuruyor ? -2.7 : -kolAci * -1);
    c.fillStyle = a.renk; yuvar(-9.5, -33, 19, 22, 7); c.fill();
    if (!arka) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-2, -33); c.lineTo(7, -33); c.lineTo(3, -27); c.fill(); if (a.id === 'yonetici') { c.fillStyle = '#2B2F3A'; c.beginPath(); c.moveTo(2, -31); c.lineTo(5, -31); c.lineTo(5, -20); c.lineTo(3.5, -17); c.lineTo(2, -20); c.fill(); } }
    if (a.oturuyor) el(-6, -28 - daktilo, kolAci + 0.1); else el(9, -30, kutlama && !yuruyor ? 2.7 : -sal * 0.5);
    // baş
    c.fillStyle = a.ten; c.beginPath(); c.arc(0, -43, 11, 0, 7); c.fill();
    c.fillStyle = a.sac;
    if (arka) { c.beginPath(); c.arc(0, -44, 11.6, 0, 7); c.fill(); c.fillStyle = a.ten; c.beginPath(); c.arc(9.5, -42, 2.5, 0, 7); c.fill(); }
    else {
      c.beginPath(); c.arc(-1, -45, 11.4, Math.PI * 0.86, Math.PI * 1.97); c.quadraticCurveTo(2, -48, -6, -47); c.closePath(); c.fill();
      c.fillStyle = '#23262E'; const kirp = Math.sin(zaman * 0.9 + a.faz * 2) > 0.985 ? 0.3 : 1.7;
      c.beginPath(); c.ellipse(1.5, -42, 1.4, kirp, 0, 0, 7); c.ellipse(7, -42, 1.4, kirp, 0, 0, 7); c.fill();
      c.strokeStyle = '#8A4B3A'; c.lineWidth = 1.2; c.beginPath(); c.arc(4, -38.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
      if (a.id === 'arastirmaci' || a.id === 'elestirmen') { c.strokeStyle = '#2B2F3A'; c.lineWidth = 1.1; c.beginPath(); c.arc(1.3, -42, 3, 0, 7); c.moveTo(10.2, -42); c.arc(7.2, -42, 3, 0, 7); c.stroke(); }
    }
    if (a.id === 'yazar' || a.id === 'elestirmen') { c.fillStyle = a.sac; c.beginPath(); c.arc(-3, -56, 5, 0, 7); c.fill(); }
    if (a.id === 'tasarimci') { c.fillStyle = '#B8423A'; c.beginPath(); c.ellipse(-1, -53, 12, 4.8, -0.15, 0, 7); c.fill(); }
    if (a.id === 'gelistirici') { c.strokeStyle = '#E8EEF0'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -44, 12.4, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.fillStyle = '#E8EEF0'; yuvar(arka ? -14 : -5, -47, 5, 9, 2.5); c.fill(); if (arka) { yuvar(9, -47, 5, 9, 2.5); c.fill(); } }
    c.restore();
    if (a.oturuyor) sandalye(a, true);
  }

  function etiket(a) {
    const [x, y] = P(a.x, a.y), b = Math.max(10.5, 11 * s);
    c.font = `600 ${b}px "Segoe UI",sans-serif`;
    const g = c.measureText(a.rol).width + 14;
    c.fillStyle = a.calisiyor ? a.renk : 'rgba(255,255,255,.94)'; yuvar(x - g / 2, y + 7 * s, g, b + 7, 9); c.fill();
    c.fillStyle = a.calisiyor ? '#fff' : '#26323D'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a.rol, x, y + 7 * s + (b + 7) / 2 + 0.5);
    if (a.calisiyor && !a.balon) { const [bx, by] = P(a.x, a.y, a.oturuyor ? 74 : 72); for (let i = 0; i < 3; i++) { c.fillStyle = a.renk; c.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(zaman * 5 - i * 0.9)); c.beginPath(); c.arc(bx + (i - 1) * 9 * s, by, 3.2 * s, 0, 7); c.fill(); } c.globalAlpha = 1; }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }

  function balonCiz(a) {
    const b = a.balon; if (!b) return;
    const [x, y] = P(a.x, a.y, 64), punto = Math.max(12, 12.5 * s);
    c.font = `500 ${punto}px "Segoe UI",sans-serif`;
    const satir = ['']; const enFazla = Math.max(150, 165 * s);
    for (const k of b.metin.split(/\s+/)) { const d = satir.at(-1) ? satir.at(-1) + ' ' + k : k; if (c.measureText(d).width > enFazla && satir.at(-1)) satir.push(k); else satir[satir.length - 1] = d; }
    const w = Math.max(...satir.map((t) => c.measureText(t).width)) + 22, h = satir.length * punto * 1.3 + 15;
    const bx = Math.max(6, Math.min(gen - w - 6, x - w / 2)), by = Math.max(6, y - h - 9);
    c.save(); c.globalAlpha = Math.min(1, b.yas * 6, b.kalan * 3);
    const [zemin, yazi] = { red: ['#B3261E', '#fff'], onay: ['#1F7A4D', '#fff'], gorev: ['#26323D', '#fff'] }[b.tur] || ['#fff', '#26323D'];
    c.shadowColor = 'rgba(20,35,45,.28)'; c.shadowBlur = 12; c.shadowOffsetY = 3; c.fillStyle = zemin; yuvar(bx, by, w, h, 11); c.fill(); c.shadowColor = 'transparent';
    c.beginPath(); c.moveTo(x - 7, by + h - 1); c.lineTo(x + 7, by + h - 1); c.lineTo(x, by + h + 8); c.fill();
    c.fillStyle = yazi; satir.forEach((t, i) => c.fillText(t, bx + 11, by + 8 + punto + i * punto * 1.3)); c.restore();
  }

  const konum = (k) => (typeof k === 'string' ? [bul[k].x, bul[k].y, 34] : [k[0], k[1], 48]);
  function ucanCiz(u) {
    const A = P(...konum(u.kaynak)), B = P(...konum(u.hedef)), t = u.t * u.t * (3 - 2 * u.t);
    const yay = Math.min(120, 40 + Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.22);
    const n = (q) => [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q - Math.sin(Math.PI * q) * yay];
    c.strokeStyle = u.renk; c.lineWidth = 2.5; c.setLineDash([3, 7]); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(...n((i / 24) * t)); c.stroke(); c.setLineDash([]);
    const [x, y] = n(t); c.save(); c.translate(x, y); c.rotate(Math.sin(u.t * 9) * 0.16); c.scale(s, s);
    c.fillStyle = '#fff'; c.strokeStyle = u.renk; c.lineWidth = 2; yuvar(-11, -8, 22, 16, 3); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-10, -6); c.lineTo(0, 2); c.lineTo(10, -6); c.stroke(); c.restore();
  }

  function ciz() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, gen, yuk);
    zemin();
    const hepsi = [...mobilya, ...ajanlar.map((a) => ({ d: MASA[a.id][0] + 1 + MASA[a.id][1] + 0.5, ciz: () => { masa(a); if (!a.oturuyor) { sandalye(a, false); sandalye(a, true); } } })), ...ajanlar.map((a) => ({ d: a.x + a.y + (a.oturuyor ? 0.15 : 0), ciz: () => kisi(a) }))];
    hepsi.sort((a, b) => a.d - b.d).forEach((o) => o.ciz());
    const [rx, ry] = P(15.5, 0.5, 90); c.font = `600 ${Math.max(10.5, 11 * s)}px "Segoe UI",sans-serif`; c.textAlign = 'center'; const rg = c.measureText('Paylaşılan bellek').width + 14, rb = Math.max(10.5, 11 * s), rm = Math.min(rx, gen - rg / 2 - 4); c.fillStyle = 'rgba(255,255,255,.94)'; yuvar(rm - rg / 2, ry - rb - 2, rg, rb + 7, 9); c.fill(); c.fillStyle = '#26323D'; c.fillText('Paylaşılan bellek', rm, ry); c.textAlign = 'left';
    ajanlar.forEach(etiket); ucanlar.forEach(ucanCiz); ajanlar.forEach(balonCiz);
    if (kutlama > 0) for (let i = 0; i < 70; i++) { const x = ((i * 137.5) % gen), y = ((zaman * (70 + (i % 5) * 22) + i * 53) % (yuk + 40)) - 20; c.save(); c.globalAlpha = Math.min(1, kutlama); c.translate(x + Math.sin(zaman * 2 + i) * 12, y); c.rotate(zaman * 3 + i); c.fillStyle = ajanlar[i % 6].renk; c.fillRect(-4, -2.5, 8, 5); c.restore(); }
  }

  function boyutla() {
    const r = tuval.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1); gen = r.width; yuk = r.height;
    tuval.width = gen * dpr; tuval.height = yuk * dpr;
    const tw = (W + H) * GX + 24, th = (W + H) * GY + DUVAR + 40;
    s = Math.min(gen / tw, yuk / th);
    ox = gen / 2 - ((W - H) * GX * s) / 2; oy = (yuk - th * s) / 2 + (DUVAR + 14) * s;
  }
  new ResizeObserver(boyutla).observe(tuval); boyutla();

  let onceki = performance.now();
  (function dongu(t) { const dt = Math.min(0.1, Math.max(0, (t - onceki) / 1000)); onceki = t; guncelle(dt); if (gen) ciz(); requestAnimationFrame(dongu); })(onceki);

  const hedefAjan = (e) => { const r = tuval.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return ajanlar.map((a) => { const [px, py] = P(a.x, a.y, 28); return [Math.hypot((px - x) * 1.3, py - y), a.id]; }).filter(([u]) => u < 38 * s).sort((a, b) => a[0] - b[0])[0]?.[1]; };
  tuval.addEventListener('click', (e) => { const id = hedefAjan(e); if (id) secildi(id); });
  tuval.addEventListener('mousemove', (e) => { tuval.style.cursor = hedefAjan(e) ? 'pointer' : 'default'; });

  return {
    sec(id) { secili = id; },
    sifirla() { calismaVar = false; kutlama = 0; ucanlar.length = 0; panoNotlari.length = 0; for (const a of ajanlar) { a.calisiyor = false; a.balon = null; a.kuyruk.length = 0; a.bekle = 0; a.yol = []; a.sonra = null; masaya(a.id); } },
    olay(o) {
      const a = o.ajan && bul[o.ajan];
      switch (o.tip) {
        case 'basladi': calismaVar = true; git('yonetici', [3.2, 1.5], () => { bul.yonetici.vx = 0; bul.yonetici.vy = -1; }); soyle('yonetici', 'Yeni iş geldi, plan yapıyorum.', 'bilgi', 5); break;
        case 'plan':
          o.plan.gorevler.forEach((g) => panoNotlari.push({ id: g.id, renk: AJANLAR[g.ajan].renk, durum: 'bekliyor' }));
          for (const b of ajanlar) { git(b.id, TOPLANTI[b.id], () => { b.vx = Math.sign(11.5 - b.x) * 0.5; b.vy = Math.sign(7 - b.y); }); bekle(b.id, 2.2); masaya(b.id); }
          soyle('yonetici', `Plan hazır: ${o.plan.gorevler.length} görev.`, 'gorev', 5); break;
        case 'cagri_basladi': a.calisiyor = true; break;
        case 'cagri_bitti': a.calisiyor = false; break;
        case 'gorev_basladi': { const n = panoNotlari.find((x) => x.id === o.gorevId); if (n) n.durum = 'suruyor'; break; }
        case 'gorev_bitti': { const n = panoNotlari.find((x) => x.id === o.gorevId); if (n) n.durum = 'bitti'; soyle(o.ajan, 'Bitti, belleğe yazdım.', 'bilgi', 3); break; }
        case 'mesaj':
          ucur(o.kimden, o.kime, bul[o.kimden].renk);
          if (o.tur === 'gorev') soyle(o.kime, o.metin, 'gorev', 5); else soyle(o.kimden, o.metin, o.tur, 5.5);
          if (o.tur === 'red' && o.kime === 'gelistirici') { git(o.kimden, [7.7, 8.5], () => { bul[o.kimden].vx = -1; bul[o.kimden].vy = -0.2; soyle(o.kimden, o.metin, 'red', 5); }); bekle(o.kimden, 2.5); masaya(o.kimden); }
          break;
        case 'bellek_yaz': ucur(o.ajan, RAF, '#2A9D6F'); break;
        case 'bellek_oku': ucur(RAF, o.ajan, '#2E86AB'); break;
        case 'arac': soyle(o.ajan, `Denetim aracı: ${o.sonuc.filter((d) => d.gecti).length}/${o.sonuc.length} madde geçti`, 'bilgi', 4); break;
        case 'yeniden_deneme': soyle(o.ajan, 'Çıktı geçersiz, yeniden deniyorum.', 'red'); break;
        case 'bitti': calismaVar = false; kutlama = o.onay ? 9 : 0; for (const b of ajanlar) { b.calisiyor = false; b.kuyruk.length = 0; b.bosta = 14; git(b.id, TOPLANTI[b.id], () => { b.vx = 0.3; b.vy = 0.5; }); } soyle('yonetici', o.onay ? 'Ürün teslim edildi!' : 'Ürün onay alamadan teslim edildi.', o.onay ? 'onay' : 'red', 6); break;
        case 'hata': calismaVar = false; ajanlar.forEach((b) => { b.calisiyor = false; }); soyle('yonetici', o.durduruldu ? 'Çalışma durduruldu.' : 'Bir sorun çıktı, çalışma kesildi.', 'red', 6); break;
      }
    },
  };
}
