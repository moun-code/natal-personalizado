import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Quote, Star } from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Mariana Castro",
    meta: "Mãe do Theo (5 anos) · Compra verificada",
    avatar: "/images/comentario-01.webp",
    rating: "5.0",
    text: "“Gente, eu não tenho estrutura pra isso 🥹❤️ Meu filho ficou simplesmente ENCANTADO quando viu o Papai Noel falando o nome dele e lendo a cartinha! Ele assistiu umas 5 vezes kkkkk 😂 E ainda ter a cartinha impressa pra guardar de recordação foi a coisa mais linda. Valeu cada centavo! 🎅✨”",
  },
  {
    name: "Lúcia Medeiros",
    meta: "Avó da Sofia (7 anos) · Compra verificada",
    avatar: "/images/comentario-02.webp",
    rating: "5.0",
    text: "“Minha neta fez pra minha netinha e eu acabei chorando junto 😭❤️ Ver o olhinho dela brilhando quando o Papai Noel começou a ler a cartinha foi emocionante demais. E a cartinha impressa parece que veio direto do Polo Norte! Uma lembrança que vamos guardar pra sempre. 🎄🥰”",
  },
  {
    name: "Rafael Dantas",
    meta: "Pai do Lucas (4 anos) · Compra verificada",
    avatar: "/images/comentario-03.jpg",
    rating: "5.0",
    text: "“Confesso que achei que meu filho ia assistir e pronto, mas me surpreendi demais com a reação dele. Quando o Papai Noel falou o nome dele e começou a ler a cartinha, ele ficou olhando sem piscar 😅❤️ Depois quis imprimir a carta e colocar perto da árvore. Foi uma experiência muito especial pra nossa família! 🎄”",
  },
  {
    name: "Juliana Mendes",
    meta: "Tia da Laura (6 anos) · Compra verificada",
    avatar: "/images/comentario-04.webp",
    rating: "4.9",
    text: "“Fui a tia que deu essa surpresa e já estou querendo repetir todo Natal kkkkk 🥹❤️ Meu sobrinho ficou todo bobo achando que o Papai Noel tinha mandado um vídeo só pra ele! A carta então... ele fez questão de mostrar pra todo mundo 😂 Muito mágico, sério! ✨🎅”",
  },
];

export function ChamadaTestimonials() {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const scrollToIdx = (idx: number) => {
    const clamped = Math.max(0, Math.min(TESTIMONIALS.length - 1, idx));
    setActiveIdx(clamped);
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
    }
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const firstCard = el.children[0] as HTMLElement | undefined;
    const step = (firstCard?.offsetWidth || 280) + 12;
    const idx = Math.round(el.scrollLeft / step);
    setActiveIdx(Math.max(0, Math.min(TESTIMONIALS.length - 1, idx)));
  };

  const progressPct = ((activeIdx + 1) / TESTIMONIALS.length) * 100;

  return (
    <section className="mt-12 sm:mt-14" aria-label="Depoimentos de famílias">
      {/* Compact rating pill */}
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-night-deep/90 px-4 py-1.5 text-xs font-bold text-snow shadow-xs">
          <span className="flex items-center gap-0.5 text-gold" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="size-3.5 fill-current" />
            ))}
          </span>
          <span>4.9 de 5 estrelas</span>
        </div>
        <p className="mt-2 text-xs text-snow/75 sm:text-sm">
          Mais de <strong className="text-snow">1.200 famílias</strong> encantadas neste Natal 🎄
        </p>
      </div>

      {/* Section header */}
      <div className="mt-5 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/35 bg-brand/25 text-gold"
        >
          <Quote className="size-4" />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold leading-tight text-snow sm:text-2xl">
            O que outras mães estão dizendo
          </h2>
          <p className="mt-0.5 text-xs text-snow/75">
            Relatos reais de quem surpreendeu as crianças com o Papai Noel.
          </p>
        </div>
      </div>

      {/* Controls + progress bar */}
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          aria-label="Depoimento anterior"
          onClick={() => scrollToIdx(activeIdx - 1)}
          disabled={activeIdx === 0}
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gold/40 bg-night-deep/85 text-snow transition hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-snow/15"
          role="progressbar"
          aria-label="Progresso dos depoimentos"
          aria-valuemin={1}
          aria-valuemax={TESTIMONIALS.length}
          aria-valuenow={activeIdx + 1}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-gold transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <button
          type="button"
          aria-label="Próximo depoimento"
          onClick={() => scrollToIdx(activeIdx + 1)}
          disabled={activeIdx === TESTIMONIALS.length - 1}
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gold/40 bg-night-deep/85 text-snow transition hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>

      <p className="mt-2 text-xs text-snow/75">Deslize para o lado para ver mais depoimentos →</p>

      {/* Horizontal compact cards */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="mt-3 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TESTIMONIALS.map((item) => (
          <article key={item.name} className="w-[85%] shrink-0 snap-start sm:w-[74%]">
            <div className="relative rounded-[20px] border-[1.5px] border-[#e5dfd5] bg-white p-4.5 text-ink shadow-[0_3.5px_0_#dfd8cc]">
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-0.5 text-amber-500" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="size-3.5 fill-current" />
                  ))}
                </span>
                <span className="text-xs font-extrabold text-ink">{item.rating}</span>
              </div>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-ink/90">{item.text}</p>
              {/* Speech bubble tail */}
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-6 size-3.5 rotate-45 border-r-[1.5px] border-b-[1.5px] border-[#e5dfd5] bg-white"
              />
            </div>

            <div className="mt-3.5 flex items-center gap-2.5 pl-2">
              <img
                src={item.avatar}
                alt={item.name}
                width={42}
                height={42}
                loading="lazy"
                className="size-10.5 shrink-0 rounded-full border-2 border-gold/60 object-cover"
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-bold text-snow">
                  <span className="truncate">{item.name}</span>
                  <span
                    title="Compra verificada"
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-emerald-300"
                  >
                    <Check className="size-2.5 stroke-[3]" />
                  </span>
                </p>
                <p className="truncate text-xs text-snow/80">{item.meta}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
