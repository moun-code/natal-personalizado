export interface ChamadaWordTuple extends Array<number | string> {
  0: number;
  1: number;
  2: string;
}

export interface ChamadaCaptionLine {
  a: number;
  b: number;
  w: [number, number, string][];
}

export interface SiteConfig {
  /** Nome da marca exibido no cabeçalho/rodapé */
  brandName: string;
  /** Preços em BRL */
  prices: {
    video: number;
    magico: number;
    completo: number;
    separateMagico: number;
    separateCompleto: number;
    certificate: number;
    christmasCall: number;
    audio: number;
    extraChild: number;
    printKit: number;
    exitOfferPix: number;
    upsellCountdown: number;
    upsellCall: number;
  };
  /**
   * Variante do checkout:
   * - "A_antigo": Checkout completo de alta conversão (banner topo, prévia, como funciona, 5 bumps com fotos, Pix/Cartão, Exit-Intent R$ 19,90)
   * - "B_novo": Checkout com 3 pacotes (Vídeo / Natal Mágico / Natal Completo) + bump Ligação
   * - "A_enxuto": Checkout direto enxuto
   * - "B_cakto": Redireciona direto para URL externa (Cakto / Kiwify / Hotmart / etc.)
   */
  checkoutVariant: "A_antigo" | "B_novo" | "A_enxuto" | "B_cakto";
  /** Caso use checkout externo (Cakto, Kiwify, Kirvano, Hotmart, etc.), coloque o link aqui */
  externalCheckoutUrl: string;
  /** Mostrar preço direto no botão CTA final da /chamada */
  showPriceInChamadaCta: boolean;
  /** Contato de suporte (WhatsApp apenas números com DDI ex: "5511999999999" e e-mail) */
  supportWhatsapp: string;
  supportEmail: string;
  /** Chave Pix / Recebedor para geração de QR Code Pix local (ou substitua pela sua API no store.ts) */
  pixKey: string;
  pixMerchantName: string;
  pixMerchantCity: string;
  /** Endpoint opcional da sua API para gerar a carta por IA em streaming ou JSON */
  customLetterApiUrl: string;
  /** URL do Google Apps Script (Planilha + Webhook Cakto) para salvar os pedidos e disparar entregas */
  orderSyncWebhookUrl: string;
  /** Caminhos de todos os vídeos e imagens (100% locais em /public, fáceis de trocar!) */
  media: {
    poster: string;
    envelope: string;
    ambienteAudio: string;
    sampleVideo: string;
    samplePoster: string;
    sampleFacadeImage: string;
    clips: Record<string, string>;
    lite: Record<string, string>;
  };
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: "Mensagem do Papai Noel",
  prices: {
    video: 24.9,
    magico: 39.9,
    completo: 59.9,
    separateMagico: 47.7,
    separateCompleto: 87.5,
    certificate: 9.9,
    christmasCall: 19.9,
    audio: 9.9,
    extraChild: 14.9,
    printKit: 9.9,
    exitOfferPix: 19.9,
    upsellCountdown: 29.9,
    upsellCall: 19.9,
  },
  checkoutVariant: "B_cakto",
  externalCheckoutUrl: "https://pay.cakto.com.br/352cat3_1368528",
  showPriceInChamadaCta: false,
  supportWhatsapp: "5513997609737",
  supportEmail: "contato@papainoelmagico.com.br",
  pixKey: "contato@papainoelmagico.com.br",
  pixMerchantName: "PAPAI NOEL MAGICO",
  pixMerchantCity: "SAO PAULO",
  customLetterApiUrl: "",
  orderSyncWebhookUrl: "",
  media: {
    poster: "/videos/chamada/pt/poster/C01.webp",
    envelope: "/videos/chamada/pt/envelope.webp",
    ambienteAudio: "",
    sampleVideo: "/videos/exemplo/exemplo-papai-noel.mp4",
    samplePoster: "/videos/exemplo/poster.jpg",
    sampleFacadeImage: "/images/santa-example-br.webp",
    clips: {
      C01: "/videos/chamada/pt/C01.mp4",
      C01B: "/videos/chamada/pt/C01B.mp4",
      C02: "/videos/chamada/pt/C02.mp4",
      C03: "/videos/chamada/pt/C03.mp4",
      C04: "/videos/chamada/pt/C04.mp4",
      C04B: "/videos/chamada/pt/C04B.mp4",
      C05: "/videos/chamada/pt/C05.mp4",
      C06: "/videos/chamada/pt/C06.mp4",
      C07: "/videos/chamada/pt/C07.mp4",
      C10: "/videos/chamada/pt/C10.mp4",
      C11: "/videos/chamada/pt/C11.mp4",
      C12: "/videos/chamada/pt/C12.mp4",
      C13: "/videos/chamada/pt/C13.mp4",
      C14: "/videos/chamada/pt/C14.mp4",
    },
    lite: {
      C12: "/videos/chamada/pt/lite/C12.mp4",
      C13: "/videos/chamada/pt/lite/C13.mp4",
      C14: "/videos/chamada/pt/lite/C14.mp4",
    },
  },
};

const CONFIG_STORAGE_KEY = "mpn:admin-config-v6";

export function getSiteConfig(): SiteConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SITE_CONFIG,
      ...parsed,
      prices: { ...DEFAULT_SITE_CONFIG.prices, ...(parsed.prices || {}) },
      media: {
        ...DEFAULT_SITE_CONFIG.media,
        ...(parsed.media || {}),
        clips: { ...DEFAULT_SITE_CONFIG.media.clips, ...(parsed.media?.clips || {}) },
        lite: { ...DEFAULT_SITE_CONFIG.media.lite, ...(parsed.media?.lite || {}) },
      },
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function saveSiteConfig(next: Partial<SiteConfig>): SiteConfig {
  const merged = {
    ...getSiteConfig(),
    ...next,
  };
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
  } catch { }
  return merged;
}

export function resetSiteConfig(): SiteConfig {
  try {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch { }
  return DEFAULT_SITE_CONFIG;
}

export function formatCurrencyBRL(amount: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(amount);
}
