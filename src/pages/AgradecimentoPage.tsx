import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gift, MessageCircle, Sparkles } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getSiteConfig } from "@/config/siteConfig";
import { getOrder } from "@/lib/orderStore";

export function AgradecimentoPage() {
  const cfg = getSiteConfig();
  const lastOrder = getOrder();
  const childFirstName = lastOrder?.children?.[0]?.childName?.trim().split(/\s+/)[0] || "";

  // Animação dinâmica de progresso da oficina (1 -> 2 -> 3)
  const [stage, setStage] = useState(1);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(2), 700);
    const t2 = window.setTimeout(() => setStage(3), 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Monta URL do WhatsApp com mensagem pronta (usa número do siteConfig, ?whats=... ou ENV se houver)
  const queryWhats =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("whats") || "" : "";
  const envWhats = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_WHATSAPP_NUMBER || "";
  const rawPhone = (queryWhats || cfg.supportWhatsapp || envWhats).replace(/\D/g, "");
  const normalizedPhone =
    rawPhone && !rawPhone.startsWith("55") && (rawPhone.length === 10 || rawPhone.length === 11)
      ? `55${rawPhone}`
      : rawPhone;

  const waMessageParts = [
    "Olá! 🎅 Acabei de efetuar o pagamento do Vídeo + Carta do Papai Noel e gostaria de solicitar o recebimento do meu pedido por aqui!",
  ];
  if (childFirstName) waMessageParts.push(`Criança: ${childFirstName}`);
  if (lastOrder?.orderId) waMessageParts.push(`Pedido: ${lastOrder.orderId}`);
  const waText = encodeURIComponent(waMessageParts.join("\n"));
  const whatsappUrl = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${waText}`
    : `https://wa.me/?text=${waText}`;

  const steps = [
    { id: 1, label: "Pagamento aprovado" },
    { id: 2, label: "Na fila da Oficina" },
    { id: 3, label: "Envio no WhatsApp" },
  ];

  return (
    <div className="scene-night relative min-h-[100dvh] overflow-hidden text-snow">
      <style>{`
        @keyframes ty-pop {
          0% { transform: scale(0.75); opacity: 0; }
          70% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .ty-pop { animation: ty-pop 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .ty-wa-pill {
          background: linear-gradient(180deg, #2ee672 0%, #1ea851 100%) !important;
          box-shadow: 0 6px 0 #127337, 0 12px 22px rgba(0, 0, 0, 0.42), inset 0 2px 0 rgba(255, 255, 255, 0.4) !important;
        }
        .ty-wa-pill:hover {
          background: linear-gradient(180deg, #35ee7a 0%, #22b859 100%) !important;
        }
        .ty-wa-pill:active {
          box-shadow: 0 1px 0 #127337, 0 5px 12px rgba(0, 0, 0, 0.35) !important;
          animation: none !important;
          transform: translateY(5px);
        }
      `}</style>

      <Snowfall density={0.22} />
      <SiteHeader tone="night" />

      {/* Brilho dourado sutil no fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-gold/10 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex max-w-lg flex-col items-center px-4 pt-8 pb-16 text-center sm:px-6 sm:pt-12">
        {/* Selo de confirmação (sem ondas) */}
        <div className="ty-pop relative flex items-center justify-center">
          <div className="relative flex size-20 items-center justify-center rounded-full border-2 border-gold bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[0_10px_28px_rgba(16,185,129,0.35)] sm:size-24">
            <Check className="size-10 stroke-[3] sm:size-12" />
          </div>
          <span
            aria-hidden="true"
            className="absolute -right-2 -bottom-1 flex size-9 items-center justify-center rounded-full border border-gold/70 bg-night-deep text-lg shadow-md"
          >
            🎅
          </span>
        </div>

        {/* Pill de status */}
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-300 uppercase">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>Pedido Confirmado</span>
        </div>

        {/* Título principal */}
        <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-snow sm:text-4xl">
          {childFirstName ? (
            <>
              A magia para <span className="text-gold">{childFirstName}</span> já começou!
            </>
          ) : (
            <>
              Obrigado! A magia do Natal <span className="text-gold">já começou!</span>
            </>
          )}
        </h1>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-snow/80 sm:text-base">
          O Papai Noel já recebeu o seu pedido aqui na Oficina do Polo Norte.
        </p>

        {/* Barra de progresso dinâmica em 3 passos */}
        <div className="mt-6 w-full rounded-2xl border border-gold/25 bg-night-deep/75 px-4 py-4 backdrop-blur-xs">
          <div className="relative flex items-center justify-between">
            <div
              aria-hidden="true"
              className="absolute top-3.5 right-6 left-6 h-0.5 bg-snow/15"
            />
            <div
              aria-hidden="true"
              className="absolute top-3.5 left-6 h-0.5 bg-gradient-to-r from-emerald-400 to-gold transition-all duration-700"
              style={{ width: stage === 1 ? "0%" : stage === 2 ? "44%" : "calc(100% - 3rem)" }}
            />
            {steps.map((s) => {
              const active = stage >= s.id;
              return (
                <div key={s.id} className="relative z-10 flex w-1/3 flex-col items-center gap-1.5">
                  <span
                    className={`flex size-7 items-center justify-center rounded-full border text-xs font-extrabold transition-all duration-500 ${
                      active
                        ? "scale-105 border-gold bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.45)]"
                        : "border-snow/25 bg-night text-snow/50"
                    }`}
                  >
                    {active ? <Check className="size-3.5 stroke-[3]" /> : s.id}
                  </span>
                  <span
                    className={`text-[11px] leading-tight font-semibold transition-colors duration-500 ${
                      active ? "text-snow" : "text-snow/50"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card principal com CTA do WhatsApp */}
        <div className="mt-6 w-full rounded-3xl border-2 border-dashed border-gold/75 bg-night-deep/90 p-5 shadow-frame sm:p-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-gold uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Próximo passo
          </p>

          <p className="mt-2.5 text-base font-bold leading-snug text-snow sm:text-lg">
            Clique no botão abaixo para solicitar o recebimento do{" "}
            <span className="text-gold">Vídeo + Carta</span> pelo WhatsApp
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="chamada-response chamada-primary ty-wa-pill relative mt-5 inline-flex items-center justify-center gap-2.5 overflow-hidden text-lg"
          >
            <MessageCircle className="size-6 shrink-0 fill-current" aria-hidden="true" />
            <span>Ir para o WhatsApp</span>
          </a>

          <p className="mt-3 text-xs text-snow/70">
            Atendimento rápido direto da Oficina do Polo Norte
          </p>
        </div>

        {/* Botão secundário vermelho no mesmo estilo dos botões do funil */}
        <div className="mt-6 w-full">
          <Link
            to="/chamada"
            className="chamada-response relative inline-flex items-center justify-center gap-2 overflow-hidden text-base sm:text-lg"
          >
            <Gift className="size-5 shrink-0" aria-hidden="true" />
            <span>Fazer para outra criança</span>
          </Link>
        </div>

        <p className="mt-7 font-script text-3xl text-gold/90">Feliz Natal!</p>
      </main>

      <div className="relative z-10 border-t border-snow/10 bg-night-deep/85">
        <SiteFooter tone="night" />
      </div>
    </div>
  );
}
