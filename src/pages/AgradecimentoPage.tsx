import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gift, MessageCircle, Play, Sparkles } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, useSupportUrl } from "@/components/SiteHeader";
import { BarraWhatsapp, BotoesSecundarios, KIT_DEMO, OfertaKit, type Kit } from "@/components/OfertaKit";
import { getOrder } from "@/lib/orderStore";
import { playQuizSound } from "@/lib/soundEffects";

const PAINEL_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PAINEL_URL ||
  "https://operacao.crazymanpromos.tech";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Pergunta ao painel a cada 10 s se o vídeo já pode ser visto. Depois de 3 min avisa que vai demorar.
 *  O painel também diz se o pedido tem o order bump do WhatsApp: aí vem o link do botão "Receber no WhatsApp". */
function useVideo(orderId: string) {
  const [link, setLink] = useState("");
  const [zap, setZap] = useState("");
  const [kit, setKit] = useState<Kit | null>(null);
  const [demorou, setDemorou] = useState(false);

  useEffect(() => {
    if (!UUID.test(orderId)) {
      setDemorou(true);
      return;
    }
    let ativo = true;
    let timer = 0;
    const inicio = Date.now();
    const consultar = async () => {
      try {
        const res = await fetch(`${PAINEL_URL}/api/video?pedido=${orderId}`, { cache: "no-store" });
        const data = (await res.json()) as { pronto?: boolean; link?: string; whatsapp?: boolean; zap?: string; kit?: Kit };
        if (ativo && data.whatsapp && data.zap) setZap(data.zap);
        if (ativo && data.kit?.capa) setKit(data.kit);
        if (ativo && data.pronto && data.link) {
          setLink(data.link);
          playQuizSound("festa");
          return;
        }
      } catch {
        // sem rede ou painel reiniciando: tenta de novo
      }
      if (!ativo) return;
      const passou = Date.now() - inicio;
      if (passou > 3 * 60_000) setDemorou(true);
      timer = window.setTimeout(consultar, passou > 3 * 60_000 ? 30_000 : 10_000);
    };
    void consultar();
    return () => {
      ativo = false;
      window.clearTimeout(timer);
    };
  }, [orderId]);

  return { link, zap, kit, demorou };
}


/** Botão grande e verde do order bump: a cliente chama primeiro, e o vídeo chega direto no WhatsApp dela. */
function BotaoWhatsapp({ href }: { href: string }) {
  return (
    <div className="mt-5 w-full">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="ty-zap relative inline-flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-white/70 bg-[#25D366] px-5 py-4 text-lg font-extrabold text-white shadow-[0_10px_28px_rgba(37,211,102,0.45)] transition-transform active:scale-[0.98] sm:text-xl"
      >
        <MessageCircle className="size-7 shrink-0 fill-white/20" aria-hidden="true" />
        <span>Receber meu vídeo no WhatsApp</span>
      </a>
      <p className="mt-2 text-[13px] leading-snug text-balance text-snow/90 sm:text-sm">
        Você contratou a entrega direto no WhatsApp. <b className="text-gold">Toque no botão e aperte enviar</b> na
        mensagem que já vem pronta: assim que o vídeo e a carta ficarem prontos, chegam na mesma conversa.
      </p>
    </div>
  );
}

/** Espera: imagem borrada e escura para ninguém achar que já é o vídeo. */
function Preparando() {
  return (
    <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-gold/40">
      <img src="/images/santa-example-br.webp" alt="" className="size-full scale-110 object-cover blur-md brightness-[0.3]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3">
        <span aria-hidden="true" className="size-10 rounded-full border-4 border-white/20 sm:size-14 border-t-gold motion-safe:animate-spin" />
        <p className="mt-1 text-base font-extrabold text-white sm:text-lg">Preparando o vídeo...</p>
        <p className="rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-night-deep">Ainda não está pronto</p>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
        <div className="ty-barra h-full w-1/3 bg-gold" />
      </div>
    </div>
  );
}

export function AgradecimentoPage() {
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

  const { link: videoLink, zap: zapLink, kit: kitDoPainel, demorou } = useVideo(effectiveOrderId);
  const kit = kitDoPainel || (searchParams?.get("demo") === "kit" ? KIT_DEMO : null);
  const suporte = useSupportUrl();
  const whatsapp = zapLink || suporte;  // quem comprou o bump vai para a conversa da entrega; os outros, para o suporte
  const pedidoUrl = videoLink || "#status";
  const nomeOferta = (searchParams?.get("nome") || "").trim().split(/\s+/)[0] || childFirstName || kit?.crianca || "";

  // Animação dinâmica de progresso da oficina (1 -> 2 -> 3)
  const [stage, setStage] = useState(1);

  useEffect(() => {
    playQuizSound("festa");
    const t1 = window.setTimeout(() => setStage(2), 700);
    return () => {
      window.clearTimeout(t1);
    };
  }, []);

  const etapa = videoLink ? 3 : stage;

  const steps = [
    { id: 1, label: "Pago" },
    { id: 2, label: "Preparando" },
    { id: 3, label: "Pronto" },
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
        @keyframes ty-barra { from { transform: translateX(-100%); } to { transform: translateX(350%); } }
        @keyframes ty-zap { 0%, 100% { box-shadow: 0 10px 28px rgba(37,211,102,0.45), 0 0 0 0 rgba(37,211,102,0.55); } 60% { box-shadow: 0 10px 28px rgba(37,211,102,0.45), 0 0 0 14px rgba(37,211,102,0); } }
        @media (prefers-reduced-motion: no-preference) {
          .ty-barra { animation: ty-barra 1.8s ease-in-out infinite; }
          .ty-zap { animation: ty-zap 2s ease-out infinite; }
        }
      `}</style>

      <Snowfall density={0.22} />

      {/* Brilho dourado sutil no fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-gold/10 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex max-w-lg flex-col items-center px-4 pt-6 pb-12 text-center sm:px-6 sm:pt-16 sm:pb-16">
        {/* Pill de status */}
        <div className="ty-pop inline-flex items-center gap-2 rounded-full border border-emerald-400/40 sm:mt-5 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-300 uppercase">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>Pedido Confirmado</span>
        </div>

        {/* Título principal */}
        <h1 className="mt-3 font-display text-[26px] font-extrabold leading-tight text-balance text-snow sm:mt-4 sm:text-4xl">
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

        <p className="mt-2 max-w-md text-sm leading-relaxed text-balance text-snow/85 sm:text-base">
          O Papai Noel já recebeu o seu pedido aqui na Oficina do Polo Norte.
        </p>

        {/* Barra de progresso dinâmica em 3 passos */}
        <div className="mt-4 w-full rounded-2xl border border-gold/30 bg-night-deep/80 px-2 py-3 backdrop-blur-xs sm:mt-6">
          <div className="relative flex items-start">
            <div
              aria-hidden="true"
              className="absolute top-3.5 right-[16.67%] left-[16.67%] h-0.5 bg-snow/20"
            />
            <div
              aria-hidden="true"
              className="absolute top-3.5 left-[16.67%] h-0.5 bg-gradient-to-r from-emerald-400 to-gold transition-all duration-700"
              style={{ width: etapa === 1 ? "0%" : etapa === 2 ? "33.33%" : "66.66%" }}
            />
            {steps.map((s) => {
              const active = etapa >= s.id;
              return (
                <div key={s.id} className="relative z-10 flex w-1/3 flex-col items-center gap-1.5">
                  <span
                    className={`flex size-7 items-center justify-center rounded-full border text-xs font-extrabold transition-all duration-500 ${
                      active
                        ? "scale-105 border-gold bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.45)]"
                        : "border-snow/35 bg-night text-snow/75"
                    }`}
                  >
                    {active && (s.id !== 2 || videoLink) ? <Check className="size-3.5 stroke-[3]" /> : s.id}
                  </span>
                  <span
                    className={`text-xs leading-tight font-semibold transition-colors duration-500 ${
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

        {/* Card principal: o vídeo, e o WhatsApp como cópia */}
        <div id="status" className="mt-4 w-full scroll-mt-4 rounded-3xl border-2 border-dashed border-gold/80 bg-night-deep/90 p-4 shadow-frame sm:mt-6 sm:p-6">
          <div aria-live="polite">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.2em] text-gold uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {videoLink ? "Chegou!" : demorou ? "Está quase" : "Agora mesmo"}
            </p>

            <p className="mt-2 text-base font-bold leading-snug text-balance text-snow sm:text-lg">
              {videoLink ? (
                <>
                  O vídeo {childFirstName ? <>de <span className="text-gold">{childFirstName}</span></> : "do Papai Noel"} está pronto!
                </>
              ) : demorou ? (
                <>
                  O Papai Noel ainda está caprichando no <span className="text-gold">Vídeo + Carta</span>. Pode fechar esta
                  tela: avisamos você quando ficar pronto.
                </>
              ) : (
                <>
                  O Papai Noel está preparando o vídeo{childFirstName ? <> de <span className="text-gold">{childFirstName}</span></> : ""}...
                </>
              )}
            </p>

            {!videoLink && !demorou && <p className="mt-1.5 text-sm text-balance text-snow/80">Leva poucos minutos. Pode esperar nesta tela.</p>}
          </div>

          {zapLink && <BotaoWhatsapp href={zapLink} />}

          {!videoLink && <Preparando />}

          {videoLink && (
            <a
              href={videoLink}
              className="chamada-response chamada-primary relative mt-5 inline-flex items-center justify-center gap-2.5 overflow-hidden text-lg"
            >
              <Play className="size-6 shrink-0 fill-current" aria-hidden="true" />
              <span>Ver o vídeo</span>
            </a>
          )}

          <p className="mt-3 text-[13px] text-balance text-snow/80 sm:text-sm">
            <MessageCircle className="mr-1.5 inline size-4 align-[-3px] text-emerald-400" aria-hidden="true" />
            {zapLink ? "Também enviamos o link por e-mail." : "Também enviamos por e-mail."}
          </p>
        </div>

        {kit && (
          <OfertaKit kit={kit} nome={nomeOferta} pedido={effectiveOrderId}>
            <BotoesSecundarios zap={whatsapp} pedidoUrl={pedidoUrl} />
          </OfertaKit>
        )}

        {/* Botão secundário tátil no estilo das opções de referência */}
        <div className="mt-5 flex w-full justify-center">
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

      <div className={`relative z-10 border-t border-snow/10 bg-night-deep/85 ${whatsapp ? "pb-20" : ""}`}>
        <SiteFooter tone="night" />
      </div>
      <BarraWhatsapp zap={whatsapp} pedidoUrl={pedidoUrl} />
    </div>
  );
}
