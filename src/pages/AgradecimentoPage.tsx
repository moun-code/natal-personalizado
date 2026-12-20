import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clapperboard, Gift, MessageCircle, Mic, PenLine, Play, Sparkles, Wand2 } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, useSupportUrl } from "@/components/SiteHeader";
import { BarraWhatsapp, BotoesSecundarios, KIT_DEMO, OfertaKit, type Kit } from "@/components/OfertaKit";
import { getOrder } from "@/lib/orderStore";
import { playQuizSound } from "@/lib/soundEffects";

const PAINEL_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PAINEL_URL ||
  "https://operacao.crazymanpromos.tech";
/** Vagas que aparecem na oferta. Fixo por enquanto: ainda não vem do painel. */
const VAGAS_RESTANTES = 36;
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

/** Etapas da produção: andam sozinhas e a última fica pulsando até o vídeo ficar pronto. */
const ETAPAS_VIDEO = [
  { icone: PenLine, texto: "Escrevendo a carta do Papai Noel" },
  { icone: Mic, texto: "Gravando a voz com o nome da criança" },
  { icone: Wand2, texto: "Montando o vídeo com a magia do Natal" },
  { icone: Clapperboard, texto: "Revisando tudo antes de enviar" },
];

/** Espera: parece uma ilha de edição, com etapas que avançam, para ninguém achar que o vídeo só está "carregando". */
function Preparando({ nome }: { nome: string }) {
  const [atual, setAtual] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setAtual((n) => Math.min(n + 1, ETAPAS_VIDEO.length - 1)), 9000);
    return () => window.clearInterval(t);
  }, []);
  const Icone = ETAPAS_VIDEO[atual].icone;

  return (
    <div className="relative mt-4 w-full overflow-hidden rounded-2xl border border-gold/40 bg-night">
      <div className="relative aspect-video w-full">
        <img src="/images/santa-example-br.webp" alt="" className="size-full scale-110 object-cover blur-sm brightness-[0.35]" />
        <div aria-hidden="true" className="ty-rec absolute top-2.5 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase">
          <span className="size-2 rounded-full bg-red-500" />
          Em produção
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4">
          <span className="ty-ico flex size-12 items-center justify-center rounded-full bg-gold text-night-deep shadow-[0_0_24px_rgba(242,193,78,0.55)] sm:size-14">
            <Icone key={atual} className="ty-troca size-6 sm:size-7" aria-hidden="true" />
          </span>
          <p key={`t${atual}`} className="ty-troca text-center text-sm leading-snug font-extrabold text-white sm:text-base">
            {ETAPAS_VIDEO[atual].texto}
            {nome ? <> de <span className="text-gold">{nome}</span></> : null}
            <span className="ty-pontos" aria-hidden="true" />
          </p>
        </div>
        {/* Linha do tempo de edição: pedaços de vídeo passando */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3 overflow-hidden bg-black/60">
          <div className="ty-filme flex h-full w-max gap-1">
            {Array.from({ length: 40 }).map((_, i) => (
              <span key={i} className="h-full w-5 rounded-[2px] bg-gold/55" style={{ opacity: 0.35 + (((i % 20) * 37) % 60) / 100 }} />
            ))}
          </div>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-3 text-left">
        {ETAPAS_VIDEO.map((e, i) => {
          const feito = i < atual;
          const emCurso = i === atual;
          return (
            <li key={e.texto} className={`flex items-center gap-1.5 text-[11px] leading-tight font-semibold transition-colors duration-500 ${feito ? "text-emerald-300" : emCurso ? "text-gold" : "text-snow/45"}`}>
              <span className={`flex size-4 shrink-0 items-center justify-center rounded-full ${feito ? "bg-emerald-500 text-white" : emCurso ? "ty-ping bg-gold text-night-deep" : "border border-snow/30"}`}>
                {feito ? <Check className="size-2.5 stroke-[3.5]" /> : null}
              </span>
              {e.texto}
            </li>
          );
        })}
      </ul>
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
        @keyframes ty-filme { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes ty-troca { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ty-rec { 50% { opacity: .45; } }
        @keyframes ty-ico { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        @keyframes ty-ping { 0% { box-shadow: 0 0 0 0 rgba(242,193,78,0.7); } 100% { box-shadow: 0 0 0 7px rgba(242,193,78,0); } }
        @keyframes ty-pontos { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75%, 100% { content: "..."; } }
        .ty-pontos::after { content: "..."; }
        @media (prefers-reduced-motion: no-preference) {
          .ty-filme { animation: ty-filme 14s linear infinite; }
          .ty-troca { animation: ty-troca .45s ease-out both; }
          .ty-rec span { animation: ty-rec 1.2s ease-in-out infinite; }
          .ty-ico { animation: ty-ico 1.8s ease-in-out infinite; }
          .ty-ping { animation: ty-ping 1.4s ease-out infinite; }
          .ty-pontos::after { animation: ty-pontos 1.5s steps(1) infinite; }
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

        {/* Barra de progresso dinâmica em 3 passos (compacta) */}
        <div className="mt-2.5 w-full rounded-xl border border-gold/30 bg-night-deep/80 px-2 py-1.5 backdrop-blur-xs">
          <div className="relative flex items-start">
            <div aria-hidden="true" className="absolute top-2.5 right-[16.67%] left-[16.67%] h-0.5 bg-snow/20" />
            <div
              aria-hidden="true"
              className="absolute top-2.5 left-[16.67%] h-0.5 bg-gradient-to-r from-emerald-400 to-gold transition-all duration-700"
              style={{ width: etapa === 1 ? "0%" : etapa === 2 ? "33.33%" : "66.66%" }}
            />
            {steps.map((s) => {
              const active = etapa >= s.id;
              return (
                <div key={s.id} className="relative z-10 flex w-1/3 flex-col items-center gap-0.5">
                  <span
                    className={`flex size-5 items-center justify-center rounded-full border text-[10px] font-extrabold transition-all duration-500 ${
                      active
                        ? "border-gold bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.45)]"
                        : "border-snow/35 bg-night text-snow/75"
                    }`}
                  >
                    {active && (s.id !== 2 || videoLink) ? <Check className="size-3 stroke-[3]" /> : s.id}
                  </span>
                  <span className={`text-[11px] leading-none font-semibold transition-colors duration-500 ${active ? "text-snow" : "text-snow/70"}`}>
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

          {!videoLink && <Preparando nome={childFirstName || nomeOferta} />}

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

        {/* Headline da oferta: logo abaixo do bloco do vídeo */}
        {kit && (
          <div className="mt-6 w-full">
            <h1 className="font-display text-[22px] leading-tight font-extrabold text-balance text-snow sm:text-3xl">
              Como agradecimento a sua compra, liberamos um <span className="text-gold">desconto no nosso Kit Noite Mágica</span> para{" "}
              <span className="text-gold">{nomeOferta || "a sua criança"}</span>.
            </h1>
            <p className="mt-2 text-sm font-bold text-balance text-snow/90">Desconto limitado aos primeiros 500 clientes de hoje!</p>
            <p className="mx-auto mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-white">
              <span className="ty-rec"><span className="block size-2 rounded-full bg-white" /></span>
              Restam apenas {VAGAS_RESTANTES}
            </p>
          </div>
        )}

        {/* Sem kit (oferta ainda não liberada pelo painel): mantém o título de agradecimento de sempre */}
        {!kit && (
          <h1 className="mt-6 font-display text-[22px] leading-tight font-extrabold text-balance text-snow sm:text-3xl">
            {childFirstName ? (
              <>A magia para <span className="text-gold">{childFirstName}</span> já começou!</>
            ) : (
              <>Obrigado! A magia do Natal <span className="text-gold">já começou!</span></>
            )}
          </h1>
        )}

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
