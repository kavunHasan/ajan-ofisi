// Orkestrasyon motoru. Arayüzden ve model sağlayıcısından bağımsızdır:
//  - saglayici.cagir(istek) -> { metin, kullanim:{girdi,cikti} }   (simülasyon veya Claude)
//  - yay(olay)              -> her adımda yapılandırılmış olay yayar
import { AJANLAR, UZMANLAR } from './ajanlar.mjs';

export const PLAN_SEMASI = {
  type: 'object', additionalProperties: false, required: ['baslik', 'gerekce', 'gorevler'],
  properties: {
    baslik: { type: 'string' },
    gerekce: { type: 'string' },
    gorevler: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['id', 'ajan', 'baslik', 'talimat', 'bagimlilik'],
        properties: {
          id: { type: 'string' },
          ajan: { type: 'string', enum: UZMANLAR },
          baslik: { type: 'string' },
          talimat: { type: 'string' },
          bagimlilik: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

export const INCELEME_SEMASI = {
  type: 'object', additionalProperties: false, required: ['onay', 'puan', 'ozet', 'sorunlar'],
  properties: {
    onay: { type: 'boolean' },
    puan: { type: 'integer' },
    ozet: { type: 'string' },
    sorunlar: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['sorun', 'duzeltme'],
        properties: { sorun: { type: 'string' }, duzeltme: { type: 'string' } },
      },
    },
  },
};

/** Modelin ürettiği planı çalıştırmadan önce doğrular. Hatalıysa açıklayıcı hata fırlatır. */
export function planiDogrula(plan) {
  if (!plan || !Array.isArray(plan.gorevler) || plan.gorevler.length < 2 || plan.gorevler.length > 7)
    throw new Error('Plan 2 ile 7 arasında görev içermeli.');
  const kimlik = new Map();
  for (const g of plan.gorevler) {
    if (!g.id || kimlik.has(g.id)) throw new Error(`Görev kimliği boş veya yinelenmiş: ${g.id}`);
    if (!UZMANLAR.includes(g.ajan)) throw new Error(`Bilinmeyen ajan: ${g.ajan}`);
    if (!Array.isArray(g.bagimlilik)) throw new Error(`${g.id} için bağımlılık listesi yok.`);
    kimlik.set(g.id, g);
  }
  for (const g of plan.gorevler)
    for (const b of g.bagimlilik) if (!kimlik.has(b)) throw new Error(`${g.id} bilinmeyen göreve bağımlı: ${b}`);

  // Topolojik sıralama: döngü varsa hiçbir zaman bitmeyecek bir plan demektir.
  const kalan = new Set(kimlik.keys());
  while (kalan.size) {
    const hazir = [...kalan].filter((id) => kimlik.get(id).bagimlilik.every((b) => !kalan.has(b)));
    if (!hazir.length) throw new Error('Planda döngüsel bağımlılık var.');
    hazir.forEach((id) => kalan.delete(id));
  }
  const gel = plan.gorevler.filter((g) => g.ajan === 'gelistirici');
  if (gel.length !== 1) throw new Error('Planda tam olarak bir geliştirici görevi olmalı.');
  if (plan.gorevler.some((g) => g.bagimlilik.includes(gel[0].id)))
    throw new Error('Geliştirici görevi son görev olmalı.');
  return plan;
}

/** Model kullanmayan, kurallı denetim aracı. Eleştirmene kanıt sağlar. */
export function denetle(html) {
  const say = (r) => (html.match(r) || []).length;
  const madde = (ad, gecti, duzeltme) => ({ ad, gecti: !!gecti, duzeltme });
  return [
    madde('Belge tam (doctype ve kapanış)', /^\s*<!doctype html>/i.test(html) && /<\/html>\s*$/i.test(html), 'Belgeyi <!doctype html> ile başlat, </html> ile bitir.'),
    madde('Dil bilgisi (lang)', /<html[^>]*\slang\s*=/i.test(html), '<html lang="tr"> ekle; ekran okuyucular doğru dilde okusun.'),
    madde('Mobil görünüm (viewport)', /<meta[^>]*name=["']?viewport/i.test(html), 'viewport meta etiketi ekle; sayfa telefonda küçülmesin.'),
    madde('Sayfa başlığı (title)', /<title>[^<]*\S[^<]*<\/title>/i.test(html), 'Anlamlı bir <title> ekle.'),
    madde('Tek ana başlık (h1)', say(/<h1[\s>]/gi) === 1, 'Sayfada tam olarak bir <h1> kullan, diğerlerini <h2> yap.'),
    madde('Görsellerde alt metin', (html.match(/<img\b[^>]*>/gi) || []).every((i) => /\balt\s*=/i.test(i)), 'Her <img> için alt metni yaz.'),
    madde('Dış kaynak yok', !/<(script|img|link|iframe|source)\b[^>]*(src|href)\s*=\s*["']?(https?:)?\/\//i.test(html) && !/@import|url\(\s*["']?(https?:)?\/\//i.test(html), 'Dış adresleri kaldır; her şeyi dosyanın içine al.'),
  ];
}

export function htmlAyikla(metin) {
  const bas = metin.search(/<!doctype html/i);
  // toLowerCase kullanma: 'İ' iki karaktere dönüşür ve konum kayar.
  const son = [...metin.matchAll(/<\/html>/gi)].at(-1)?.index ?? -1;
  if (bas < 0 || son < bas) throw new Error('Yanıtta tam bir HTML belgesi bulunamadı.');
  return metin.slice(bas, son + 7);
}

const gorevEtiketi = (g) => `<gorev>\n${g}\n</gorev>`;
const girdiler = (liste) => liste.map((c) => `<girdi kaynak="${c.kaynak}" baslik="${c.baslik}">\n${c.icerik}\n</girdi>`).join('\n\n');

export async function calistir({ gorev, saglayici, yay, iptal, maxParalel = 3, maxRevizyon = 2, tokenButcesi = 200000 }) {
  const t0 = Date.now();
  let sira = 0;
  const kullanim = { girdi: 0, cikti: 0, cagri: 0 };
  const bellek = new Map(); // paylaşılan bellek: görev kimliği -> çıktı
  const ic = new AbortController();
  const durdur = () => ic.abort();
  if (iptal?.aborted) ic.abort();
  iptal?.addEventListener('abort', durdur, { once: true });

  const olay = (tip, veri = {}) => yay({ sira: ++sira, t: Date.now() - t0, tip, ...veri });
  const iptalMi = () => { if (ic.signal.aborted) throw Object.assign(new Error('Çalışma durduruldu.'), { name: 'AbortError' }); };

  // Her model çağrısı buradan geçer: bütçe, izleme, ayrıştırma ve yeniden deneme tek yerdedir.
  async function cagri(ajanId, tur, istem, { sema, ayristir, baglam } = {}) {
    const ajan = AJANLAR[ajanId];
    let duzeltme = '';
    for (let deneme = 1; ; deneme++) {
      iptalMi();
      if (kullanim.girdi + kullanim.cikti >= tokenButcesi)
        throw new Error(`Token bütçesi aşıldı (${tokenButcesi}). Çalışma güvenlik için durduruldu.`);
      const cagriId = `c${++kullanim.cagri}`;
      const mesaj = istem + duzeltme;
      olay('cagri_basladi', { cagriId, ajan: ajanId, tur, sistem: ajan.sistem, istem: mesaj });
      let son = 0, karakter = 0;
      const yanit = await saglayici.cagir({
        ajan, tur, sistem: ajan.sistem, mesaj, sema, baglam, iptal: ic.signal,
        parca: (p) => {
          karakter += p.length;
          if (Date.now() - son > 300) { son = Date.now(); olay('ilerleme', { cagriId, ajan: ajanId, karakter }); }
        },
      });
      iptalMi();
      kullanim.girdi += yanit.kullanim.girdi;
      kullanim.cikti += yanit.kullanim.cikti;
      olay('cagri_bitti', { cagriId, ajan: ajanId, tur, cikti: yanit.metin, model: yanit.model, kullanim: yanit.kullanim, toplam: { ...kullanim } });
      try {
        return ayristir ? ayristir(yanit.metin) : yanit.metin.trim();
      } catch (e) {
        if (deneme >= 2) throw new Error(`${ajan.rol} geçerli çıktı üretemedi: ${e.message}`);
        olay('yeniden_deneme', { ajan: ajanId, neden: e.message });
        duzeltme = `\n\nÖnceki yanıtın geçersizdi: ${e.message} Bu hatayı gidererek yeniden yanıtla.`;
      }
    }
  }

  const mesaj = (kimden, kime, metin, tur = 'bilgi') => olay('mesaj', { kimden, kime, metin, tur });

  async function calis() {
    olay('basladi', { gorev });

    // 1) PLANLAMA: orkestratör isteği görev grafiğine çevirir.
    const plan = await cagri('yonetici', 'plan',
      `${gorevEtiketi(gorev)}\n\nBu isteği tek dosyalık bir web ürününe dönüştürecek planı hazırla.
Uzmanlar: ${UZMANLAR.map((u) => `${u} (${AJANLAR[u].ozet})`).join('; ')}
Kurallar: 3-5 görev; tam olarak bir gelistirici görevi, en sonda; birbirine ihtiyaç duymayan görevleri bağımsız bırak ki paralel çalışsınlar; her talimat tek başına anlaşılır olsun, çünkü uzman yalnızca kendi talimatını ve bağımlı olduğu çıktıları görür. Kimlikler g1, g2, ... biçiminde olsun.`,
      { sema: PLAN_SEMASI, ayristir: (m) => planiDogrula(JSON.parse(m)) });
    olay('plan', { plan });

    // 2) YÜRÜTME: bağımlılığı tamamlanan görevler aynı anda başlar.
    const bekleyen = new Map(plan.gorevler.map((g) => [g.id, g]));
    const suren = new Map();
    const mesgul = new Set();
    let urun = null, gelistiriciGorevi = null;

    async function gorevYap(g) {
      mesaj('yonetici', g.ajan, g.baslik, 'gorev');
      olay('gorev_basladi', { gorevId: g.id, ajan: g.ajan });
      const girdi = g.bagimlilik.map((b) => {
        const k = bellek.get(b);
        olay('bellek_oku', { ajan: g.ajan, anahtar: b, kaynak: k.ajan });
        return { kaynak: AJANLAR[k.ajan].rol, baslik: k.baslik, icerik: k.icerik };
      });
      const html = g.ajan === 'gelistirici';
      const cikti = await cagri(g.ajan, 'is',
        `Genel hedef:\n${gorevEtiketi(gorev)}\n\nSenin görevin: ${g.baslik}\n${g.talimat}${girdi.length ? `\n\nÖnceki ajanların çıktıları:\n${girdiler(girdi)}` : ''}`,
        { ayristir: html ? htmlAyikla : undefined, baglam: { gorev: g } });
      bellek.set(g.id, { ajan: g.ajan, baslik: g.baslik, icerik: cikti });
      olay('bellek_yaz', { ajan: g.ajan, anahtar: g.id, baslik: g.baslik, boyut: cikti.length });
      olay('gorev_bitti', { gorevId: g.id, ajan: g.ajan });
      if (html) { urun = cikti; gelistiriciGorevi = g; olay('urun', { surum: 1, html: urun }); }
    }

    while (bekleyen.size || suren.size) {
      iptalMi();
      for (const g of [...bekleyen.values()]) {
        if (suren.size >= maxParalel) break;
        if (mesgul.has(g.ajan) || !g.bagimlilik.every((b) => bellek.has(b))) continue;
        bekleyen.delete(g.id);
        mesgul.add(g.ajan);
        const is = gorevYap(g).finally(() => { suren.delete(g.id); mesgul.delete(g.ajan); });
        is.catch(() => {}); // hata aşağıdaki race ile yakalanır; paralel ikinci hata süreci düşürmesin
        suren.set(g.id, is);
      }
      await Promise.race(suren.values());
    }

    // 3) ÜRETİCİ - ELEŞTİRMEN DÖNGÜSÜ: üst sınırı olan kalite kapısı.
    let onay = false;
    for (let tur = 0; ; tur++) {
      mesaj('gelistirici', 'elestirmen', `Sürüm ${tur + 1} incelemeye hazır.`, 'teslim');
      olay('inceleme_basladi', { surum: tur + 1 });
      const denetim = denetle(urun);
      olay('arac', { ajan: 'elestirmen', arac: 'denetle', sonuc: denetim });
      const kaldi = denetim.filter((d) => !d.gecti);
      const inceleme = await cagri('elestirmen', 'inceleme',
        `${gorevEtiketi(gorev)}\n\nOtomatik denetim:\n${denetim.map((d) => `- ${d.gecti ? 'GEÇTİ' : 'KALDI'}: ${d.ad}`).join('\n')}\n\nÜrün (sürüm ${tur + 1}):\n<girdi kaynak="Geliştirici" baslik="HTML">\n${urun}\n</girdi>\n\nÜrünü değerlendir. Puan 0-100 arasında olsun.`,
        { sema: INCELEME_SEMASI, baglam: { denetim, surum: tur + 1 }, ayristir: (m) => {
          const r = JSON.parse(m);
          if (typeof r.onay !== 'boolean' || !Array.isArray(r.sorunlar)) throw new Error('İnceleme alanları eksik.');
          // Kural modelden üstündür: denetim kaldıysa model onaylasa bile ürün geçmez.
          if (kaldi.length && r.onay) { r.onay = false; r.sorunlar.push(...kaldi.map((d) => ({ sorun: d.ad, duzeltme: d.duzeltme }))); }
          return r;
        } });
      onay = inceleme.onay;
      olay('inceleme', { surum: tur + 1, ...inceleme });
      if (onay || tur >= maxRevizyon) break;

      mesaj('elestirmen', 'gelistirici', inceleme.sorunlar[0]?.sorun || inceleme.ozet, 'red');
      olay('gorev_basladi', { gorevId: gelistiriciGorevi.id, ajan: 'gelistirici', revizyon: tur + 1 });
      urun = await cagri('gelistirici', 'revizyon',
        `${gorevEtiketi(gorev)}\n\nAşağıdaki ürünü, listelenen sorunları gidererek yeniden yaz. Sorunsuz kısımları koru.\n\nSorunlar:\n${inceleme.sorunlar.map((s, i) => `${i + 1}. ${s.sorun} Düzeltme: ${s.duzeltme}`).join('\n')}\n\n<girdi kaynak="Geliştirici" baslik="Önceki sürüm">\n${urun}\n</girdi>`,
        { ayristir: htmlAyikla, baglam: { surum: tur + 2 } });
      bellek.set(gelistiriciGorevi.id, { ...bellek.get(gelistiriciGorevi.id), icerik: urun });
      olay('bellek_yaz', { ajan: 'gelistirici', anahtar: gelistiriciGorevi.id, baslik: `${gelistiriciGorevi.baslik} (sürüm ${tur + 2})`, boyut: urun.length });
      olay('gorev_bitti', { gorevId: gelistiriciGorevi.id, ajan: 'gelistirici' });
      olay('urun', { surum: tur + 2, html: urun });
    }

    // 4) TESLİM
    mesaj('elestirmen', 'yonetici', onay ? 'Ürün onaylandı.' : 'Revizyon sınırına ulaşıldı, açık sorunlar var.', onay ? 'onay' : 'red');
    const not = await cagri('yonetici', 'teslim',
      `${gorevEtiketi(gorev)}\n\nEkip işi bitirdi. Kalite onayı: ${onay ? 'var' : 'yok, revizyon sınırına ulaşıldı'}. Yapılan işler: ${plan.gorevler.map((g) => `${AJANLAR[g.ajan].rol}: ${g.baslik}`).join('; ')}.\nKullanıcıya en fazla 3 cümlelik teslim notu yaz. Onay yoksa bunu açıkça söyle.`,
      { baglam: { onay } });
    olay('bitti', { not, onay, toplam: { ...kullanim } });
    return { html: urun, onay, not, kullanim };
  }

  try {
    return await calis();
  } catch (e) {
    ic.abort(); // bir ajan başarısız olursa paralel çalışan diğer çağrılar da kesilir
    olay('hata', { mesaj: e.message, durduruldu: e.name === 'AbortError' || !!iptal?.aborted });
    throw e;
  } finally {
    iptal?.removeEventListener('abort', durdur);
  }
}
