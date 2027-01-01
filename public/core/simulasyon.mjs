// Model yerine geçen sahte sağlayıcı. Motor ile arayüz aynı kalır, yalnızca "düşünen" kısım hazır metindir.
import { senaryoSec } from './senaryolar.mjs';

const SURE = { plan: 5200, is: 7000, inceleme: 5200, revizyon: 6000, teslim: 3000 };
const KARISIM = { arastirmaci: 1, yazar: 1.25, tasarimci: 0.9, gelistirici: 1.4, elestirmen: 1, yonetici: 1 };
const tahminiToken = (s) => Math.ceil(s.length / 3.2);

export function simulasyonSaglayici(gorev, hiz = () => 1) {
  const s = senaryoSec(gorev);
  const surumler = s.surumler || [false, true];
  const urun = (surum) => s.urun(surumler[Math.min(surum, surumler.length) - 1]);
  let planDenemesi = 0, sonSurum = 1;

  function yanitUret(tur, baglam) {
    if (tur === 'plan') return JSON.stringify(!planDenemesi++ && s.bozukPlan ? s.bozukPlan : s.plan);
    if (tur === 'is') return baglam.gorev.ajan === 'gelistirici' ? urun(1) : s.isler[baglam.gorev.id];
    if (tur === 'revizyon') return urun(baglam.surum);
    if (tur === 'inceleme') {
      sonSurum = baglam.surum;
      const kaldi = baglam.denetim.filter((d) => !d.gecti);
      return JSON.stringify({
        onay: !kaldi.length,
        puan: Math.round((100 * (baglam.denetim.length - kaldi.length)) / baglam.denetim.length),
        ozet: kaldi.length ? `${kaldi.length} denetim maddesi kaldı, düzeltme gerekli.` : 'Bütün denetimler geçti, ürün teslim edilebilir.',
        sorunlar: kaldi.map((d) => ({ sorun: `${d.ad}: kaldı.`, duzeltme: d.duzeltme })),
      });
    }
    return baglam.onay
      ? `${s.plan.baslik} hazır. ${sonSurum === 1 ? 'İlk sürüm bütün denetimlerden geçti, düzeltme gerekmedi.' : `${sonSurum - 1} düzeltme turundan sonra ${sonSurum}. sürüm bütün maddelerden geçti.`}`
      : `${s.plan.baslik} üretildi ancak kalite onayı alamadı; açık sorunlar inceleme kaydında.`;
  }

  return {
    async cagir({ ajan, tur, sistem, mesaj, baglam, iptal, parca }) {
      const metin = yanitUret(tur, baglam);
      const adim = 24, sure = SURE[tur] * KARISIM[ajan.id];
      for (let i = 0; i < adim; i++) {
        const ara = sure / adim / hiz();
        if (ara > 0) await new Promise((r) => setTimeout(r, ara));
        if (iptal.aborted) break;
        parca(metin.slice((metin.length * i) / adim, (metin.length * (i + 1)) / adim));
      }
      return { metin, model: 'simülasyon', kullanim: { girdi: tahminiToken(sistem + mesaj), cikti: tahminiToken(metin) } };
    },
  };
}
