// Yerel sunucu: statik dosyalar + canlı mod uçları. Yalnızca bu bilgisayardan erişilir.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calistir } from './public/core/orkestrator.mjs';
import { claudeSaglayici, hataMetni, MODEL, fiyat } from './claude.js';

const KOK = path.dirname(fileURLToPath(import.meta.url));
const ACIK = path.join(KOK, 'public');
const KAYIT = process.env.KAYIT_KLASORU || path.join(KOK, 'kayitlar');
const PORT = Number(process.env.PORT || 4310);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const anahtarVar = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);

let calisiyor = false;

const json = (res, kod, veri) => { res.writeHead(kod, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(veri)); };

async function govde(req) {
  let b = '';
  for await (const p of req) { b += p; if (b.length > 20000) throw new Error('İstek çok büyük.'); }
  return JSON.parse(b);
}

async function calismaUcu(req, res) {
  let gorev;
  try { gorev = (await govde(req)).gorev; } catch { return json(res, 400, { hata: 'Geçersiz istek.' }); }
  if (typeof gorev !== 'string' || !gorev.trim() || gorev.length > 1000) return json(res, 400, { hata: 'Görev 1-1000 karakter olmalı.' });
  if (!anahtarVar()) return json(res, 503, { hata: 'API anahtarı tanımlı değil. .env dosyasını oluşturup sunucuyu yeniden başlat.' });
  if (calisiyor) return json(res, 409, { hata: 'Zaten süren bir canlı çalışma var.' });
  calisiyor = true;

  const iptal = new AbortController();
  res.on('close', () => iptal.abort()); // sekme kapanırsa ücretli çağrılar da durur
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' });
  const olaylar = [];
  const yay = (o) => { olaylar.push(o); if (!res.destroyed) res.write(JSON.stringify(o) + '\n'); };
  const saglayici = { cagir: (i) => claudeSaglayici.cagir(i).catch((e) => { throw new Error(hataMetni(e), { cause: e }); }) };
  try {
    await calistir({ gorev: gorev.trim(), saglayici, yay, iptal: iptal.signal });
    await fs.mkdir(KAYIT, { recursive: true });
    const ad = new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    await fs.writeFile(path.join(KAYIT, ad), JSON.stringify({ gorev: gorev.trim(), model: MODEL, fiyat, olaylar }));
  } catch (e) {
    console.error('Canlı çalışma bitmedi:', e.message);
  } finally {
    calisiyor = false;
    res.end();
  }
}

async function kayitListesi() {
  const adlar = (await fs.readdir(KAYIT).catch(() => [])).filter((a) => a.endsWith('.json')).sort().reverse();
  return Promise.all(adlar.slice(0, 20).map(async (ad) => ({ ad, gorev: JSON.parse(await fs.readFile(path.join(KAYIT, ad), 'utf8')).gorev })));
}

http.createServer(async (req, res) => {
  try {
    // DNS yeniden bağlama ve başka sitelerden gelen isteklere karşı: yalnızca yerel ana bilgisayar adı.
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host || '')) return json(res, 403, { hata: 'Yalnızca yerel erişim.' });
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/durum') return json(res, 200, { canli: anahtarVar(), model: MODEL, fiyat });
    if (url.pathname === '/api/kayitlar') return json(res, 200, await kayitListesi());
    if (url.pathname === '/api/calistir') {
      if (req.method !== 'POST' || !(req.headers['content-type'] || '').startsWith('application/json')) return json(res, 405, { hata: 'JSON POST gerekli.' });
      return await calismaUcu(req, res);
    }
    const kayit = url.pathname.match(/^\/api\/kayitlar\/([\w-]+\.json)$/);
    const dosya = kayit ? path.join(KAYIT, kayit[1]) : path.join(ACIK, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
    if (!kayit && !dosya.startsWith(ACIK + path.sep)) return json(res, 403, { hata: 'Yasak.' });
    const veri = await fs.readFile(dosya).catch(() => null);
    if (!veri) return json(res, 404, { hata: 'Bulunamadı.' });
    res.writeHead(200, { 'content-type': (TUR[path.extname(dosya)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-cache' });
    res.end(veri);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { hata: 'Sunucu hatası.' }); else res.end();
  }
}).on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Uygulama zaten açık görünüyor: http://localhost:${PORT}` : e.message);
  process.exit(1);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Ajan Ofisi: http://localhost:${PORT}`);
  console.log(anahtarVar() ? `Canlı mod hazır (${MODEL})` : 'Canlı mod kapalı: .env dosyasında ANTHROPIC_API_KEY yok. Simülasyon çalışır.');
});
