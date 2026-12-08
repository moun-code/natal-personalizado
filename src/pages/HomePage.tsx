import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Check,
  Gift,
  Heart,
  Mail,
  PenLine,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { Snowfall } from "@/components/Snowfall";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { ChristmasCountdown } from "@/components/ChristmasCountdown";
import { ReviewsBlock } from "@/components/ReviewsBlock";
import {
  CREATE_FREE_LETTER_CTA,
  FREE_LETTER_BADGE,
  TrustFaq,
} from "@/components/TrustFaq";
import { SiteFooter } from "@/components/SiteHeader";

const EXTRA_FAQ: Array<[string, string]> = [
  [
    "Posso editar a carta antes de pagar?",
    "Sim. Você lê a carta, pode editar o texto, pedir até três novas versões antes de aprovar e pagar.",
  ],
  [
    "Funciona no celular e na TV?",
    "Sim. O vídeo é deitado, no formato 16:9. Você pode assistir no celular, computador ou numa TV compatível com reprodução do arquivo baixado.",
  ],
];

function CreateLetterCta({ className = "" }: { className?: string }) {
  return (
    <Button
      asChild
      variant="festive"
      className={`h-auto min-h-14 whitespace-normal px-6 py-4 text-base font-bold ${className}`}
    >
      <Link to="/pedido">
        {CREATE_FREE_LETTER_CTA}
        <ArrowRight className="size-5" />
      </Link>
    </Button>
  );
}

export function HomePage() {
  const cfg = getSiteConfig();
  const [showStickyMobile, setShowStickyMobile] = useState(false);

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get("cupom");
    if (e && /^[A-Z0-9]{4,32}$/i.test(e)) {
      try {
        localStorage.setItem("mpn:coupon", e.toUpperCase());
      } catch {}
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setShowStickyMobile(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scenes = [
    {
      key: "opening",
      title: "O nome que ele conhece",
      text: "O Papai Noel chama sua criança pelo nome.",
      img: "/assets/santa-bust-fOjNma-6.webp",
      Icon: Volume2,
    },
    {
      key: "letter",
      title: "Uma carta só dela",
      text: "A cartinha aparece escrita à mão, com carinho.",
      img: "/assets/workshop-mobile-Cokyc8um.webp",
      Icon: PenLine,
    },
    {
      key: "gift",
      title: "“Para {nome}”",
      text: "O presente pedido ganha um toque de magia.",
      img: "/assets/fireplace-tree-CcbP-HNX.webp",
      Icon: Gift,
    },
    {
      key: "ending",
      title: "Até o próximo Natal",
      text: "Uma despedida especial, direto do trenó.",
      img: "/assets/fireplace-tree-CcbP-HNX.webp",
      Icon: Heart,
    },
  ];

  return (
    <div className="storefront min-h-screen bg-cream text-ink">
      <header className="store-header sticky top-0 z-40 border-b border-gold/25 bg-pine-deep text-snow">
        <div aria-hidden="true" className="christmas-lights" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden="true">
              🎅
            </span>
            <span className="font-display text-base font-semibold sm:text-xl">{cfg.brandName}</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm lg:flex">
            <a href="#como-funciona">Como funciona</a>
            <a href="#perguntas">Dúvidas</a>
            <Link to="/chamada" className="text-gold hover:underline">
              Chamada ao vivo
            </Link>
            <CreateLetterCta className="min-h-10 py-2" />
          </nav>
          <span className="text-xs text-gold lg:hidden">Feito só para ele</span>
        </div>
      </header>

      <main>
        <section className="store-hero relative overflow-hidden bg-pine-deep text-snow">
          <picture>
            <source
              type="image/avif"
              srcSet="/assets/hero-480-CQSCldgo.avif 480w, /assets/hero-768-BBHR5xvZ.avif 768w, /assets/hero-1280-DmyCLa0a.avif 1280w"
              sizes="100vw"
            />
            <img
              src="/assets/hero-768-BGWL2NZX.webp"
              srcSet="/assets/hero-480-LJckbWWf.webp 480w, /assets/hero-768-BGWL2NZX.webp 768w, /assets/hero-1280-BW-MOyA1.webp 1280w"
              sizes="100vw"
              alt=""
              aria-hidden="true"
              width={1280}
              height={960}
              loading="eager"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </picture>
          <div aria-hidden="true" className="absolute inset-0 bg-pine-deep/85" />
          <Snowfall density={0.35} />

          <div className="relative mx-auto max-w-4xl px-4 pt-7 pb-9 text-center sm:px-6 sm:pt-10">
            <p className="mb-3 flex items-center justify-center gap-2 text-xs font-semibold text-gold">
              <Sparkles className="size-4" />
              UMA LEMBRANÇA QUE VIRA MAGIA
            </p>
            <h1 className="mx-auto max-w-3xl font-display text-[29px] leading-[1.16] font-semibold sm:text-5xl">
              O Papai Noel grava um vídeo chamando seu filho pelo nome 🎅
            </h1>
            <Link
              to="/pedido"
              className="mx-auto mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-gold/60 bg-pine-deep/70 px-4 py-2 text-sm font-semibold text-gold transition-colors hover:bg-pine-panel sm:text-base"
            >
              {FREE_LETTER_BADGE}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-snow/85 sm:text-lg">
              Ele lê uma cartinha feita só para a sua criança, fala do presente e do que ela fez de especial. Pronto em
              minutos, direto no seu e-mail.
            </p>

            <h2 className="mt-6 font-display text-xl font-semibold sm:text-2xl">Mensagem do Papai Noel</h2>
            <div className="mx-auto mt-3 max-w-[720px] rounded-lg border border-gold/65 bg-player-black p-1.5 shadow-frame">
              <SampleVideoPlayer country="BR" facade />
            </div>
            <p className="mt-3 text-sm text-snow">Um exemplo do que você vai receber</p>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-snow/75">
              Exemplo com nome fictício. O seu vídeo é feito com o nome do seu filho.
            </p>

            <CreateLetterCta className="mt-5 w-full max-w-[540px]" />
            <p className="mt-2 text-sm font-semibold text-gold">{FREE_LETTER_BADGE}</p>
            <p className="mt-3 text-xs text-snow/85 sm:text-sm">
              {formatCurrencyBRL(cfg.prices.video)} • feito manualmente e 100% personalizado • entrega no mesmo dia no WhatsApp
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-snow/75">
              <span className="flex items-center gap-1.5">
                <Check className="size-4 text-gold" />
                Revise antes de pagar
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-gold" />
                Pedido privado
              </span>
              <span className="flex items-center gap-1.5">
                <Mail className="size-4 text-gold" />
                Entrega no seu e-mail
              </span>
            </div>
          </div>
        </section>

        <div className="border-b border-gold/30 bg-parchment px-4 py-3 text-center text-sm text-ink">
          <ChristmasCountdown />
        </div>

        <section id="como-funciona" className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
          <div className="text-center">
            <p className="font-script text-3xl text-holly">Um pouquinho de você. Um mundo de magia.</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Como funciona</h2>
          </div>
          <ol className="mt-9 grid gap-8 md:grid-cols-3">
            {[
              {
                Icon: PenLine,
                title: "Conte sobre a criança",
                text: "Nome, idade, presente pedido e algo especial que ela fez neste ano.",
              },
              {
                Icon: PenLine,
                title: "Leia e aprove a carta",
                text: "A IA do Polo Norte escreve a carta. Leia e aprove a carta antes de pagar.",
              },
              {
                Icon: Mail,
                title: "Receba no mesmo dia no WhatsApp",
                text: "Após o pagamento, seu vídeo é feito manualmente e 100% personalizado para o seu caso, sendo entregue no mesmo dia direto no seu WhatsApp.",
              },
            ].map((item, idx) => (
              <li key={item.title} className="text-center">
                <div className="relative mx-auto grid size-16 place-items-center rounded-full bg-pine/10 text-pine">
                  <item.Icon className="size-7 motion-safe:animate-[flicker_3s_ease-in-out_infinite_alternate]" />
                  <span className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-holly text-xs font-bold text-snow">
                    {idx + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-semibold">{item.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink/70">{item.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-pine-deep px-5 py-12 text-snow sm:py-16">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-script text-3xl text-gold">Cada detalhe conta uma história</p>
                <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">O que tem no vídeo</h2>
              </div>
              <span className="text-sm text-snow/70">Uma mensagem inteira só para sua criança</span>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {scenes.map((sc) => (
                <article key={sc.key} className="overflow-hidden rounded-lg border border-snow/15 bg-pine-panel">
                  <img
                    src={sc.img}
                    alt={sc.title}
                    width={640}
                    height={360}
                    loading="lazy"
                    decoding="async"
                    className="aspect-video w-full object-cover"
                  />
                  <div className="p-5">
                    <sc.Icon className="size-5 text-gold" />
                    <h3 className="mt-3 text-xl font-semibold">{sc.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-snow/70">{sc.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
          <div className="text-center">
            <p className="font-script text-3xl text-holly">A magia fica ainda maior em família</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Mais lembranças para guardar</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="flex items-start gap-4 rounded-lg border border-gold/60 bg-parchment p-6">
              <Award className="size-10 shrink-0 text-holly" />
              <div>
                <h3 className="text-xl font-semibold">Certificado Oficial do Polo Norte</h3>
                <p className="mt-2 text-sm leading-6 text-ink/70">
                  Um PDF personalizado com o nome da criança, assinado pelo Papai Noel. Para imprimir e guardar esse
                  Natal.
                </p>
                <p className="mt-3 font-bold text-holly">
                  {formatCurrencyBRL(cfg.prices.certificate)} por criança{" "}
                  <span className="font-normal text-ink/60">· opcional</span>
                </p>
              </div>
            </article>
            <article className="flex items-start gap-4 rounded-lg border border-pine/30 bg-pine/5 p-6">
              <Gift className="size-10 shrink-0 text-pine" />
              <div>
                <h3 className="text-xl font-semibold">Vídeo para irmãos e primos com desconto</h3>
                <p className="mt-2 text-sm leading-6 text-ink/70">
                  Até cinco crianças no mesmo pedido. Cada uma recebe sua própria carta e seu próprio vídeo.
                </p>
                <p className="mt-3 font-bold text-pine">
                  {formatCurrencyBRL(cfg.prices.extraChild)} por criança extra
                </p>
              </div>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-12">
          <div className="flex gap-4 border-y border-gold/40 py-7">
            <ShieldCheck className="size-10 shrink-0 text-pine" />
            <div>
              <h2 className="text-2xl font-semibold">Magia de verdade. Compromisso também.</h2>
              <p className="mt-3 text-sm leading-7 text-ink/75">
                Você lê e aprova a carta antes de pagar. Se houver um problema com a entrega, entre em contato: vamos
                conferir seu pedido e ajudar a resolver.
              </p>
            </div>
          </div>
        </section>

        <ReviewsBlock />

        <section id="perguntas" className="mx-auto max-w-3xl px-5 pb-14">
          <h2 className="text-center text-3xl font-semibold">Ainda tem alguma dúvida?</h2>
          <TrustFaq className="mt-7" extra={EXTRA_FAQ} />
        </section>

        <section className="bg-holly px-5 py-12 text-center text-snow">
          <p className="font-script text-4xl text-gold">O melhor presente é ser lembrado</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold">
            Neste Natal, o Papai Noel sabe o nome dele.
          </h2>
          <CreateLetterCta className="mt-6 w-full max-w-md" />
          <p className="mt-4 text-sm text-snow/80">{FREE_LETTER_BADGE}</p>
        </section>
      </main>

      <SiteFooter />

      {showStickyMobile ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/50 bg-cream/95 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] shadow-frame backdrop-blur-sm lg:hidden">
          <CreateLetterCta className="min-h-12 w-full py-3" />
        </div>
      ) : null}
    </div>
  );
}
