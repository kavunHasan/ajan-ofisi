// Simülasyon modunun hazır senaryoları. Metinler önceden yazılmıştır; model çağrılmaz.
// Çoğu ürünün ilk sürümünde bilerek bırakılmış kusurlar vardır: denetim aracı bunları gerçekten yakalar.
import { iskelet } from './iskelet.mjs';
import { yilan, eslestirme, butce, pano, parola, portfolyo } from './senaryolar-ek.mjs';

const kacir = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const kafe = {
  anahtar: /kafe|kahve|cafe|restoran|menü/i,
  plan: {
    baslik: 'Kampüs kafesi tanıtım sayfası',
    gerekce: 'Metin ve tasarım birbirini beklemez; ikisi araştırmadan sonra paralel yürür, geliştirici ikisini birleştirir.',
    gorevler: [
      { id: 'g1', ajan: 'arastirmaci', baslik: 'Hedef kitleyi çıkar', talimat: 'Kampüs kafesine gelen öğrencilerin sayfada aradığı bilgileri listele.', bagimlilik: [] },
      { id: 'g2', ajan: 'yazar', baslik: 'Sayfa metinlerini yaz', talimat: 'Başlık, kısa tanıtım ve menü açıklamalarını yaz.', bagimlilik: ['g1'] },
      { id: 'g3', ajan: 'tasarimci', baslik: 'Renk ve yerleşimi belirle', talimat: 'Palet, yazı tipi ve bölüm düzenini belirle.', bagimlilik: ['g1'] },
      { id: 'g4', ajan: 'gelistirici', baslik: 'Sayfayı kodla', talimat: 'Metin ve tasarımı tek HTML dosyasında birleştir; menüye filtre ekle.', bagimlilik: ['g2', 'g3'] },
    ],
  },
  isler: {
    g1: 'Hedef kitle: ders arasında gelen öğrenciler.\n- İlk baktıkları: açık mı, ne var, nerede oturulur.\n- Menü sıcak / soğuk / yiyecek diye ayrılmalı.\n- Sayfa çoğunlukla telefondan açılır.\n- Fiyatlar bilinmiyor; örnek olarak işaretlenmeli.',
    g2: 'Başlık: Ders arası, kahve sırası\nTanıtım: Kütüphanenin yanında; sessiz masalar, bol priz, taze kahve.\nMenü: Filtre kahve, Latte, Soğuk demleme, Ev yapımı limonata, Peynirli tost, Havuçlu kek\nDüğmeler: Tümü, Sıcak, Soğuk, Yiyecek',
    g3: 'Palet: koyu yeşil #173F35, nane #BFE3D0, mercan #FF7A59, beyaz.\nYazı: Segoe UI; başlık 48-72 px kalın.\nYerleşim: üstte tam genişlikte tanıtım, altta kart ızgarası.\nEtkileşim: kategori düğmeleri kartları süzer, seçili düğme dolu görünür.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Kampüs Kafe',
    css: `body{color:#173F35;background:#fff}
header{background:#173F35;color:#fff;padding:64px 8vw}
h1{font-size:clamp(38px,7vw,76px);line-height:1.02;max-width:11ch}
header p{max-width:44ch;margin-top:18px;color:#BFE3D0;font-size:19px}
main{padding:44px 8vw}
.f{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0}
.f button{border:2px solid #173F35;background:#fff;color:#173F35;padding:8px 18px;border-radius:99px}
.f button[aria-pressed=true]{background:#173F35;color:#fff}
.m{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}
.k{background:#E9F5EF;border-radius:16px;padding:20px}.k b{display:block;font-size:20px}
.k span{display:inline-block;margin-top:12px;font-weight:700;color:#B5391A}.k[hidden]{display:none}
h1.alt,h2{font-size:32px;max-width:none}`,
    govde: `<header><h1>Ders arası, kahve sırası</h1><p>Kütüphanenin yanında; sessiz masalar, bol priz, taze kahve.</p></header>
<main><${duzgun ? 'h2' : 'h1 class="alt"'}>Menü</${duzgun ? 'h2' : 'h1'}><p>Fiyatlar örnektir.</p>
<div class="f" id="f"></div><div class="m" id="m"></div></main>`,
    js: `const M=[["Filtre kahve","Günün çekirdeği","Sıcak",60],["Latte","Çift shot, ipeksi süt","Sıcak",85],["Soğuk demleme","16 saat demlendi","Soğuk",90],["Ev yapımı limonata","Naneli","Soğuk",70],["Peynirli tost","Kaşar, domates","Yiyecek",95],["Havuçlu kek","Cevizli","Yiyecek",75]];
const f=document.getElementById("f"),m=document.getElementById("m");
m.innerHTML=M.map(x=>'<div class="k" data-t="'+x[2]+'"><b>'+x[0]+'</b>'+x[1]+'<br><span>'+x[3]+' TL</span></div>').join("");
["Tümü","Sıcak","Soğuk","Yiyecek"].forEach((t,i)=>{const b=document.createElement("button");b.textContent=t;b.setAttribute("aria-pressed",i===0);
b.onclick=()=>{[...f.children].forEach(c=>c.setAttribute("aria-pressed",c===b));[...m.children].forEach(k=>k.hidden=t!=="Tümü"&&k.dataset.t!==t)};f.append(b)});`,
  }),
};

const zamanlayici = {
  anahtar: /zaman|odak|pomodoro|sayaç|kronometre|çalışma/i,
  plan: {
    baslik: 'Odak zamanlayıcısı',
    gerekce: 'Yöntem araştırması ile görsel tasarım bağımsızdır, baştan paralel başlar. Kod ikisini de bekler.',
    gorevler: [
      { id: 'g1', ajan: 'arastirmaci', baslik: 'Çalışma döngüsünü araştır', talimat: 'Çalışma ve mola süreleri için makul varsayılanları çıkar.', bagimlilik: [] },
      { id: 'g2', ajan: 'tasarimci', baslik: 'Sayaç ekranını tasarla', talimat: 'Uzaktan okunabilen, tek bakışta anlaşılan bir sayaç ekranı tarif et.', bagimlilik: [] },
      { id: 'g3', ajan: 'yazar', baslik: 'Durum mesajlarını yaz', talimat: 'Çalışma, mola ve bitiş anları için kısa mesajlar yaz.', bagimlilik: ['g1'] },
      { id: 'g4', ajan: 'gelistirici', baslik: 'Zamanlayıcıyı kodla', talimat: 'Başlat, duraklat, sıfırla ve mod seçimi olan çalışan bir zamanlayıcı yaz.', bagimlilik: ['g1', 'g2', 'g3'] },
    ],
  },
  isler: {
    g1: 'Varsayılanlar: 25 dk çalışma, 5 dk kısa mola, 15 dk uzun mola.\n- Süre arka plan sekmesinde kaymamalı; bitiş saati üzerinden hesaplanmalı.\n- Tamamlanan tur sayısı görünmeli.',
    g2: 'Palet: gece moru #241B3A, lila #B9A5FF, limon #E6FF6B.\nMerkezde halka biçiminde ilerleme, içinde büyük rakam.\nRakamlar sabit genişlikte olsun ki titremesin.\nTek ana düğme: Başlat / Duraklat.',
    g3: 'Çalışma: Tek işe odaklan.\nKısa mola: Ayağa kalk, su iç.\nUzun mola: Ekrandan uzaklaş.\nBitiş: Süre doldu, tur tamam.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Odak Zamanlayıcısı',
    css: `body{min-height:100vh;background:#241B3A;color:#fff;display:grid;place-items:center;text-align:center;padding:24px}
h1{font-size:24px;color:#B9A5FF}.r{position:relative;width:min(72vw,300px);margin:22px auto}
svg{display:block;transform:rotate(-90deg)}circle{fill:none;stroke-width:9}
#s{position:absolute;inset:0;display:grid;place-items:center;font-size:64px;font-weight:700;font-variant-numeric:tabular-nums}
.b{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px}
button{border:0;border-radius:12px;padding:11px 20px;background:#3B2F5C;color:#fff}button:focus-visible{outline-color:#fff}
#go{background:#E6FF6B;color:#241B3A;font-weight:700}button[aria-pressed=true]{background:#B9A5FF;color:#241B3A}`,
    govde: `<main><h1>Odak Zamanlayıcısı</h1><div class="b" id="mod"></div>
<div class="r"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" stroke="#3B2F5C"/><circle id="h" cx="60" cy="60" r="52" stroke="#E6FF6B" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/></svg><div id="s" role="timer">25:00</div></div>
<p id="d" aria-live="polite">Tek işe odaklan.</p><p>Tamamlanan tur: <b id="n">0</b></p>
<div class="b"><button id="go">Başlat</button><button id="z">Sıfırla</button></div></main>`,
    js: `const $=i=>document.getElementById(i),K=[["Çalışma",25,"Tek işe odaklan."],["Kısa mola",5,"Ayağa kalk, su iç."],["Uzun mola",15,"Ekrandan uzaklaş."]];
let k=0,kalan=K[0][1]*60,son=0,t=null,n=0;
const ciz=()=>{const s=Math.max(0,Math.ceil(kalan));$("s").textContent=String(s/60|0).padStart(2,"0")+":"+String(s%60).padStart(2,"0");$("h").style.strokeDashoffset=100-100*kalan/(K[k][1]*60)};
const dur=()=>{clearInterval(t);t=null;$("go").textContent="Başlat"};
const sec=i=>{dur();k=i;kalan=K[i][1]*60;$("d").textContent=K[i][2];[...$("mod").children].forEach((b,j)=>b.setAttribute("aria-pressed",i===j));ciz()};
K.forEach((x,i)=>{const b=document.createElement("button");b.textContent=x[0];b.onclick=()=>sec(i);$("mod").append(b)});
$("go").onclick=()=>{if(t)return dur();if(kalan<=0)sec(k);son=Date.now()+kalan*1000;$("go").textContent="Duraklat";
t=setInterval(()=>{kalan=(son-Date.now())/1000;if(kalan<=0){kalan=0;dur();if(k===0)$("n").textContent=++n;$("d").textContent="Süre doldu, tur tamam."}ciz()},200)};
$("z").onclick=()=>sec(k);sec(0);`,
  }),
};

const quiz = {
  anahtar: /quiz|bilgi(?!say)|yarışma|test|soru|sınav/i,
  plan: {
    baslik: 'Ajanlar bilgi yarışması',
    gerekce: 'Önce konu kapsamı netleşmeli; soru yazımı ve arayüz tasarımı sonra paralel ilerler.',
    gorevler: [
      { id: 'g1', ajan: 'arastirmaci', baslik: 'Konu kapsamını belirle', talimat: 'Çok ajanlı sistemlerde bilinmesi gereken temel kavramları seç.', bagimlilik: [] },
      { id: 'g2', ajan: 'yazar', baslik: 'Soruları yaz', talimat: 'Dört seçenekli beş soru ve kısa açıklamalar yaz.', bagimlilik: ['g1'] },
      { id: 'g3', ajan: 'tasarimci', baslik: 'Yarışma ekranını tasarla', talimat: 'Sınıfta projeksiyondan okunacak bir soru ekranı tarif et.', bagimlilik: ['g1'] },
      { id: 'g4', ajan: 'gelistirici', baslik: 'Yarışmayı kodla', talimat: 'Puan tutan ve açıklama gösteren yarışmayı yaz.', bagimlilik: ['g2', 'g3'] },
    ],
  },
  isler: {
    g1: 'Kapsam: orkestratörün görevi, paralel çalışma koşulu, paylaşılan bellek, MCP ve üretici-eleştirmen döngüsü.\nDüzey: dersi bir kez dinlemiş lisans öğrencisi.',
    g2: '1. Orkestratörün ana görevi nedir?\n2. İki görev ne zaman paralel çalışabilir?\n3. MCP neyi standartlaştırır?\n4. Eleştirmen döngüsüne neden sınır konur?\n5. Uzman ajana neden tüm geçmiş verilmez?\nHer sorunun altında tek cümlelik açıklama.',
    g3: 'Palet: petrol #0B4F6C, buz #E8F4F8, turuncu #FF8C42.\nSoru üstte büyük, seçenekler tek sütunda geniş düğmeler.\nDoğru yeşil, yanlış kırmızı; ayrıca işaretle belirt, yalnızca renge güvenme.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Ajanlar Bilgi Yarışması',
    css: `body{background:#0B4F6C;min-height:100vh;display:grid;place-items:center;padding:20px;color:#0B2C3A}
main{background:#fff;border-radius:22px;padding:30px;width:min(680px,100%)}
h1{font-size:18px;color:#0B4F6C}#q{font-size:27px;font-weight:700;line-height:1.25;margin:14px 0 20px}
#o{display:grid;gap:10px}#o button,#i{border:2px solid #CFE5EE;background:#E8F4F8;border-radius:12px;padding:13px 16px;text-align:left;color:inherit}
#o .d{background:#D5F2DE;border-color:#2B8A4B}#o .y{background:#FBDAD7;border-color:#B3261E}
#a{min-height:50px;margin:16px 0}#i{background:#FF8C42;border-color:#FF8C42;font-weight:700}`,
    govde: `<main><h1>Ajanlar Bilgi Yarışması <span id="p"></span></h1><div id="q"></div><div id="o"></div><p id="a" aria-live="polite"></p><button id="i">Sonraki</button></main>`,
    js: `const S=[["Orkestratörün ana görevi nedir?",["Görevi bölüp uzmanlara dağıtmak","Bütün kodu yazmak","Modeli eğitmek","Veritabanını yedeklemek"],0,"Orkestratör planlar, dağıtır ve birleştirir."],
["İki görev ne zaman paralel çalışabilir?",["Her zaman","Birbirinin çıktısına ihtiyaç duymadıklarında","Yalnızca aynı ajandaysa","Hiçbir zaman"],1,"Bağımlılık yoksa bekleme de yoktur."],
["MCP neyi standartlaştırır?",["Model ağırlıklarını","Ekran kartı sürücülerini","Modelin araç ve verilere bağlanmasını","HTML sürümlerini"],2,"Araç bağlantısı için ortak bir protokoldür."],
["Eleştirmen döngüsüne neden sınır konur?",["Renkler bozulmasın diye","Model yorulmasın diye","Kural böyle diye","Maliyet ve süre sonsuza gitmesin diye"],3,"Sınır yoksa iki ajan sonsuza dek tartışabilir."],
["Uzman ajana neden tüm geçmiş verilmez?",["Odak dağılmasın ve token harcanmasın diye","Gizli olduğu için","Dosya çok büyük olduğu için","Yasak olduğu için"],0,"Dar bağlam hem ucuzdur hem odağı korur."]];
const $=i=>document.getElementById(i);let n=0,p=0,c=false;
function goster(){c=false;const s=S[n];$("p").textContent="· Soru "+(n+1)+"/"+S.length+" · Puan "+p;$("q").textContent=s[0];$("a").textContent="";$("i").hidden=true;$("o").innerHTML="";
s[1].forEach((t,j)=>{const b=document.createElement("button");b.textContent=t;b.onclick=()=>{if(c)return;c=true;if(j===s[2])p++;[...$("o").children].forEach((x,z)=>{if(z===s[2]){x.className="d";x.textContent="✓ "+x.textContent}else if(z===j){x.className="y";x.textContent="✗ "+x.textContent}});
$("a").textContent=s[3];$("i").textContent=n===S.length-1?"Sonucu gör":"Sonraki";$("i").hidden=false;$("i").focus()};$("o").append(b)})}
$("i").onclick=()=>{if(n<S.length-1){n++;goster()}else if($("o").children.length){$("p").textContent="";$("q").textContent="Puanın: "+p+" / "+S.length;$("o").innerHTML="";$("a").textContent=p>3?"Orkestra şefi olmaya hazırsın.":"Bir tur daha?";$("i").textContent="Yeniden başla"}else{n=p=0;goster()}};goster();`,
  }),
};

const genel = (gorev) => {
  const b = kacir(gorev.replace(/\s+/g, ' ').trim().slice(0, 90));
  return {
    plan: {
      baslik: gorev.trim().slice(0, 60),
      gerekce: 'Serbest görev: simülasyon genel amaçlı bir tanıtım sayfası planı uygular.',
      gorevler: kafe.plan.gorevler.map((g, i) => ({ ...g, baslik: ['Gereksinimleri çıkar', 'Metinleri yaz', 'Görsel dili belirle', 'Sayfayı kodla'][i], talimat: ['İstek için temel gereksinimleri listele.', 'Başlık ve açıklamaları yaz.', 'Palet ve yerleşimi belirle.', 'Metin ve tasarımı birleştir.'][i] })),
    },
    isler: {
      g1: `İstek: ${gorev}\n- Ziyaretçi ilk ekranda ne olduğunu anlamalı.\n- Tek bir ana eylem olmalı.\n- İçerik örnektir; gerçek içerik canlı modda üretilir.`,
      g2: 'Başlık: isteğin kendisi.\nÜç kısa bölüm: Ne sunuyor, Kimin için, Nasıl başlanır.\nDüğme: Başla',
      g3: 'Palet: lacivert #14213D, sarı #FCA311, beyaz.\nYerleşim: büyük başlık, altında üç sütun.',
    },
    urun: (duzgun) => iskelet({
      duzgun, baslik: b,
      css: `body{color:#14213D;background:#fff}header{background:#14213D;color:#fff;padding:72px 8vw}
h1{font-size:clamp(32px,5vw,60px);line-height:1.1;max-width:20ch}header p{margin:18px 0 26px;color:#D7DEEC}
button{background:#FCA311;border:0;border-radius:12px;padding:13px 26px;font-weight:700;color:#14213D}button:focus-visible{outline-color:#fff}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:28px;padding:48px 8vw}h2{font-size:22px}`,
      govde: `<header><h1>${b}</h1><p>Bu sayfa simülasyon modunda hazır şablonla üretildi.</p><button id="x">Başla</button></header>
<main><section><h2>Ne sunuyor?</h2><p>İsteğin özeti burada yer alır.</p></section><section><h2>Kimin için?</h2><p>Hedef kitle bölümü.</p></section><section><h2>Nasıl başlanır?</h2><p id="y">Yukarıdaki düğmeye bas.</p></section></main>`,
      js: `document.getElementById("x").onclick=()=>{document.getElementById("y").textContent="Gerçek içerik için canlı modu dene."};`,
    }),
  };
};

// Görevi verilen sırayla dener; dar anahtarlar geniş olanlardan önce gelir.
const SIRA = [portfolyo, parola, butce, pano, eslestirme, quiz, yilan, zamanlayici, kafe];
export const senaryoSec = (gorev) => {
  const kucuk = gorev.toLocaleLowerCase('tr'); // 'İ' ve 'I' harfleri /i bayrağıyla eşleşmez
  return SIRA.find((s) => s.anahtar.test(gorev) || s.anahtar.test(kucuk)) || genel(gorev);
};

/** Arayüzdeki hazır senaryolar. `gosterir`, simülasyonda izlenecek orkestrasyon davranışıdır. */
export const SENARYOLAR = [
  { ad: 'Kampüs kafesi', gosterir: 'iki ajan paralel', gorev: 'Kampüs kafesi için menülü bir tanıtım sayfası yap' },
  { ad: 'Odak zamanlayıcısı', gosterir: 'farklı uzunlukta kollar', gorev: 'Ders çalışırken kullanacağım bir odak zamanlayıcısı yap' },
  { ad: 'Bilgi yarışması', gosterir: 'araştırma sonrası paralel', gorev: 'Çok ajanlı sistemler hakkında bir bilgi yarışması yap' },
  { ad: 'Yılan oyunu', gosterir: 'üç ajan aynı anda', gorev: 'Tarayıcıda oynanan bir yılan oyunu yap' },
  { ad: 'Terim eşleştirme', gosterir: 'sıralı zincir', gorev: 'Ajan terimleri için İngilizce-Türkçe eşleştirme oyunu yap' },
  { ad: 'Yapılacaklar panosu', gosterir: 'hatalı plan yakalanır', gorev: 'Küçük bir ekip için yapılacaklar panosu yap' },
  { ad: 'Parola ölçer', gosterir: 'ilk seferde onay', gorev: 'Parolanın ne kadar güçlü olduğunu gösteren bir araç yap' },
  { ad: 'Öğrenci bütçesi', gosterir: 'iki tur düzeltme', gorev: 'Öğrenciler için aylık bütçe hesaplayıcısı yap' },
  { ad: 'Portfolyo', gosterir: 'onay alamayan ürün', gorev: 'Staj başvurusu için kişisel portfolyo sayfası yap' },
];
export const ORNEKLER = SENARYOLAR.map((s) => s.gorev);
