import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getOrderOrDefault } from "@/lib/orderStore";

const TOTAL_STEPS = 10;

export function CriandoPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const order = getOrderOrDefault(orderId);
  const childName = order?.children[0]?.childName || "";
  const isPaid = order?.status === "paid" || order?.status === "delivered";

  const [msgIdx, setMsgIdx] = useState(0);
  const [progress, setProgress] = useState(1);

  const messages = [
    `A carta ${childName ? `da ${childName}` : "da sua família"} chegou ao Polo Norte...`,
    "O Papai Noel está lendo com os óculos na ponta do nariz...",
    "Os duendes estão separando as palavras certas...",
    "Uma pitada de magia, um pouco de carinho...",
    "O Papai Noel está assinando a resposta...",
  ];

  useEffect(() => {
    const tMsg = setInterval(() => setMsgIdx((prev) => (prev + 1) % messages.length), 2200);
    const tProg = setInterval(() => setProgress((prev) => (prev < 10 ? prev + 1 : prev)), 650);
    const tDone = setTimeout(() => {
      if (!order) return;
      if (isPaid) {
        navigate(`/video/${order.orderId}`, { replace: true });
      } else {
        navigate(`/revisar/${order.orderId}`, { replace: true });
      }
    }, 6800);

    return () => {
      clearInterval(tMsg);
      clearInterval(tProg);
      clearTimeout(tDone);
    };
  }, [order?.orderId, isPaid, navigate, messages.length]);

  return (
    <div className="scene-night relative min-h-screen overflow-hidden">
      <picture className="pointer-events-none absolute inset-0" aria-hidden="true">
        <source media="(min-width: 768px)" srcSet="/assets/workshop-desktop-OnXJ1Heo.webp" />
        <img
          src="/assets/workshop-mobile-Cokyc8um.webp"
          alt=""
          width={720}
          height={1280}
          fetchPriority="high"
          decoding="async"
          className="size-full object-cover"
        />
      </picture>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night-deep/40 via-night-deep/30 to-night-deep/95"
      />
      <Snowfall />
      <SiteHeader tone="night" />

      <main className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-6 pt-8 pb-20 text-center">
        <p className="rounded-full border border-gold/35 bg-night-deep/75 px-4 py-1 text-xs font-extrabold tracking-[0.2em] text-gold uppercase backdrop-blur-xs">
          A Oficina do Papai Noel
        </p>
        <h1 className="mt-[34vh] font-display text-3xl font-extrabold leading-tight [text-shadow:0_2px_14px_var(--night-deep)] sm:mt-[28vh] sm:text-5xl">
          A oficina está trabalhando na sua resposta
        </h1>
        <p
          role="status"
          aria-live="polite"
          className="mt-5 min-h-14 max-w-md rounded-2xl bg-night-deep/65 px-4 py-2.5 text-base font-medium leading-relaxed text-snow/95 backdrop-blur-xs sm:text-lg"
        >
          {isPaid ? "Gravando o vídeo personalizado na oficina..." : messages[msgIdx]}
        </p>

        <div
          className="mt-6 w-full max-w-md"
          role="progressbar"
          aria-label="Progresso da resposta"
          aria-valuemin={0}
          aria-valuemax={TOTAL_STEPS}
          aria-valuenow={progress}
        >
          <div className="flex justify-between">
            {Array.from({ length: TOTAL_STEPS }, (_, idx) => (
              <svg
                key={idx}
                viewBox="0 0 20 28"
                aria-hidden="true"
                className="h-7 w-5 transition-all duration-700"
                style={{
                  opacity: idx < progress ? 1 : 0.22,
                  transform: `translateY(${idx % 2 ? 6 : -6}px) rotate(${idx % 2 ? 12 : -12}deg)`,
                }}
              >
                <ellipse cx="10" cy="17" rx="6" ry="9" style={{ fill: "var(--snow)" }} />
                <circle cx="5" cy="5" r="2.2" style={{ fill: "var(--snow)" }} />
                <circle cx="10" cy="3" r="2.2" style={{ fill: "var(--snow)" }} />
                <circle cx="15" cy="5" r="2.2" style={{ fill: "var(--snow)" }} />
              </svg>
            ))}
          </div>
          <p className="mt-5 text-xs font-medium text-snow/80">
            Isso leva poucos instantes. Pode deixar esta página aberta.
          </p>
          {order ? (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  navigate(isPaid ? `/video/${order.orderId}` : `/revisar/${order.orderId}`, { replace: true })
                }
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-gold/55 bg-night-deep/85 px-5 py-2.5 text-xs font-extrabold text-snow shadow-md backdrop-blur-xs transition hover:bg-night-deep active:scale-95"
              >
                <span>Pular etapa</span>
                <span aria-hidden="true">⏭️</span>
              </button>
            </div>
          ) : null}
        </div>

        {!order ? (
          <div className="mt-8 space-y-4">
            <p className="text-sm text-gold">Pedido não encontrado neste navegador.</p>
            <Button variant="outline" asChild className="text-ink">
              <Link to="/chamada">Voltar à carta</Link>
            </Button>
          </div>
        ) : null}
      </main>

      <div className="relative z-10 bg-snow text-ink">
        <SiteFooter />
      </div>
    </div>
  );
}
