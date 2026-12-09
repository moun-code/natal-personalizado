import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gift, LoaderCircle, MessageCircle, Sparkles } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter } from "@/components/SiteHeader";
import { getSiteConfig } from "@/config/siteConfig";
import { getOrder } from "@/lib/orderStore";
import { playQuizSound } from "@/lib/soundEffects";

export function AgradecimentoPage() {
  const cfg = getSiteConfig();
  const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const queryOrderId = (
    searchParams?.get("pedido") ||
    searchParams?.get("orderId") ||
    searchParams?.get("sck") ||
    searchParams?.get("id") ||
    ""
  ).trim();
  const lastOrder = getOrder(queryOrderId || undefined) || getOrder();
  const effectiveOrderId = queryOrderId || lastOrder?.orderId || "";
  const childFirstName = lastOrder?.children?.[0]?.childName?.trim().split(/\s+/)[0] || "";

  // Animação dinâmica de progresso da oficina (1 -> 2 -> 3)
  const [stage, setStage] = useState(1);

  useEffect(() => {
    playQuizSound("festa");
    const t1 = window.setTimeout(() => setStage(2), 700);
    const t2 = window.setTimeout(() => setStage(3), 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Número fixo atual como reserva (fallback)
  const queryWhats = searchParams?.get("whats") || "";
  const envWhats = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_WHATSAPP_NUMBER || "";
  const rawFallbackPhone = (queryWhats || cfg.supportWhatsapp || envWhats || "5513996650781").replace(/\D/g, "");
  const fallbackPhone =
    rawFallbackPhone && !rawFallbackPhone.startsWith("55") && (rawFallbackPhone.length === 10 || rawFallbackPhone.length === 11)
      ? `55${rawFallbackPhone}`
      : rawFallbackPhone;

  const [resolvedPhone, setResolvedPhone] = useState<string>(fallbackPhone);
  const [loadingPhone, setLoadingPhone] = useState<boolean>(true);
  const phonePromiseRef = useRef<Promise<string> | null>(null);

  useEffect(() => {
    let active = true;

    if (!phonePromiseRef.current) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 2000);
      const apiUrl = `https://operacao.crazymanpromos.tech/api/numero?pedido=${encodeURIComponent(effectiveOrderId)}`;

      phonePromiseRef.current = fetch(apiUrl, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as { linha?: string; numero?: string };
          const apiDigits = String(data?.numero || "").replace(/\D/g, "");
          if (apiDigits.length < 10) throw new Error("Número inválido");
          return !apiDigits.startsWith("55") && (apiDigits.length === 10 || apiDigits.length === 11)
            ? `55${apiDigits}`
            : apiDigits;
        })
        .catch(() => fallbackPhone)
        .finally(() => {
          window.clearTimeout(timeoutId);
        });
    }

    void phonePromiseRef.current.then((num) => {
      if (!active) return;
      setResolvedPhone(num || fallbackPhone);
      setLoadingPhone(false);
    });

    return () => {
      active = false;
    };
  }, [effectiveOrderId, fallbackPhone]);

  const waMessageParts = [
    "Olá! 🎅 Acabei de efetuar o pagamento do Vídeo + Carta do Papai Noel e gostaria de solicitar o recebimento do meu pedido por aqui!",
  ];
  if (childFirstName) waMessageParts.push(`Criança: ${childFirstName}`);
  if (effectiveOrderId) waMessageParts.push(`Pedido: ${effectiveOrderId}`);
  const mensagem = waMessageParts.join("\n");
  const whatsappUrl = resolvedPhone
    ? `https://wa.me/${resolvedPhone}?text=${encodeURIComponent(mensagem)}`
    : `https://wa.me/?text=${encodeURIComponent(mensagem)}`;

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

      {/* Brilho dourado sutil no fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-gold/10 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex max-w-lg flex-col items-center px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-16">
        {/* Selo de confirmação */}
        <div className="ty-pop relative flex items-center justify-center">
          <div className="relative flex size-20 items-center justify-center rounded-full border-2 border-gold bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[0_10px_28px_rgba(16,185,129,0.35)] sm:size-24">
            <Check className="size-10 stroke-[3] sm:size-12" />
          </div>
        </div>

        {/* Pill de status */}
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-300 uppercase">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>Pedido Confirmado</span>
        </div>

        {/* Título principal */}
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight text-snow sm:text-4xl">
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

        <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-snow/85 sm:text-base">
          O Papai Noel já recebeu o seu pedido aqui na Oficina do Polo Norte.
        </p>

        {/* Barra de progresso dinâmica em 3 passos */}
        <div className="mt-6 w-full rounded-2xl border border-gold/30 bg-night-deep/80 px-4 py-4 backdrop-blur-xs">
          <div className="relative flex items-center justify-between">
            <div
              aria-hidden="true"
              className="absolute top-3.5 right-6 left-6 h-0.5 bg-snow/20"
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
                        : "border-snow/35 bg-night text-snow/75"
                    }`}
                  >
                    {active ? <Check className="size-3.5 stroke-[3]" /> : s.id}
                  </span>
                  <span
                    className={`text-[11.5px] leading-tight font-semibold transition-colors duration-500 ${
                      active ? "text-snow" : "text-snow/70"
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
        <div className="mt-6 w-full rounded-3xl border-2 border-dashed border-gold/80 bg-night-deep/90 p-5 shadow-frame sm:p-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.2em] text-gold uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Próximo passo
          </p>

          <p className="mt-2.5 text-base font-bold leading-snug text-snow sm:text-lg">
            Clique no botão abaixo para solicitar o recebimento do{" "}
            <span className="text-gold">Vídeo + Carta</span> pelo WhatsApp
          </p>

          <a
            href={loadingPhone ? undefined : whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={loadingPhone}
            onClick={(e) => {
              if (loadingPhone) e.preventDefault();
            }}
            className={`chamada-response chamada-primary ty-wa-pill relative mt-5 inline-flex items-center justify-center gap-2.5 overflow-hidden text-lg ${
              loadingPhone ? "pointer-events-none opacity-75" : ""
            }`}
          >
            {loadingPhone ? (
              <>
                <LoaderCircle className="size-6 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
                <span>Carregando...</span>
              </>
            ) : (
              <>
                <MessageCircle className="size-6 shrink-0 fill-current" aria-hidden="true" />
                <span>Ir para o WhatsApp</span>
              </>
            )}
          </a>

          <p className="mt-3 text-xs text-snow/80">
            Atendimento rápido direto da Oficina do Polo Norte
          </p>
        </div>

        {/* Botão secundário tátil no estilo das opções de referência */}
        <div className="mt-6 flex w-full justify-center">
          <Link
            to="/chamada"
            className="chamada-response chamada-response--white relative inline-flex !min-h-12 !w-auto items-center justify-center gap-2 overflow-hidden !px-7 !py-3 !text-sm"
          >
            <Gift className="size-4 shrink-0 text-brand" aria-hidden="true" />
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
