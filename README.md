# Ajan Ofisi

Çok ajanlı orkestrasyonu izometrik bir ofiste canlı gösteren web uygulaması. Görevi yazarsın; yönetici ajan planlar, uzmanlar çalışır, eleştirmen denetler, sonunda çalışan bir web sayfası çıkar.

**Tarayıcıda dene:** https://kavunhasan.github.io/ajan-ofisi/ (simülasyon modu; canlı mod yalnızca yerel kurulumda çalışır)

## Çalıştırma

Node.js 22.9 veya üstü gerekir.

```powershell
npm install
npm start
```

Ardından `http://localhost:4310` adresini aç. Windows'ta `baslat.bat` dosyasına çift tıklamak da yeterlidir.

## Modlar

| Mod | Ne yapar | Gereksinim |
|---|---|---|
| Simülasyon | Aynı motor çalışır, ajan metinleri hazırdır | Yok, internet de gerekmez |
| Canlı (Claude) | Her ajan çağrısı Claude API'ye gider | API anahtarı ve internet |
| Kayıt | Tamamlanmış bir canlı çalışmayı yeniden oynatır | Önceden yapılmış canlı çalışma |

### Hazır senaryolar

Her senaryo simülasyonda orkestrasyonun başka bir davranışını gösterir:

| Senaryo | Gösterdiği davranış |
|---|---|
| Kampüs kafesi | İki ajan paralel çalışır |
| Odak zamanlayıcısı | Farklı uzunlukta kollar birleşir |
| Bilgi yarışması | Araştırma sonrası paralel adım |
| Yılan oyunu | Üç ajan aynı anda başlar |
| Terim eşleştirme | Sıralı zincir, paralellik yok |
| Yapılacaklar panosu | Döngülü plan reddedilir, yönetici düzeltir |
| Parola ölçer | İlk sürüm onaylanır |
| Öğrenci bütçesi | İki tur düzeltme gerekir |
| Portfolyo | Düzeltme sınırına ulaşılır, ürün onaysız teslim edilir |

### Canlı modu açma

`.env.example` dosyasını `.env` adıyla kopyala, `ANTHROPIC_API_KEY=` satırına anahtarını yaz, sunucuyu yeniden başlat. Anahtar yalnızca sunucuda kalır, tarayıcıya gitmez. Her canlı çalışma ücretlidir; çalışma başına 200.000 token sınırı vardır. Varsayılan model `claude-opus-5-6`; `AJAN_MODEL` ile değişir.

## Dosyalar

- `public/core/orkestrator.mjs`: planlama, zamanlama, bellek, kalite döngüsü
- `public/core/ajanlar.mjs`: rol tanımları ve sistem istemleri
- `public/core/simulasyon.mjs`: simülasyon sağlayıcısı
- `public/core/senaryolar.mjs`, `senaryolar-ek.mjs`: hazır senaryolar ve ürünleri
- `claude.js`: canlı mod sağlayıcısı
- `server.js`: yerel sunucu
- `public/ofis.mjs`: ofis çizimi ve animasyon
- `public/uygulama.mjs`: paneller
- `test/`: `npm test` ile çalışan testler
