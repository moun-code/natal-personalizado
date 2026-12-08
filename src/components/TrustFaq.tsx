import React from "react";
import { Link } from "react-router-dom";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { getSiteConfig } from "@/config/siteConfig";
import { buildWhatsAppSupportUrl } from "@/components/SiteHeader";

export const FREE_LETTER_BADGE = "Veja a carta do Papai Noel grátis — pague só se gostar";
export const CREATE_FREE_LETTER_CTA = "Criar a carta grátis";

export function TrustFaq({
  tone = "light",
  className = "",
  extra = [],
}: {
  tone?: "light" | "night";
  className?: string;
  extra?: Array<[string, string]>;
}) {
  const cfg = getSiteConfig();
  const waUrl = buildWhatsAppSupportUrl(cfg.supportWhatsapp);
  const bodyColor = tone === "night" ? "text-snow/80" : "text-ink/70";
  const borderColor = tone === "night" ? "border-snow/15" : "border-ink/15";
  const plusColor = tone === "night" ? "text-gold" : "text-holly";

  const baseItems: Array<[string, React.ReactNode]> = [
    [
      "É seguro para crianças?",
      "O conteúdo da carta é revisado automaticamente para ser só carinhoso e adequado para crianças. Você lê e aprova a carta antes de qualquer pagamento.",
    ],
    [
      "Como os dados do meu filho são protegidos?",
      <>
        Usamos os dados só para criar o vídeo. O acesso é por link privado e não vendemos dados. Pedidos não pagos são
        apagados após 30 dias; pedidos entregues, quando o link de 12 meses expira. Veja a{" "}
        <Link to="/privacidade" className="underline">
          Política de Privacidade
        </Link>
        .
      </>,
    ],
    [
      "Quando recebo o vídeo?",
      "Direto no seu WhatsApp, no mesmo dia após a confirmação do pagamento! Como cada vídeo é feito manualmente e 100% personalizado para o seu caso, produzimos um por um por ordem de chegada.",
    ],
    [
      "Como pago? É seguro?",
      "Por Pix ou cartão pelo Mercado Pago (fora do Brasil, também cartão internacional, Apple Pay ou Google Pay via Stripe). Não guardamos os dados do seu cartão.",
    ],
    [
      "E se eu não receber ou tiver um problema?",
      <>
        Fale conosco
        {cfg.supportEmail || waUrl ? ": " : " respondendo ao e-mail do seu pedido."}
        {cfg.supportEmail ? (
          <a className="underline" href={`mailto:${cfg.supportEmail}`}>
            {cfg.supportEmail}
          </a>
        ) : null}
        {cfg.supportEmail && waUrl ? " ou " : ""}
        {waUrl ? (
          <a className="underline" href={waUrl} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        ) : null}
        . Vamos conferir seu pedido e ajudar.
      </>,
    ],
    [
      "O vídeo é feito com IA?",
      "Sim. O vídeo e a voz do Papai Noel são gerados por inteligência artificial a partir da carta que você aprovou.",
    ],
    ...extra,
  ];

  return (
    <section aria-label="Perguntas frequentes" className={className}>
      <h2 className="font-display text-xl font-semibold">Perguntas frequentes</h2>
      <div className="mt-2">
        {baseItems.map(([q, a]) => (
          <details key={q} className={`group border-b ${borderColor} py-3`}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
              {q}
              <span aria-hidden="true" className={`text-xl ${plusColor} transition-transform group-open:rotate-45`}>
                +
              </span>
            </summary>
            <p className={`mt-2 text-sm leading-6 ${bodyColor}`}>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function PaymentTrustLine({ provider = "mp" }: { provider?: "mp" | "stripe" | "hotmart" }) {
  const name = provider === "stripe" ? "Stripe" : provider === "hotmart" ? "Hotmart" : "Mercado Pago";
  return (
    <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink/65">
      <span className="inline-flex items-center gap-1">
        <LockKeyhole className="size-3.5" aria-hidden="true" />
        Pagamento processado por {name}
      </span>
      <span className="inline-flex items-center gap-1">
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        Carta e vídeo privados
      </span>
    </p>
  );
}
