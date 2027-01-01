// Her biri orkestrasyonun farklı bir davranışını gösteren ek senaryolar.
//  - surumler:  geliştiricinin sırayla teslim ettiği sürümler; değer urun() işlevine verilir (varsayılan: [false, true])
//  - bozukPlan: yöneticinin ilk denemede verdiği geçersiz plan; motor bunu gerçekten reddeder
import { iskelet } from './iskelet.mjs';

const g = (id, ajan, baslik, talimat, bagimlilik = []) => ({ id, ajan, baslik, talimat, bagimlilik });

// Üç uzman da baştan paralel başlar.
export const yilan = {
  anahtar: /yılan|snake|oyun/i,
  plan: {
    baslik: 'Yılan oyunu',
    gerekce: 'Kurallar, metinler ve görünüm birbirini beklemez; üç uzman aynı anda başlar, geliştirici hepsini birleştirir.',
    gorevler: [
      g('g1', 'arastirmaci', 'Oyun kurallarını çıkar', 'Klasik yılan oyununun kurallarını, hız artışını ve kontrolleri listele.'),
      g('g2', 'yazar', 'Oyun metinlerini yaz', 'Başlangıç, duraklatma ve oyun sonu mesajlarını yaz.'),
      g('g3', 'tasarimci', 'Oyun alanını tasarla', 'Yılan, yem ve zemin renkleriyle ekran düzenini belirle.'),
      g('g4', 'gelistirici', 'Oyunu kodla', 'Klavye ve dokunmatik düğmelerle oynanan yılan oyununu yaz.', ['g1', 'g2', 'g3']),
    ],
  },
  isler: {
    g1: 'Kurallar:\n- Alan 16 x 16 kare.\n- Yem yenince yılan bir kare uzar, puan 1 artar, hız biraz yükselir.\n- Duvara ya da kendine çarpınca oyun biter.\n- Yılan tek hamlede ters yöne dönemez.\nKontrol: ok tuşları; telefonda ekrandaki yön düğmeleri.',
    g2: 'Başlangıç: Ok tuşlarıyla başla\nDuraklatma: Duraklatıldı\nBitiş: Oyun bitti, puanın: ...\nDüğmeler: Başlat, Duraklat, Devam et, Yeniden başla',
    g3: 'Palet: koyu lacivert #10182B, yılan nane #6EE7B7, baş beyaz, yem mercan #FF6B6B.\nYerleşim: üstte puan, ortada kare alan, altta yön düğmeleri.\nYem daire, yılan kare olsun; ayrım yalnızca renge kalmasın.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Yılan Oyunu',
    css: `body{min-height:100vh;background:#10182B;color:#fff;display:grid;place-items:center;padding:16px;text-align:center}
h1{font-size:28px}h1.puan,p.puan{font-size:18px;font-weight:400;color:#A9B8D8}
canvas{display:block;width:min(88vw,384px);height:auto;margin:12px auto;background:#1B2743;border-radius:12px}
button{border:0;border-radius:10px;background:#2B3A61;color:#fff;min-width:52px;min-height:44px;padding:8px 16px}button:focus-visible{outline-color:#fff}
#go{background:#6EE7B7;color:#10182B;font-weight:700}.y{display:grid;grid-template-columns:repeat(3,56px);gap:6px;justify-content:center;margin-top:12px}
.y button{padding:0}[data-y="0,-1"]{grid-column:2}[data-y="-1,0"]{grid-column:1}`,
    govde: `<main><h1>Yılan Oyunu</h1><${duzgun ? 'p' : 'h1'} class="puan">Puan: <b id="p">0</b></${duzgun ? 'p' : 'h1'}>
<canvas id="c" width="384" height="384" role="img" aria-label="Oyun alanı"></canvas>
<p id="d" aria-live="polite">Ok tuşlarıyla başla</p><button id="go">Başlat</button>
<div class="y"><button data-y="0,-1" aria-label="Yukarı">▲</button><button data-y="-1,0" aria-label="Sola">◀</button><button data-y="0,1" aria-label="Aşağı">▼</button><button data-y="1,0" aria-label="Sağa">▶</button></div></main>`,
    js: `const $=i=>document.getElementById(i),c=$("c").getContext("2d"),N=16,B=24;let y,yon,sira,yem,p,t=null,bitti;
const ayni=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function yemKoy(){do yem=[Math.random()*N|0,Math.random()*N|0];while(y.some(k=>ayni(k,yem)))}
function kur(){y=[[7,8],[6,8],[5,8]];yon=[1,0];sira=[];p=0;bitti=false;$("p").textContent=0;yemKoy();ciz()}
function ciz(){c.clearRect(0,0,384,384);c.fillStyle="#FF6B6B";c.beginPath();c.arc(yem[0]*B+12,yem[1]*B+12,9,0,7);c.fill();y.forEach((k,i)=>{c.fillStyle=i?"#6EE7B7":"#fff";c.fillRect(k[0]*B+1,k[1]*B+1,B-2,B-2)})}
function dur(m,d){clearTimeout(t);t=null;$("d").textContent=m;$("go").textContent=d}
function adim(){if(sira.length)yon=sira.shift();const b=[y[0][0]+yon[0],y[0][1]+yon[1]],yedi=ayni(b,yem),g=yedi?y:y.slice(0,-1);
if(b.some(v=>v<0||v>=N)||g.some(k=>ayni(k,b))){bitti=true;return dur("Oyun bitti, puanın: "+p,"Yeniden başla")}
y.unshift(b);if(yedi){$("p").textContent=++p;yemKoy()}else y.pop();ciz();t=setTimeout(adim,Math.max(80,190-p*5))}
function basla(){if(t)return;if(bitti)kur();$("d").textContent="Yemi topla";$("go").textContent="Duraklat";t=setTimeout(adim,190)}
function don(d){const s=sira.length?sira[sira.length-1]:yon;if(!bitti&&sira.length<2&&d[0]!==-s[0]&&!ayni(d,s))sira.push(d);if(!bitti)basla()}
$("go").onclick=()=>t?dur("Duraklatıldı","Devam et"):basla();
document.querySelectorAll("[data-y]").forEach(b=>b.onclick=()=>don(b.dataset.y.split(",").map(Number)));
addEventListener("keydown",e=>{const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d){e.preventDefault();don(d)}});kur();`,
  }),
};

// Her adım bir öncekini bekler; paralellik yoktur.
export const eslestirme = {
  anahtar: /eşleştir|hafıza|terim|sözlük/i,
  plan: {
    baslik: 'Terim eşleştirme oyunu',
    gerekce: 'Kartlar terim listesine, tasarım kart metinlerinin uzunluğuna bağlıdır. Her adım öncekini beklediği için iş zincir hâlinde yürür.',
    gorevler: [
      g('g1', 'arastirmaci', 'Terimleri seç', 'Çok ajanlı sistemlerden altı temel İngilizce terim seç.'),
      g('g2', 'yazar', 'Türkçe karşılıkları yaz', 'Seçilen her terim için kısa bir Türkçe karşılık yaz.', ['g1']),
      g('g3', 'tasarimci', 'Kartları tasarla', 'En uzun metnin sığacağı kart boyutunu ve durum renklerini belirle.', ['g2']),
      g('g4', 'gelistirici', 'Oyunu kodla', 'Terimle karşılığını eşleştiren kart oyununu yaz.', ['g3', 'g2']),
    ],
  },
  isler: {
    g1: 'Seçilen terimler: orchestrator, shared memory, scheduler, handoff, quality gate, context window.\nÖlçüt: derste geçmesi ve tek bir kısa karşılığının bulunması.',
    g2: 'orchestrator: orkestratör\nshared memory: paylaşılan bellek\nscheduler: zamanlayıcı\nhandoff: devretme\nquality gate: kalite kapısı\ncontext window: bağlam penceresi',
    g3: 'En uzun metin 17 karakter: kart en az 130 px genişlikte olmalı.\nPalet: mürdüm #4A1942, pudra #F7E1EC, yeşil #1E6B4A.\nKapalı kartta soru işareti, eşleşen kartta onay işareti bulunsun.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Terim Eşleştirme',
    css: `body{min-height:100vh;background:#F7E1EC;color:#4A1942;padding:28px 16px;text-align:center}
main{max-width:640px;margin:auto}h1{font-size:30px}h1.alt,p.alt{font-size:17px;font-weight:400}
#k{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin:20px 0}
#k button{height:92px;border:0;border-radius:14px;background:#4A1942;color:#fff;font-weight:600;padding:8px}
#k .a{background:#fff;color:#4A1942;box-shadow:inset 0 0 0 3px #4A1942}#k .e{background:#1E6B4A}
#y{border:2px solid #4A1942;background:none;color:inherit;border-radius:10px;padding:9px 20px;font-weight:600}`,
    govde: `<main><h1>Terim Eşleştirme</h1><${duzgun ? 'p' : 'h1'} class="alt">İngilizce terimi Türkçe karşılığıyla eşleştir.</${duzgun ? 'p' : 'h1'}>
<div id="k"></div><p id="d" aria-live="polite"></p><br><button id="y">Yeniden dağıt</button></main>`,
    js: `const T=[["orchestrator","orkestratör"],["shared memory","paylaşılan bellek"],["scheduler","zamanlayıcı"],["handoff","devretme"],["quality gate","kalite kapısı"],["context window","bağlam penceresi"]];
const $=i=>document.getElementById(i);let acik,n,bulunan,z;
function kapat(){clearTimeout(z);acik.forEach(b=>{b.className="";b.textContent="?";b.setAttribute("aria-label","Kapalı kart")});acik=[]}
function kur(){clearTimeout(z);acik=[];n=bulunan=0;$("d").textContent="Deneme: 0";$("k").innerHTML="";
const l=T.flatMap((t,i)=>t.map(m=>({i,m})));for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}
l.forEach(x=>{const b=document.createElement("button");b.textContent="?";b.setAttribute("aria-label","Kapalı kart");b.onclick=()=>{if(b.className==="e"||acik.includes(b)&&acik.length<2)return;if(acik.length===2)kapat();
b.className="a";b.textContent=x.m;b.removeAttribute("aria-label");b.no=x.i;acik.push(b);if(acik.length<2)return;n++;
if(acik[0].no===acik[1].no){acik.forEach(a=>{a.className="e";a.textContent="✓ "+a.textContent});acik=[];bulunan++}else z=setTimeout(kapat,1100);
$("d").textContent=bulunan===T.length?"Hepsini buldun, deneme: "+n:"Deneme: "+n+", bulunan: "+bulunan+"/"+T.length};$("k").append(b)})}
$("y").onclick=kur;kur();`,
  }),
};

// İlk düzeltme yarım kalır; ürün üçüncü sürümde onaylanır.
export const butce = {
  anahtar: /bütçe|harcama|gider|masraf/i,
  surumler: ['ilk', 'yarim', 'tam'],
  plan: {
    baslik: 'Öğrenci bütçe hesaplayıcısı',
    gerekce: 'Gider kalemleri belli olunca metin ve tasarım paralel yürür; hesaplama ikisinin üstüne kurulur.',
    gorevler: [
      g('g1', 'arastirmaci', 'Gider kalemlerini çıkar', 'Bir öğrencinin aylık gider türlerini listele. Tutar uydurma.'),
      g('g2', 'yazar', 'Form metinlerini yaz', 'Alan adlarını ve sonuç mesajlarını yaz.', ['g1']),
      g('g3', 'tasarimci', 'Hesap ekranını tasarla', 'Gelir, giderler ve kalan tutar için okunur bir düzen belirle.', ['g1']),
      g('g4', 'gelistirici', 'Hesaplayıcıyı kodla', 'Değer değiştikçe kalan tutarı ve dağılımı güncelleyen sayfayı yaz.', ['g2', 'g3']),
    ],
  },
  isler: {
    g1: 'Kalemler: barınma, yemek, ulaşım, ders malzemesi, eğlence.\n- Tutarlar kişiden kişiye değişir; başlangıç değerleri örnek olarak işaretlenmeli.\n- Kullanıcı en çok ay sonunda ne kalacağını merak eder.',
    g2: 'Başlık: Ay sonunu gör\nAlanlar: Aylık gelir, Barınma, Yemek, Ulaşım, Ders malzemesi, Eğlence\nArtıda: Ay sonunda elinde kalan\nEkside: Bu ay açığın var',
    g3: 'Palet: zeytin #3D4F2F, krem beyazı #FAFBF7, hardal #C98A12, uyarı #A3211A.\nSolda form, sağda büyük kalan tutar ve gider çubukları.\nTelefonda tek sütun.',
  },
  urun: (v) => iskelet({
    duzgun: v === 'tam', lang: v !== 'ilk', baslik: 'Öğrenci Bütçesi',
    css: `body{background:#FAFBF7;color:#26331C;padding:36px 6vw}h1{font-size:clamp(30px,5vw,46px);color:#3D4F2F}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:36px;margin-top:26px;max-width:900px}
label{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px}
input{font:inherit;width:120px;padding:8px 10px;border:2px solid #C5CFBA;border-radius:9px;text-align:right}
h1.alt,h2{font-size:18px;color:#26331C}#s{font-size:52px;font-weight:700;color:#3D4F2F;line-height:1.2}#s.e{color:#A3211A}
.b{margin-top:10px}.b i{display:block;height:12px;border-radius:6px;background:#C98A12;min-width:2px}`,
    govde: `<h1>Ay sonunu gör</h1><p>Tutarlar örnektir, kendi değerlerini yaz.</p>
<main><form id="f"></form><section aria-live="polite"><${v === 'ilk' ? 'h1 class="alt"' : 'h2'} id="m"></${v === 'ilk' ? 'h1' : 'h2'}><div id="s"></div><div id="b"></div></section></main>`,
    js: `const K=[["Aylık gelir",10000],["Barınma",3500],["Yemek",3000],["Ulaşım",800],["Ders malzemesi",500],["Eğlence",1000]],$=i=>document.getElementById(i),tl=n=>n.toLocaleString("tr-TR")+" TL";
$("f").innerHTML=K.map(k=>'<label>'+k[0]+'<input type="number" min="0" step="50" value="'+k[1]+'"></label>').join("");
function hesap(){const d=[...$("f").querySelectorAll("input")].map(i=>Math.max(0,+i.value||0)),g=d.slice(1),top=g.reduce((a,b)=>a+b,0),k=d[0]-top;
$("m").textContent=k<0?"Bu ay açığın var":"Ay sonunda elinde kalan";$("s").textContent=tl(Math.abs(k));$("s").className=k<0?"e":"";
$("b").innerHTML=g.map((x,i)=>'<div class="b">'+K[i+1][0]+': %'+(top?Math.round(100*x/top):0)+'<i style="width:'+(top?100*x/top:0)+'%"></i></div>').join("")}
$("f").oninput=hesap;$("f").onsubmit=e=>e.preventDefault();hesap();`,
  }),
};

const panoGorevleri = (g1Bagimliligi) => [
  g('g1', 'arastirmaci', 'İş akışını çıkar', 'Küçük bir ekibin işleri hangi aşamalardan geçirdiğini listele.', g1Bagimliligi),
  g('g2', 'yazar', 'Sütun ve düğme metinleri', 'Sütun adlarını, örnek kartları ve boş durum metnini yaz.', ['g1']),
  g('g3', 'tasarimci', 'Panoyu tasarla', 'Üç sütunlu, telefonda da kullanılabilen pano düzenini belirle.', ['g1']),
  g('g4', 'gelistirici', 'Panoyu kodla', 'Kart ekleme, taşıma ve silme özellikli panoyu yaz.', ['g2', 'g3']),
];
// Yöneticinin ilk planında g1 ile g2 birbirini bekler; motor planı reddeder, yönetici düzeltir.
export const pano = {
  anahtar: /yapılacak|kanban|pano(?!r)|iş takib|görev list/i,
  bozukPlan: { baslik: 'Yapılacaklar panosu', gerekce: 'Akış metinlere, metinler akışa göre yazılsın.', gorevler: panoGorevleri(['g2']) },
  plan: {
    baslik: 'Yapılacaklar panosu',
    gerekce: 'Önceki planda iki görev birbirini bekliyordu. Araştırma artık bağımsız; metin ve tasarım ondan sonra paralel yürür.',
    gorevler: panoGorevleri([]),
  },
  isler: {
    g1: 'Aşamalar: yapılacak, sürüyor, bitti.\n- Kart tek cümlelik olmalı.\n- Sürükleme telefonda zor; taşıma için düğme de bulunmalı.\n- Sütun başına kart sayısı görünmeli.',
    g2: 'Sütunlar: Yapılacak, Sürüyor, Bitti\nÖrnek kartlar: Sunumu prova et, Raporu oku, Konuyu seç\nBoş sütun: Burada iş yok\nDüğmeler: Ekle, Geri, İleri, Sil',
    g3: 'Palet: çivit #1F2A5A, buz mavisi #E6ECFF, turuncu #F2793A.\nÜç eşit sütun; dar ekranda alt alta.\nBiten kartların üstü çizilsin.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Yapılacaklar Panosu',
    css: `body{background:#1F2A5A;color:#1F2A5A;min-height:100vh;padding:28px 5vw}h1{color:#fff;font-size:32px}
form{display:flex;gap:8px;margin:16px 0 22px;max-width:520px}input{font:inherit;flex:1;min-width:0;border:0;border-radius:10px;padding:10px 14px}
button{border:0;border-radius:8px;background:#E6ECFF;color:inherit;padding:6px 11px}form button{background:#F2793A;font-weight:700;padding:10px 20px}button:focus-visible{outline-color:#F2793A}
#p{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;align-items:start}
section{background:#E6ECFF;border-radius:16px;padding:14px}h1.s,h2{font-size:17px;color:#1F2A5A;margin-bottom:8px}
.k{background:#fff;border-radius:11px;padding:11px;margin-top:8px;overflow-wrap:anywhere}.k div{display:flex;gap:6px;margin-top:8px}.t span{text-decoration:line-through}`,
    govde: `<h1>Yapılacaklar Panosu</h1><form id="f"><input id="y" maxlength="80" required aria-label="Yeni iş" placeholder="Yeni iş yaz"><button>Ekle</button></form><main id="p"></main>`,
    js: `const S=["Yapılacak","Sürüyor","Bitti"],$=i=>document.getElementById(i);let L=[["Sunumu prova et",0],["Raporu oku",1],["Konuyu seç",2]];
const e=(a,m,c)=>{const x=document.createElement(a);if(m)x.textContent=m;if(c)x.className=c;return x};
function ciz(){$("p").replaceChildren(...S.map((s,i)=>{const b=e("section"),l=L.filter(k=>k[1]===i);b.append(e("${duzgun ? 'h2' : 'h1'}",s+" ("+l.length+")","s"));if(!l.length)b.append(e("p","Burada iş yok"));
l.forEach(k=>{const c=e("div","",i===2?"k t":"k"),d=e("div"),t=(m,f)=>{const q=e("button",m);q.setAttribute("aria-label",m+": "+k[0]);q.onclick=()=>{f();ciz()};d.append(q)};
if(i)t("Geri",()=>k[1]--);if(i<2)t("İleri",()=>k[1]++);t("Sil",()=>L=L.filter(z=>z!==k));c.append(e("span",k[0]),d);b.append(c)});return b}))}
$("f").onsubmit=v=>{v.preventDefault();const m=$("y").value.trim();if(m)L.push([m,0]);$("y").value="";ciz()};ciz();`,
  }),
};

// İlk sürüm bütün denetimlerden geçer; düzeltme turu yoktur.
export const parola = {
  anahtar: /parola|şifre/i,
  surumler: [true],
  plan: {
    baslik: 'Parola gücü ölçer',
    gerekce: 'Ölçütler ve görünüm bağımsız başlar; uyarı metinleri ölçütleri bekler.',
    gorevler: [
      g('g1', 'arastirmaci', 'Güç ölçütlerini çıkar', 'Parolanın tahmin edilmesini zorlaştıran ölçütleri listele. Erişilebilirlik koşullarını da ekle.'),
      g('g2', 'tasarimci', 'Ölçer ekranını tasarla', 'Güç düzeyini renk ve metinle gösteren sade bir ekran belirle.'),
      g('g3', 'yazar', 'Uyarı metinlerini yaz', 'Her ölçüt ve düzey için kısa, suçlamayan metinler yaz.', ['g1']),
      g('g4', 'gelistirici', 'Ölçeri kodla', 'Parolayı sayfadan çıkarmadan değerlendiren aracı yaz. Dil, mobil görünüm ve başlık koşullarına uy.', ['g1', 'g2', 'g3']),
    ],
  },
  isler: {
    g1: 'Ölçütler: en az 12 karakter, 16 ve üstü daha iyi, yinelenen karakter az, yaygın kalıp (123, qwerty, parola) yok.\n- Uzunluk, karakter çeşidinden daha önemlidir.\n- Parola hiçbir yere gönderilmemeli ve saklanmamalı.\nTeslim koşulları: sayfa dili, mobil görünüm etiketi, tek ana başlık.',
    g2: 'Palet: gece #0F1F2E, turkuaz #2EC4B6, uyarı #FF9F1C, hata #E5484D.\nTek sütun: alan, dört parçalı ölçer, ölçüt listesi.\nDüzey adı her zaman yazıyla da görünsün.',
    g3: 'Düzeyler: Zayıf, Orta, İyi, Güçlü\nÖlçütler: En az 12 karakter; 16 karakter ve üstü; Yaygın kalıp yok; Karakterler çeşitli\nGüvence: Yazdığın parola bu sayfadan çıkmaz.\nUyarı: Burada gerçek parolanı deneme, benzerini yaz.',
  },
  urun: (duzgun) => iskelet({
    duzgun, baslik: 'Parola Gücü Ölçer',
    css: `body{min-height:100vh;background:#0F1F2E;color:#fff;display:grid;place-items:center;padding:20px}main{width:min(460px,100%)}
h1{font-size:30px}p{color:#B9CAD8;margin:8px 0}label{display:block;margin-top:20px;font-weight:600}
.g{display:flex;gap:8px;margin:6px 0 16px}input{font:inherit;flex:1;min-width:0;border:2px solid #3A546B;border-radius:10px;background:#16293B;color:#fff;padding:11px}
button{border:0;border-radius:10px;background:#2EC4B6;color:#0F1F2E;font-weight:700;padding:0 16px}button:focus-visible{outline-color:#fff}
#o{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}#o i{height:10px;border-radius:5px;background:#2A4055}
#s{font-size:22px;font-weight:700;color:#fff}ul{list-style:none;padding:0}li{padding:4px 0}`,
    govde: `<main><h1>Parola Gücü Ölçer</h1><p>Yazdığın parola bu sayfadan çıkmaz. Yine de gerçek parolanı deneme, benzerini yaz.</p>
<label for="p">Denenecek parola</label><div class="g"><input id="p" type="password" autocomplete="off" spellcheck="false"><button id="g" type="button" aria-pressed="false">Göster</button></div>
<div id="o" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p id="s" aria-live="polite"></p><ul id="l"></ul></main>`,
    js: `const $=i=>document.getElementById(i),AD=["Zayıf","Orta","İyi","Güçlü"],R=["#E5484D","#FF9F1C","#2EC4B6","#2EC4B6"];
function olc(){const v=$("p").value,k=[...v],m=[["En az 12 karakter",k.length>=12],["16 karakter ve üstü",k.length>=16],["Yaygın kalıp yok",k.length>0&&!/123|abc|qwert|parola|şifre|password/i.test(v)],["Karakterler çeşitli",new Set(k).size>=8]];
const n=m.filter(x=>x[1]).length,d=!v?-1:!m[0][1]||!m[2][1]?0:n-1;
[...$("o").children].forEach((x,i)=>x.style.background=i<=d?R[d]:"");$("s").textContent=d<0?"Bir parola yaz":AD[d];
$("l").replaceChildren(...m.map(x=>{const e=document.createElement("li");e.textContent=(x[1]?"✓ ":"○ ")+x[0];return e}))}
$("p").oninput=olc;$("g").onclick=()=>{const a=$("p").type==="password";$("p").type=a?"text":"password";$("g").textContent=a?"Gizle":"Göster";$("g").setAttribute("aria-pressed",a)};olc();`,
  }),
};

// Her düzeltme başka bir maddeyi bozar; motor sınırda durur ve ürün onaysız teslim edilir.
const RESIM = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23F4B942'/%3E%3Ccircle cx='60' cy='46' r='22' fill='%232B2D42'/%3E%3Cpath d='M18 120a42 42 0 0184 0' fill='%232B2D42'/%3E%3C/svg%3E";
export const portfolyo = {
  anahtar: /portfolyo|portföy|özgeçmiş|\bcv\b|kişisel (site|sayfa)/i,
  surumler: [{ dis: true, alt: true, temel: false }, { dis: false, alt: false, temel: true }, { dis: true, alt: true, temel: true }],
  plan: {
    baslik: 'Kişisel portfolyo sayfası',
    gerekce: 'İçerik başlıkları belli olunca metin ve tasarım paralel yürür, geliştirici ikisini birleştirir.',
    gorevler: [
      g('g1', 'arastirmaci', 'Bölümleri belirle', 'Staj arayan bir öğrencinin portfolyosunda aranan bölümleri listele.'),
      g('g2', 'yazar', 'Tanıtım metnini yaz', 'Örnek olduğu belli olan kısa bir tanıtım ve proje özetleri yaz.', ['g1']),
      g('g3', 'tasarimci', 'Sayfa stilini belirle', 'Özel yazı tipi havası veren, sade bir görünüm tarif et.', ['g1']),
      g('g4', 'gelistirici', 'Portfolyoyu kodla', 'Profil görseli ve proje kartları olan tek sayfayı yaz.', ['g2', 'g3']),
    ],
  },
  isler: {
    g1: 'Bölümler: kısa tanıtım, projeler, beceriler, iletişim.\n- İşveren ilk olarak projelere bakar.\n- Kişi bilgisi verilmedi; bütün içerik örnek olarak işaretlenmeli.',
    g2: 'Başlık: Merhaba, ben Örnek Öğrenci\nTanıtım: Bilgisayar mühendisliği öğrencisiyim; anlaşılır arayüzler yapmayı seviyorum.\nProjeler: Ders programı uygulaması, Hava istasyonu, Kütüphane arama aracı',
    g3: 'Palet: gece grisi #2B2D42, amber #F4B942, açık gri #EDF2F4.\nBaşlık yazı tipi belirgin ve geometrik olsun.\nProfil görseli yuvarlak, proje kartları üç sütun.',
  },
  urun: (v) => iskelet({
    duzgun: v.temel, baslik: 'Örnek Öğrenci, Portfolyo',
    bas: v.dis ? '<link rel="stylesheet" href="https://yazitipi.invalid/geometrik.css">' : '',
    css: `body{background:#EDF2F4;color:#2B2D42}header{background:#2B2D42;color:#fff;padding:52px 8vw;display:flex;flex-wrap:wrap;gap:28px;align-items:center}
img{width:120px;height:120px;border-radius:50%}h1{font-family:Geometrik,"Segoe UI",sans-serif;font-size:clamp(28px,5vw,48px);line-height:1.1}
header p{color:#D5DCE4;margin-top:10px;max-width:46ch}main{padding:36px 8vw}h2{font-size:24px;margin-bottom:14px}
.p{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.p article{background:#fff;border-radius:14px;padding:18px}h3{font-size:18px}`,
    govde: `<header><img src="${RESIM}"${v.alt ? ' alt="Örnek profil çizimi"' : ''}><div><h1>Merhaba, ben Örnek Öğrenci</h1><p>Bilgisayar mühendisliği öğrencisiyim; anlaşılır arayüzler yapmayı seviyorum.</p></div></header>
<main><h2>Projeler</h2><p>İçerik örnektir.</p><br><div class="p"><article><h3>Ders programı uygulaması</h3><p>Çakışan dersleri gösterir.</p></article><article><h3>Hava istasyonu</h3><p>Sensör verisini grafiğe döker.</p></article><article><h3>Kütüphane arama aracı</h3><p>Kitabın rafını bulur.</p></article></div></main>`,
  }),
};
