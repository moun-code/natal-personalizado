import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clapperboard, Gift, MessageCircle, Mic, PenLine, Play, Wand2 } from "lucide-react";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter } from "@/components/SiteHeader";
import { BarraWhatsapp, KIT_DEMO, OfertaKit, type Kit } from "@/components/OfertaKit";
import { getOrder } from "@/lib/orderStore";
import { playQuizSound } from "@/lib/soundEffects";

const PAINEL_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PAINEL_URL ||
  "https://operacao.crazymanpromos.tech";
/** Vagas que aparecem na oferta. Fixo por enquanto: ainda não vem do painel. */
const VAGAS_RESTANTES = 36;
/** Adicionais que chegam junto com o vídeo e a carta (a ligação de Natal é à parte e não entra aqui). */
const ADICIONAIS: Record<string, string> = {
  certificate: "certificado",
  certificado: "certificado",  // nomes do painel
  kit: "kit de desenhos",
  print_kit: "kit de Natal",
  audio: "áudio",
  extra_child: "vídeo da outra criança",
};
function listaPtBr(itens: string[]) {
  return itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Pergunta ao painel a cada 10 s se o vídeo já pode ser visto. Depois de 3 min avisa que vai demorar.
 *  O painel também diz se o pedido tem o order bump do WhatsApp: aí vem o link do botão "Receber no WhatsApp". */
function useVideo(orderId: string) {
  const [link, setLink] = useState("");
  const [zap, setZap] = useState("");
  const [kit, setKit] = useState<Kit | null>(null);
  const [bumps, setBumps] = useState<string[] | null>(null);  // null: o painel ainda não respondeu
  const [cenaNova, setCenaNova] = useState(false);  // o painel precisa gerar a cena com o nome: a entrega não é imediata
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
        const data = (await res.json()) as { pronto?: boolean; link?: string; whatsapp?: boolean; zap?: string; kit?: Kit; bumps?: string[]; cena_nova?: boolean };
        if (ativo && data.whatsapp && data.zap) setZap(data.zap);
        if (ativo && data.kit?.capa) setKit(data.kit);
        if (ativo && Array.isArray(data.bumps)) setBumps(data.bumps);
        if (ativo && typeof data.cena_nova === "boolean") setCenaNova(data.cena_nova);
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

  return { link, zap, kit, bumps, cenaNova, demorou };
}


/** Botão grande e verde do order bump: a cliente chama primeiro, e o vídeo chega direto no WhatsApp dela. */
function BotaoWhatsapp({ href }: { href: string }) {
  return (
    <div className="mt-5 w-full">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="chamada-response chamada-primary chamada-verde relative inline-flex w-full items-center justify-center gap-2 overflow-hidden !min-h-12 !px-3 !py-2 !text-[15px] leading-tight"
      >
        <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
        <span>Receber o meu pedido no Whatsapp</span>
      </a>
      <p className="mt-4 text-[13px] leading-snug text-balance text-snow/90 sm:text-sm">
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
function Preparando() {
  const [atual, setAtual] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setAtual((n) => Math.min(n + 1, ETAPAS_VIDEO.length - 1)), 13000);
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
            <span className="ty-pontos" aria-hidden="true" />
          </p>
        </div>
        {/* Barra de carregamento */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
          <div className="ty-barra h-full w-1/3 bg-gold" />
        </div>
      </div>
      <div aria-hidden="true" className="flex justify-center gap-1.5 py-2.5">
        {ETAPAS_VIDEO.map((e, i) => (
          <span
            key={e.texto}
            className={`h-1.5 rounded-full transition-all duration-500 ${i < atual ? "w-5 bg-emerald-400" : i === atual ? "ty-ping w-8 bg-gold" : "w-5 bg-snow/25"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Convite para rolar: um dedo translúcido que arrasta para cima (a tela desce). Só gesto, sem botão. Some depois que a pessoa rola. */
function DicaRolagem({ comBarra }: { comBarra: boolean }) {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    const onScroll = () => setVisivel(window.scrollY < 120);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed right-7 ${comBarra ? "bottom-[calc(6.75rem+env(safe-area-inset-bottom))]" : "bottom-[calc(2rem+env(safe-area-inset-bottom))]"} z-30 h-28 w-10 transition-opacity duration-300 ${visivel ? "opacity-100" : "opacity-0"}`}
    >
      <div className="ty-dedo absolute bottom-0 left-1/2 -ml-[18px] size-9">
        {/* rastro: acompanha a bolinha e some para trás */}
        <span className="ty-rastro absolute top-1/2 left-1/2 -ml-1.5 h-16 w-3 origin-top bg-gradient-to-b from-white/55 to-transparent blur-[2px] [clip-path:polygon(0_0,100%_0,65%_100%,35%_100%)]" />
        <span className="absolute inset-0 rounded-full border-2 border-white/90 bg-white/40 shadow-[0_0_14px_rgba(255,255,255,0.55)]" />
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

  const { link: linkDoPainel, zap: zapDoPainel, kit: kitDoPainel, bumps: bumpsDoPainel, cenaNova, demorou } = useVideo(effectiveOrderId);
  // Só para testar o visual: ?demo=kit&pronto=1 mostra a página com o vídeo pronto
  const zapLink = zapDoPainel || (searchParams?.get("demo") === "kit" && searchParams?.get("zap") ? "https://wa.me/5500000000000" : "");  // teste: &zap=1 simula quem comprou o bump do WhatsApp
  // Adicionais comprados: o painel diz (data.bumps); se não disser, vale o que ficou salvo no navegador no checkout.
  // Teste: &bumps=certificate,print_kit
  const chavesBump = bumpsDoPainel
    ? bumpsDoPainel
    : searchParams?.get("demo") === "kit" && searchParams.get("bumps")
      ? searchParams.get("bumps")!.split(",")
      : Object.entries(lastOrder?.bumps || {}).filter(([, v]) => v).map(([k]) => k);
  const adicionais = listaPtBr(chavesBump.filter((k) => ADICIONAIS[k]).map((k) => ADICIONAIS[k]));
  const videoLink = linkDoPainel || (searchParams?.get("demo") === "kit" && searchParams?.get("pronto") ? "#" : "");
  const kit = kitDoPainel || (searchParams?.get("demo") === "kit" ? KIT_DEMO : null);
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

  // Quem não comprou o WhatsApp só vê a barra fixa depois de sair da seção do pedido (o card #status).
  const [statusNaTela, setStatusNaTela] = useState(true);
  useEffect(() => {
    const el = document.getElementById("status");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setStatusNaTela(e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const barraVisivel = Boolean(zapLink) || !statusNaTela;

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
        @keyframes ty-troca { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ty-rastro { 0%, 15% { opacity: 0; transform: scaleY(0); } 40% { opacity: 1; transform: scaleY(1); } 75% { opacity: 1; transform: scaleY(1); } 100% { opacity: 0; transform: scaleY(1); } }
        @keyframes ty-dedo { 0% { transform: translateY(0) scale(.8); opacity: 0; } 15% { opacity: 1; transform: translateY(0) scale(1); } 75% { opacity: 1; } 100% { transform: translateY(-4.5rem) scale(.9); opacity: 0; } }
        @keyframes ty-rec { 50% { opacity: .45; } }
        @keyframes ty-ico { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        @keyframes ty-ping { 0% { box-shadow: 0 0 0 0 rgba(242,193,78,0.7); } 100% { box-shadow: 0 0 0 7px rgba(242,193,78,0); } }
        @keyframes ty-pontos { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75%, 100% { content: "..."; } }
        .ty-pontos::after { content: "..."; }
        @media (prefers-reduced-motion: no-preference) {
          .ty-rastro { animation: ty-rastro 2.4s ease-in-out infinite; }
          .ty-dedo { animation: ty-dedo 2.4s ease-in-out infinite; }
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
        {/* Barra de progresso dinâmica em 3 passos (compacta) */}
        <div className="mt-3 w-full rounded-xl border border-gold/30 bg-night-deep/80 px-2 py-2 backdrop-blur-xs">
          <div className="relative flex items-start">
            <div aria-hidden="true" className="absolute top-3 right-[16.67%] left-[16.67%] h-0.5 bg-snow/20" />
            <div
              aria-hidden="true"
              className="absolute top-3 left-[16.67%] h-0.5 bg-gradient-to-r from-emerald-400 to-gold transition-all duration-700"
              style={{ width: etapa === 1 ? "0%" : etapa === 2 ? "33.33%" : "66.66%" }}
            />
            {steps.map((s) => {
              const active = etapa >= s.id;
              return (
                <div key={s.id} className="relative z-10 flex w-1/3 flex-col items-center gap-1">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full border text-[11px] font-extrabold transition-all duration-500 ${
                      active
                        ? "border-gold bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.45)]"
                        : "border-snow/35 bg-night text-snow/75"
                    }`}
                  >
                    {active && (s.id !== 2 || videoLink) ? <Check className="size-3.5 stroke-[3]" /> : s.id}
                  </span>
                  <span className={`text-xs leading-none font-semibold transition-colors duration-500 ${active ? "text-snow" : "text-snow/70"}`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card principal: o vídeo, e o WhatsApp como cópia */}
        <div id="status" className="mt-4 w-full scroll-mt-4 rounded-3xl border border-gold/50 bg-night-deep/90 p-4 shadow-frame sm:mt-6 sm:p-6">
          <div aria-live="polite" className="flex items-center gap-3 text-left">
            <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-gold/15 text-2xl">
              {videoLink ? "🎬" : "🎅"}
            </span>
            <p className="text-base leading-snug font-bold text-snow">
              {videoLink ? (
                <>
                  O vídeo {childFirstName ? <>de <span className="text-emerald-500">{childFirstName}</span></> : "do Papai Noel"} está pronto!
                </>
              ) : demorou ? (
                <>
                  O Papai Noel ainda está caprichando. Pode fechar esta tela: <span className="text-emerald-500">avisamos quando ficar pronto</span>.
                </>
              ) : (
                <>
                  O Papai Noel está preparando o <span className="text-emerald-500">vídeo{childFirstName ? ` de ${childFirstName}` : ""}</span> ✨
                </>
              )}
            </p>
          </div>

          {adicionais && (
            <p className="mt-2.5 text-left text-[13px] leading-snug text-snow/80">
              {videoLink ? "Seus adicionais" : "Os adicionais da sua compra"} ({adicionais}){" "}
              {videoLink ? "chegam" : "também serão entregues"} junto com o vídeo e a carta.
            </p>
          )}

          {zapLink && !videoLink && <BotaoWhatsapp href={zapLink} />}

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

          {videoLink && zapLink && (
            <a
              href={zapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-emerald-400/50 px-4 text-[13px] font-bold text-emerald-300 transition-colors hover:bg-emerald-400/10"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Receber vídeo + carta no meu WhatsApp
            </a>
          )}

          {(videoLink || !zapLink) && (
            <div className="mt-3 space-y-1.5 text-[13px] leading-snug text-balance text-snow/75">
              {videoLink ? (
                <p>{`Enviamos para o seu ${zapLink ? "WhatsApp e e-mail" : "e-mail"} também.`}</p>
              ) : (
                <>
                  <p>
                    ✅ <b className="text-snow">Pedido confirmado!</b> O Papai Noel já está preparando o vídeo de{" "}
                    {nomeOferta || "a sua criança"}.
                  </p>
                  {cenaNova ? (
                    <div className="my-2 rounded-2xl border-2 border-gold bg-gold/15 px-4 py-3 text-center">
                      <p className="font-display text-lg font-extrabold leading-snug text-gold sm:text-xl">
                        ⏱️ Tempo médio de entrega: em até 2 horas
                      </p>
                      <p className="mt-1 text-[14px] leading-snug text-snow">
                        {`Estamos gravando a cena com o nome de ${nomeOferta || "a sua criança"}. O tempo médio de entrega desse pedido é de cerca de até duas horas, direto no seu ${zapLink ? "WhatsApp e e-mail" : "e-mail"}.`}
                      </p>
                    </div>
                  ) : (
                    <p>
                      {`Assim que ficar pronto, enviamos automaticamente para o seu ${zapLink ? "WhatsApp e e-mail" : "e-mail"}.`}
                    </p>
                  )}
                </>
              )}
              <p>
                📧 <b className="text-snow">Confira todas as abas do seu e-mail</b> (Principal, Promoções, Social e Spam).
              </p>
            </div>
          )}
        </div>

        {/* Headline da oferta: logo abaixo do bloco do vídeo */}
        {kit && (
          <div className="mt-6 w-full">
            <h1 className="font-display text-xs leading-[1.2] font-extrabold text-balance text-snow sm:text-base">
              Como agradecimento, liberamos um <span className="text-gold">desconto no Kit Noite Mágica</span> para{" "}
              <span className="text-gold">{nomeOferta || "a sua criança"}</span>.
            </h1>
            <p className="mt-1.5 text-[13px] text-balance text-snow/80">Limitado aos primeiros 500 clientes de hoje!</p>
            <p className="mx-auto mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-white">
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
          <OfertaKit kit={kit} nome={nomeOferta} pedido={effectiveOrderId} />
        )}

        {/* Botão secundário tátil no estilo das opções de referência */}
        <div className="mt-5 flex w-full justify-center">
          <Link
            to="/chamada"
            className="chamada-response chamada-response--white relative inline-flex !min-h-12 !w-auto items-center justify-center gap-2 overflow-hidden !px-7 !py-3 !text-sm"
          >
            <Gift className="size-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Fazer um vídeo para outra criança</span>
          </Link>
        </div>

      </main>

      <div className={`relative z-10 border-t border-snow/10 bg-night-deep/85 pb-20`}>
        <SiteFooter tone="night" />
      </div>
      {kit && <DicaRolagem comBarra={barraVisivel} />}
      <BarraWhatsapp zap={zapLink} pedidoUrl={pedidoUrl} mostrar={barraVisivel} />
    </div>
  );
}
