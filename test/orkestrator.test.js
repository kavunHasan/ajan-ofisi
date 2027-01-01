import test from 'node:test';
import assert from 'node:assert/strict';
import { calistir, planiDogrula, denetle, htmlAyikla } from '../public/core/orkestrator.mjs';
import { simulasyonSaglayici } from '../public/core/simulasyon.mjs';
import { ORNEKLER } from '../public/core/senaryolar.mjs';

const calis = async (gorev, ek = {}) => {
  const olaylar = [];
  const sonuc = await calistir({ gorev, saglayici: simulasyonSaglayici(gorev, () => Infinity), yay: (o) => olaylar.push(o), ...ek });
  return { olaylar, sonuc };
};
const g = (id, ajan, bagimlilik = []) => ({ id, ajan, baslik: id, talimat: id, bagimlilik });

for (const gorev of [...ORNEKLER, 'Kitap kulübü için <b>sayfa</b>'])
  test(`senaryo uçtan uca: ${gorev}`, async () => {
    const { olaylar, sonuc } = await calis(gorev);
    const inceleme = olaylar.filter((o) => o.tip === 'inceleme').map((o) => o.onay);
    assert.deepEqual(inceleme, [false, true]);
    assert.ok(denetle(sonuc.html).every((d) => d.gecti));
    assert.ok(!sonuc.html.includes('<b>sayfa</b>'));
    const bitti = new Set();
    const plan = olaylar.find((o) => o.tip === 'plan').plan;
    for (const o of olaylar) {
      if (o.tip === 'gorev_bitti') bitti.add(o.gorevId);
      if (o.tip === 'gorev_basladi') assert.ok(plan.gorevler.find((x) => x.id === o.gorevId).bagimlilik.every((b) => bitti.has(b)));
    }
    let a = 0, enCok = 0;
    for (const o of olaylar) { if (o.tip === 'cagri_basladi') enCok = Math.max(enCok, ++a); if (o.tip === 'cagri_bitti') a--; }
    assert.equal(enCok, 2, 'en az bir aşama paralel olmalı');
  });

test('plan doğrulama: döngü, bilinmeyen ajan, geliştirici kuralı', () => {
  assert.throws(() => planiDogrula({ gorevler: [g('a', 'yazar', ['b']), g('b', 'gelistirici', ['a'])] }), /döngü/);
  assert.throws(() => planiDogrula({ gorevler: [g('a', 'hacker'), g('b', 'gelistirici')] }), /Bilinmeyen ajan/);
  assert.throws(() => planiDogrula({ gorevler: [g('a', 'yazar'), g('b', 'yazar')] }), /geliştirici/);
  assert.throws(() => planiDogrula({ gorevler: [g('a', 'yazar', ['z']), g('b', 'gelistirici')] }), /bilinmeyen göreve/);
});

test('geçersiz JSON bir kez yeniden denenir', async () => {
  const s = simulasyonSaglayici(ORNEKLER[0], () => Infinity); let n = 0;
  const { olaylar } = await calis(ORNEKLER[0], { saglayici: { cagir: async (i) => { const y = await s.cagir(i); return i.tur === 'plan' && !n++ ? { ...y, metin: '{bozuk' } : y; } } });
  assert.equal(olaylar.filter((o) => o.tip === 'yeniden_deneme').length, 1);
  assert.equal(olaylar.at(-1).tip, 'bitti');
});

test('model onaylasa bile kalan denetim ürünü geçirmez ve döngü sınırlıdır', async () => {
  const s = simulasyonSaglayici(ORNEKLER[0], () => Infinity);
  const { olaylar, sonuc } = await calis(ORNEKLER[0], { saglayici: { cagir: async (i) => {
    const y = await s.cagir(i.tur === 'revizyon' ? { ...i, tur: 'is', baglam: { gorev: { ajan: 'gelistirici' } } } : i);
    return i.tur === 'inceleme' ? { ...y, metin: JSON.stringify({ onay: true, puan: 99, ozet: 'iyi', sorunlar: [] }) } : y;
  } } });
  assert.equal(sonuc.onay, false);
  assert.equal(olaylar.filter((o) => o.tip === 'inceleme').length, 3);
});

test('token bütçesi, paralel hata ve iptal çalışmayı düzgün durdurur', async () => {
  await assert.rejects(calis(ORNEKLER[0], { tokenButcesi: 10 }), /bütçesi/);
  const s = simulasyonSaglayici(ORNEKLER[0], () => Infinity);
  await assert.rejects(calis(ORNEKLER[0], { saglayici: { cagir: async (i) => { if (['yazar', 'tasarimci'].includes(i.ajan.id)) throw new Error('ağ koptu'); return s.cagir(i); } } }), /ağ koptu/);
  const ic = new AbortController();
  await assert.rejects(calis(ORNEKLER[0], { iptal: ic.signal, yay: (o) => { if (o.tip === 'plan') ic.abort(); } }), { name: 'AbortError' });
});

test('HTML ayıklama açıklama metnini atar, kesik belgeyi reddeder', () => {
  assert.equal(htmlAyikla('İşte:\n<!doctype html><html></html>\nBitti'), '<!doctype html><html></html>');
  assert.throws(() => htmlAyikla('<!doctype html><html>'));
});
