import React, { useRef, useState } from "react";
import {
  ChevronDown,
  Footprints,
  Gift,
  Grid3x3,
  Map,
  MessageCircle,
  PackageSearch,
  Printer,
  ScrollText,
  Search,
  Sparkles,
  Star,
  Ticket,
} from "lucide-react";

/** Dados do Kit Noite Mágica que o painel devolve junto com o pedido. */
export type Kit = {
  capa: string;
  paginas: { img: string; nome: string }[];
  preco: string;
  /** Preço do kit fora desta oferta. Sem ele, a página mostra só o preço da oferta (nada de "de" inventado). */
  precoCheio?: string;
  checkout?: string;
  crianca?: string;
};

/** Kit de exemplo (nome fictício "Sofia") para ver a oferta sem o painel: abra a página com ?demo=kit. */
const PAGINAS_DEMO: [number, string][] = [
  [0, "Capa com o nome"], [1, "Guia para os adultos"], [2, "Missão da noite de Natal"], [3, "Caça ao tesouro"],
  [4, "Bingo de Natal"], [7, "Caça-palavras com o nome"], [8, "Labirinto do trenó"], [10, "Pegadas do Papai Noel"],
  [11, "Bilhete do Papai Noel"], [12, "Cartaz do leite e biscoitos"], [13, "Vales de presente"],
];
export const KIT_DEMO: Kit = {
  capa: "/kit-demo/0.jpg",
  preco: "20",
  crianca: "Sofia",
  paginas: PAGINAS_DEMO.map(([n, nome]) => ({ img: `/kit-demo/${n}.jpg`, nome })),
};

function linkCheckout(checkout: string, pedido: string) {
  if (!checkout || !pedido) return checkout;
  return `${checkout}${checkout.includes("?") ? "&" : "?"}utm_content=${encodeURIComponent(pedido)}`;
}

function Preco({ kit, grande = false }: { kit: Kit; grande?: boolean }) {
  return (
    <p className={`text-center ${grande ? "mt-4" : "mt-3"}`}>
      {kit.precoCheio && (
        <span className="mr-2 text-sm text-snow/60 line-through decoration-brand/80">De R$ {kit.precoCheio}</span>
      )}
      <span className={`font-extrabold text-emerald-300 ${grande ? "text-3xl" : "text-2xl"}`}>
        {kit.precoCheio ? "por " : ""}R$ {kit.preco}
      </span>
      <span className="block text-xs text-snow/70">pagamento único</span>
    </p>
  );
}

/** Capa inclinada com duas páginas atrás, estrelinhas e um brilho dourado. */
function Mockup({ kit }: { kit: Kit }) {
  const [a, b] = kit.paginas.filter((p) => p.img !== kit.capa);
  return (
    <div className="relative mx-auto mt-4 aspect-[1654/2339] w-[58%] max-w-56">
      <div aria-hidden="true" className="ok-brilho absolute -inset-6 rounded-full bg-gold/25 blur-2xl" />
      {b && <img src={b.img} alt="" className="absolute inset-0 size-full translate-x-[16%] rotate-[9deg] rounded-md shadow-xl brightness-90" />}
      {a && <img src={a.img} alt="" className="absolute inset-0 size-full -translate-x-[14%] -rotate-[8deg] rounded-md shadow-xl brightness-95" />}
      <img src={kit.capa} alt="Capa do kit" className="relative size-full -rotate-2 rounded-md shadow-[0_18px_36px_rgba(0,0,0,0.55)]" />
      {[
        "-top-3 -left-4 size-5",
        "top-1/3 -right-6 size-4",
        "-bottom-2 left-2 size-3",
        "-top-5 right-4 size-3",
      ].map((pos, i) => (
        <Star key={i} aria-hidden="true" className={`ok-estrela absolute fill-gold text-gold ${pos}`} style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
    </div>
  );
}

/** Esteira das páginas: anda sozinha, em loop, e para enquanto a pessoa segura o dedo em cima. */
function Esteira({ kit }: { kit: Kit }) {
  const itens = [...kit.paginas, ...kit.paginas];  // duas voltas seguidas: o -50% da animação emenda sem pulo
  return (
    <div className="ok-esteira -mx-4 overflow-hidden py-4 sm:-mx-6" aria-label="Páginas do kit">
      <div className="ok-trilho flex w-max gap-3 pr-3">
        {itens.map((p, i) => (
          <figure
            key={i}
            aria-hidden={i >= kit.paginas.length}
            className={`w-36 shrink-0 sm:w-40 ${i % 2 ? "rotate-2" : "-rotate-2"}`}
          >
            <img src={p.img} alt={p.nome} loading="lazy" className="aspect-[1654/2339] w-full rounded-md bg-[#f3efe4] shadow-[0_10px_24px_rgba(0,0,0,0.5)]" />
            <figcaption className="mt-2 text-center text-[11px] font-bold text-gold">{p.nome}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/** Laço de presente em SVG: fica no meio da fita, em cima do card. */
function Laco() {
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true" className="h-full w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]">
      <defs>
        <linearGradient id="ok-fita" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a68" />
          <stop offset=".45" stopColor="#d0142f" />
          <stop offset="1" stopColor="#8a0a1d" />
        </linearGradient>
        <linearGradient id="ok-no" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6b78" />
          <stop offset="1" stopColor="#a50d24" />
        </linearGradient>
      </defs>
      {/* pontas */}
      <path d="M55 46 L36 82 L45 77 L50 84 L62 48Z" fill="url(#ok-fita)" stroke="#f2c14e" strokeWidth="1.2" />
      <path d="M65 46 L84 82 L75 77 L70 84 L58 48Z" fill="url(#ok-fita)" stroke="#f2c14e" strokeWidth="1.2" />
      {/* alças */}
      <path d="M60 42 C42 8, 6 10, 8 34 C10 54, 42 54, 60 42Z" fill="url(#ok-fita)" stroke="#f2c14e" strokeWidth="1.6" />
      <path d="M60 42 C78 8, 114 10, 112 34 C110 54, 78 54, 60 42Z" fill="url(#ok-fita)" stroke="#f2c14e" strokeWidth="1.6" />
      {/* dobra de dentro das alças */}
      <path d="M57 41 C44 24, 22 22, 20 33 C20 42, 42 46, 57 41Z" fill="#5c0614" opacity=".45" />
      <path d="M63 41 C76 24, 98 22, 100 33 C100 42, 78 46, 63 41Z" fill="#5c0614" opacity=".45" />
      {/* brilho do cetim */}
      <path d="M16 26 C24 14, 40 14, 50 26" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M104 26 C96 14, 80 14, 70 26" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="2.5" strokeLinecap="round" />
      {/* nó */}
      <rect x="51" y="33" width="18" height="17" rx="6" fill="url(#ok-no)" stroke="#f2c14e" strokeWidth="1.6" />
      <path d="M55 37 h8" stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const ITENS = [
  { icone: ScrollText, texto: "Bilhete do Papai Noel e cartaz do leite com biscoitos" },
  { icone: Footprints, texto: "Pegadas para marcar o caminho dele pela casa" },
  { icone: Map, texto: "Caça ao tesouro com pistas para esconder" },
  { icone: Grid3x3, texto: "Bingo de Natal para a ceia" },
  { icone: Search, texto: "Caça-palavras com o nome e labirinto do trenó" },
  { icone: Ticket, texto: "Vales-presente para entregar no dia 25" },
  { icone: Printer, texto: "Guia para os adultos e brincadeiras sem imprimir" },
];

const PASSOS = [
  ["Dia 24, à tarde", "Imprima o kit e esconda as pistas da caça ao tesouro."],
  ["Durante a ceia", "Bingo e caça-palavras seguram a ansiedade até a hora dos presentes."],
  ["Antes de dormir", "A criança deixa o leite e os biscoitos com o cartaz."],
  ["De madrugada", "Você deixa o bilhete do Papai Noel e as pegadas pela casa."],
  ["Dia 25", "Ela acorda, encontra as provas e ganha os vales-presente."],
];

export function OfertaKit({ kit, nome, pedido, children }: { kit: Kit; nome: string; pedido: string; children?: React.ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const detalhes = useRef<HTMLDivElement>(null);
  const titulo = nome ? `Kit Noite Mágica de ${nome}` : "Kit Noite Mágica de Natal";
  const checkout = linkCheckout(kit.checkout || "", pedido);
  const [aviso, setAviso] = useState(false);

  const [desfazendo, setDesfazendo] = useState(false);

  // Primeiro o laço se desfaz e a fita sai; depois a oferta abre.
  const abrir = () => {
    if (aberta || desfazendo) return;
    const semAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setDesfazendo(true);
    window.setTimeout(() => {
      setAberta(true);
      requestAnimationFrame(() => detalhes.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }, semAnimacao ? 0 : 650);
  };

  return (
    <section id="oferta" aria-labelledby="oferta-titulo" className="mt-6 w-full scroll-mt-4">
      <style>{`
        @keyframes ok-pisca { 0%,100% { opacity: .35; transform: scale(.8) } 50% { opacity: 1; transform: scale(1.1) } }
        @keyframes ok-respira { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
        @media (prefers-reduced-motion: no-preference) {
          .ok-estrela { animation: ok-pisca 2.4s ease-in-out infinite; }
          .ok-brilho { animation: ok-respira 3.2s ease-in-out infinite; }
        }
        @keyframes ok-anda { to { transform: translateX(-50%); } }
        .ok-esteira { mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
        @media (prefers-reduced-motion: no-preference) {
          .ok-trilho { animation: ok-anda 20s linear infinite; }
          .ok-esteira:hover .ok-trilho, .ok-esteira:active .ok-trilho { animation-play-state: paused; }
        }
        @media (prefers-reduced-motion: reduce) { .ok-esteira { overflow-x: auto; } }
        .ok-cetim { background: linear-gradient(180deg, #ff5a68 0%, #d0142f 45%, #8a0a1d 100%); }
        .ok-fita-e, .ok-fita-d, .ok-laco { transition: transform .6s cubic-bezier(.6,-.2,.7,1), opacity .6s ease; }
        .ok-solto .ok-fita-e { transform: translateX(-105%); }
        .ok-solto .ok-fita-d { transform: translateX(105%); }
        .ok-solto .ok-laco { transform: translateY(-30%) scale(1.35) rotate(-18deg); opacity: 0; }
        @keyframes ok-balanca { 0%,100% { transform: rotate(0) } 50% { transform: rotate(-4deg) } }
        @media (prefers-reduced-motion: no-preference) { .ok-laco-vivo { animation: ok-balanca 2.6s ease-in-out infinite; transform-origin: 50% 50%; } }
      `}</style>

      <div className={`relative overflow-hidden rounded-3xl border border-gold/50 bg-gradient-to-b from-[#123d2c] to-night-deep/95 px-4 pt-5 pb-5 shadow-frame sm:px-6 ${desfazendo ? "ok-solto" : ""}`}>
        {/* Fita de presente: duas metades que saem para os lados quando a oferta abre */}
        {!aberta && (
          <div aria-hidden="true" className="pointer-events-none relative -mx-4 -mt-5 mb-2 h-32 sm:-mx-6">
            <div className="absolute inset-x-0 top-7 flex h-11 overflow-hidden">
              <div className="ok-fita-e ok-cetim flex w-1/2 border-y-2 border-gold/80 items-center justify-start pl-5 text-sm font-extrabold tracking-[0.2em] text-white uppercase shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
                Oferta
              </div>
              <div className="ok-fita-d ok-cetim flex w-1/2 border-y-2 border-gold/80 items-center justify-end pr-5 text-sm font-extrabold tracking-[0.2em] text-white uppercase shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
                Bônus
              </div>
            </div>
            <div className="ok-laco absolute top-1 left-1/2 h-32 w-44 -translate-x-1/2">
              <div className="ok-laco-vivo absolute inset-0">
                <Laco />
              </div>
            </div>
          </div>
        )}
        <p className="text-center text-xs font-bold text-gold">Oferta especial para quem acabou de comprar</p>
        <h2 id="oferta-titulo" className="mt-1 text-center font-display text-2xl leading-tight font-extrabold text-snow sm:text-3xl">
          {titulo}
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-center text-sm text-balance text-snow/80">
          15 páginas para imprimir com o nome, com brincadeiras e as provas de que o Papai Noel passou pela sua casa.
        </p>

        <Mockup kit={kit} />
        <Preco kit={kit} />

        <button
          type="button"
          onClick={abrir}
          aria-expanded={aberta}
          aria-controls="oferta-detalhes"
          className="chamada-response chamada-primary relative mt-4 inline-flex w-full items-center justify-center gap-2 overflow-hidden text-lg"
        >
          <Gift className="size-5" aria-hidden="true" />
          <span>Ver oferta bônus</span>
          <ChevronDown className={`size-5 transition-transform ${aberta ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {children}
      </div>

      {aberta && (
        <div ref={detalhes} id="oferta-detalhes" className="mt-4 scroll-mt-4">
        <div className="ty-pop space-y-4 text-left">
          <div className="rounded-3xl border border-gold/30 bg-night-deep/90 p-4 sm:p-6">
            <h3 className="font-display text-xl font-extrabold text-snow">Veja as páginas</h3>
            <p className="mt-1 text-sm text-snow/75">Todas vêm com o nome{nome ? ` de ${nome}` : ""}.</p>
            <Esteira kit={kit} />
          </div>

          <div className="rounded-3xl border border-gold/30 bg-night-deep/90 p-4 sm:p-6">
            <h3 className="font-display text-xl font-extrabold text-snow">Como fica a noite de Natal</h3>
            <ol className="mt-3 space-y-3">
              {PASSOS.map(([quando, oque], i) => (
                <li key={quando} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm text-snow/85">
                    <b className="block text-gold">{quando}</b>
                    {oque}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-3xl border border-gold/30 bg-night-deep/90 p-4 sm:p-6">
            <h3 className="font-display text-xl font-extrabold text-snow">O que vem no kit</h3>
            <ul className="mt-3 space-y-2.5">
              {ITENS.map(({ icone: Icone, texto }) => (
                <li key={texto} className="flex items-start gap-3 text-sm text-snow/85">
                  <Icone className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
                  {texto}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border-2 border-gold/70 bg-gradient-to-b from-[#123d2c] to-night-deep p-4 sm:p-6">
            <h3 className="text-center font-display text-xl font-extrabold text-snow">{titulo}</h3>
            <Preco kit={kit} grande />
            {checkout ? (
              <a href={checkout} className="chamada-response chamada-primary relative mt-4 inline-flex w-full items-center justify-center gap-2 overflow-hidden text-lg">
                <Gift className="size-5" aria-hidden="true" />
                <span>Quero o kit{nome ? ` de ${nome}` : ""}</span>
              </a>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAviso(true)}
                  className="chamada-response chamada-primary relative mt-4 inline-flex w-full items-center justify-center gap-2 overflow-hidden text-lg"
                >
                  <Gift className="size-5" aria-hidden="true" />
                  <span>Quero o kit{nome ? ` de ${nome}` : ""}</span>
                </button>
                {aviso && (
                  <p className="mt-3 rounded-xl border-2 border-dashed border-gold/70 bg-gold/10 p-3 text-sm text-snow">
                    <b>Versão de teste.</b> Aqui o botão vai abrir o checkout do kit na Cakto, com utm_content={pedido || "(sem pedido)"}.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="rounded-3xl border border-gold/30 bg-night-deep/90 p-4 sm:p-6">
            <h3 className="font-display text-xl font-extrabold text-snow">Perguntas</h3>
            {[
              ["Recebo como?", "Em PDF, no WhatsApp e no e-mail, logo depois que o pagamento é aprovado."],
              ["Precisa imprimir tudo?", "Não. Uma das páginas traz brincadeiras para fazer sem imprimir nada."],
              ["Serve para mais de uma criança?", "Cada kit vem com o nome de uma criança. Para irmãos, cada um ganha o próprio kit, com o nome dele."],
            ].map(([p, r]) => (
              <details key={p} className="border-t border-snow/15 py-3 last:border-b">
                <summary className="cursor-pointer text-sm font-bold text-snow">{p}</summary>
                <p className="mt-2 text-sm text-snow/80">{r}</p>
              </details>
            ))}
          </div>
        </div>
        </div>
      )}
    </section>
  );
}

/** Botões secundários logo abaixo do "Ver oferta bônus". */
export function BotoesSecundarios({ zap, pedidoUrl }: { zap: string | null; pedidoUrl: string }) {
  return (
    <div className="mt-3 grid w-full grid-cols-2 gap-2">
      {zap && (
        <a
          href={zap}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-emerald-400/60 px-3 text-sm font-bold text-emerald-300"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          Falar no WhatsApp
        </a>
      )}
      <a
        href={pedidoUrl}
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-snow/40 px-3 text-sm font-bold text-snow ${zap ? "" : "col-span-2"}`}
      >
        <PackageSearch className="size-4" aria-hidden="true" />
        Acompanhar meu pedido
      </a>
    </div>
  );
}

/** Barra fixa no rodapé: o WhatsApp continua a um toque, com ou sem a oferta aberta. */
export function BarraWhatsapp({ zap, pedidoUrl }: { zap: string | null; pedidoUrl: string }) {
  if (!zap) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-snow/10 bg-night-deep/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto flex max-w-lg gap-2">
        <a
          href={zap}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-base font-extrabold text-white"
        >
          <MessageCircle className="size-5" aria-hidden="true" />
          WhatsApp
        </a>
        <a
          href={pedidoUrl}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-snow/30 px-3 text-sm font-bold text-snow"
        >
          <PackageSearch className="size-4" aria-hidden="true" />
          Meu pedido
        </a>
      </div>
    </div>
  );
}
