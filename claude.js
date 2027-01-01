// Canlı mod sağlayıcısı: her ajan çağrısını Claude API'ye gönderir.
import Anthropic from '@anthropic-ai/sdk';

export const MODEL = process.env.AJAN_MODEL || 'claude-opus-5-6';

// ABD doları / 1 milyon token. Listede olmayan model için maliyet gösterilmez.
const FIYAT = {
  'claude-opus-5-6': [4, 20],
  'claude-sonnet-5-6': [2, 10],
  'claude-fable-5-2': [8, 40],
};
export const fiyat = FIYAT[MODEL] || null;

// Simge yoksa SDK istemcisi kurulurken hata vermesin diye istemci ilk çağrıda oluşturulur.
let istemci;

export const claudeSaglayici = {
  async cagir({ ajan, sistem, mesaj, sema, iptal, parca }) {
    istemci ??= new Anthropic();
    const akis = istemci.beta.messages.stream({
      model: MODEL,
      max_tokens: ajan.maxToken,
      system: sistem,
      messages: [{ role: 'user', content: mesaj }],
      output_config: { effort: ajan.efor, ...(sema && { format: { type: 'json_schema', schema: sema } }) },
      // Güvenlik sınıflandırıcısı isteği reddederse API aynı isteği yedek modelde dener.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, { signal: iptal });
    akis.on('text', parca);
    const y = await akis.finalMessage();
    if (y.stop_reason !== 'end_turn') {
      const neden = { max_tokens: 'yanıt uzunluk sınırına takıldı', refusal: 'model isteği reddetti', schema_enforcement_failed: 'çıktı şemaya uymadı' }[y.stop_reason] || y.stop_reason;
      throw new Error(`${ajan.rol}: ${neden}.`);
    }
    const u = y.usage;
    return {
      metin: y.content.filter((b) => b.type === 'text').map((b) => b.text).join(''),
      model: y.model,
      kullanim: { girdi: u.input_tokens + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), cikti: u.output_tokens },
    };
  },
};

export function hataMetni(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'API anahtarı geçersiz. .env dosyasındaki ANTHROPIC_API_KEY değerini kontrol et.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Bu anahtarın modele erişim izni yok.';
  if (e instanceof Anthropic.NotFoundError) return `Model bulunamadı: ${MODEL}`;
  if (e instanceof Anthropic.RateLimitError) return 'İstek sınırına ulaşıldı. Biraz bekleyip yeniden dene.';
  if (e instanceof Anthropic.APIUserAbortError) return 'Çalışma durduruldu.';
  if (e instanceof Anthropic.APIConnectionError) return 'Claude API sunucusuna bağlanılamadı. İnternet bağlantısını kontrol et.';
  if (e instanceof Anthropic.APIError) return `API hatası (${e.status}): ${e.message}`;
  return e.message;
}
