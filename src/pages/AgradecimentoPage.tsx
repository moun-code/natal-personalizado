import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gift, MessageCircle, Sparkles } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getSiteConfig } from "@/config/siteConfig";
import { getOrder } from "@/lib/orderStore";

const CONFETTI_PIECES = [
  { left: "10%", delay: "0s", duration: "3.2s", emoji: "✨" },
  { left: "24%", delay: "0.4s", duration: "3.6s", emoji: "🎄" },
  { left: "40%", delay: "0.2s", duration: "2.9s", emoji: "⭐" },
  { left: "58%", delay: "0.6s", duration: "3.4s", emoji: "✨" },
  { left: "74%", delay: "0.15s", duration: "3.1s", emoji: "🎅" },
  { left: "88%", delay: "0.5s", duration: "3.5s", emoji: "⭐" },
];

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
    "Olá! 🎅 Acabei de efetuar o pagamento do Vídeo + Carta do Papai Noel e quero receber meu pedido por aqui!",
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
          0% { transform: scale(0.6); opacity: 0; }
          70% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes ty-float-up {
          0% { transform: translateY(18px) scale(0.8); opacity: 0; }
          25% { opacity: 0.9; }
          100% { transform: translateY(-75px) scale(1.1); opacity: 0; }
        }
        @keyframes ty-ring {
          0% { transform: scale(0.92); opacity: 0.7; }
          70% { transform: scale(1.38); opacity: 0; }
          100% { transform: scale(1.38); opacity: 0; }
        }
        @keyframes ty-cta-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.45), 0 12px 30px rgba(0, 0, 0, 0.35); }
          50% { box-shadow: 0 0 0 12px rgba(37, 211, 102, 0), 0 16px 36px rgba(37, 211, 102, 0.28); }
        }
        .ty-pop { animation: ty-pop 0.6s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .ty-ring { animation: ty-ring 2.2s ease-out infinite; }
        .ty-float { animation: ty-float-up var(--dur, 3.2s) ease-out infinite; }
        .ty-wa-btn { animation: ty-cta-glow 2.4s ease-in-out infinite; }
      `}</style>

      <Snowfall density={0.75} />
      <SiteHeader tone="night" />

      {/* Brilho dourado sutil no fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-gold/15 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex max-w-lg flex-col items-center px-4 pt-6 pb-16 text-center sm:px-6 sm:pt-10">
        {/* Partículas festivas animadas no topo */}
        <div aria-hidden="true" className="pointer-events-none relative h-6 w-full overflow-visible">
          {CONFETTI_PIECES.map((p, idx) => (
            <span
              key={idx}
              className="ty-float absolute top-6 text-base select-none sm:text-lg"
              style={
                {
                  left: p.left,
                  animationDelay: p.delay,
                  "--dur": p.duration,
                } as React.CSSProperties
              }
            >
              {p.emoji}
            </span>
          ))}
        </div>

        {/* Selo animado de confirmação */}
        <div className="ty-pop relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="ty-ring absolute inset-0 rounded-full border-2 border-emerald-400/70"
          />
          <div className="relative flex size-20 items-center justify-center rounded-full border-2 border-gold bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[0_0_35px_rgba(16,185,129,0.45)] sm:size-24">
            <Check className="size-10 stroke-[3] sm:size-12" />
          </div>
          <span
            aria-hidden="true"
            className="absolute -right-2 -bottom-1 flex size-9 items-center justify-center rounded-full border border-gold/70 bg-night-deep text-lg shadow-md"
          >
            🎅
          </span>
        </div>

        {/* Pill de status ao vivo */}
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-300 uppercase">
          <span className="size-2 rounded-full bg-emerald-400 motion-safe:animate-ping" aria-hidden="true" />
          <span>Pedido Confirmado</span>
        </div>

        {/* Título principal */}
        <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-snow sm:text-4xl">
          {childFirstName ? (
            <>
              A magia para <span className="text-gold">{childFirstName}</span> já começou! ✨
            </>
          ) : (
            <>
              Obrigado! A magia do Natal <span className="text-gold">já começou!</span> ✨
            </>
          )}
        </h1>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-snow/80 sm:text-base">
          O Papai Noel já recebeu o seu pedido aqui na Oficina do Polo Norte. 🎄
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
                        ? "scale-105 border-gold bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.5)]"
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
            Clique no botão abaixo para receber o <span className="text-gold">Vídeo + Carta</span> direto no seu WhatsApp 👇
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ty-wa-btn shine mt-5 inline-flex min-h-15 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#25D366] to-[#16a34a] px-5 py-4 text-base font-extrabold text-white transition hover:brightness-110 active:scale-[0.98] sm:text-lg"
          >
            <MessageCircle className="size-6 shrink-0 fill-current" aria-hidden="true" />
            <span>Receber Vídeo + Carta no WhatsApp</span>
          </a>

          <p className="mt-3 text-xs text-snow/70">
            Atendimento rápido direto da Oficina do Polo Norte 🧝✨
          </p>
        </div>

        {/* Botão secundário: Fazer para outra criança */}
        <div className="mt-5 w-full">
          <Link
            to="/chamada"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border border-gold/55 bg-night-deep/75 px-5 py-3.5 text-sm font-bold text-gold transition hover:border-gold hover:bg-gold/10 active:scale-[0.98] sm:text-base"
          >
            <Gift className="size-5 shrink-0" aria-hidden="true" />
            <span>Fazer para outra criança 🎅</span>
          </Link>
        </div>

        <p className="mt-6 font-script text-3xl text-gold/90">Feliz Natal!</p>
      </main>

      <div className="relative z-10 border-t border-snow/10 bg-night-deep/85">
        <SiteFooter tone="night" />
      </div>
    </div>
  );
}
