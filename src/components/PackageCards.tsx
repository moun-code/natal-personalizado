import React from "react";
import { Check, LoaderCircle } from "lucide-react";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { PackageType } from "@/lib/orderStore";

export const PACKAGES_ORDER: PackageType[] = ["video", "magico", "completo"];

export const PACKAGE_TITLES: Record<PackageType, string> = {
  video: "Vídeo",
  magico: "Natal Mágico",
  completo: "Natal Completo",
};

export const PACKAGE_SUBTITLES: Record<PackageType, string> = {
  video: "A magia de ouvir o próprio nome",
  magico: "Por apenas R$ 12 a mais que o vídeo",
  completo: "Do vídeo até a ligação na noite de Natal",
};

export const PACKAGE_BULLETS: Record<PackageType, string[]> = {
  video: ["Vídeo personalizado com o nome e a conquista do ano"],
  magico: [
    "Vídeo personalizado com o nome",
    "Áudio do Papai Noel para mandar no WhatsApp da família",
    "Certificado Oficial do Polo Norte com o nome (para imprimir)",
  ],
  completo: [
    "Vídeo personalizado com o nome",
    "Áudio para o WhatsApp",
    "Certificado Oficial do Polo Norte",
    "Kit Natal Mágico para imprimir (desenhos, labirinto, lista e passaporte)",
    "📞 Ligação de vídeo do Papai Noel na noite de 24 — você escolhe o horário",
  ],
};

const PACKAGE_IMAGES: Record<PackageType, string[]> = {
  video: ["/images/checkout/extra-crianca.png"],
  magico: [
    "/images/checkout/extra-crianca.png",
    "/images/checkout/extra-audio.png",
    "/images/checkout/extra-certificado.png",
  ],
  completo: [
    "/images/checkout/extra-crianca.png",
    "/images/checkout/extra-audio.png",
    "/images/checkout/extra-certificado.png",
    "/images/checkout/extra-kit.png",
    "/images/checkout/extra-ligacao.png",
  ],
};

export function saveSelectedPackage(pkg: PackageType) {
  try {
    localStorage.setItem("mpn:br-package", pkg);
  } catch {}
}

export function StorefrontPackageCards({
  onChoose,
  busy,
  id,
  selected,
  disabled,
  heading = true,
}: {
  onChoose: (pkg: PackageType) => void;
  busy?: PackageType | null;
  id?: string;
  selected?: PackageType;
  disabled?: boolean;
  heading?: boolean;
}) {
  const cfg = getSiteConfig();
  const isRadio = selected !== undefined;

  return (
    <section id={id} className="text-left">
      {heading ? (
        <header className="mb-4 text-center">
          <h2 className="font-display text-2xl">🎁 Escolha a experiência do seu filho</h2>
          <p className="mt-1 text-sm opacity-75">Você pode trocar a qualquer momento antes de pagar.</p>
        </header>
      ) : null}
      <div
        role={isRadio ? "radiogroup" : undefined}
        aria-label="Pacotes"
        className="grid gap-3 md:grid-cols-3 md:items-center"
      >
        {PACKAGES_ORDER.map((pkg) => {
          const isRec = pkg === "magico";
          const isSel = isRadio && selected === pkg;
          const price = cfg.prices[pkg];
          const separate =
            pkg === "magico"
              ? cfg.prices.separateMagico
              : pkg === "completo"
                ? cfg.prices.separateCompleto
                : null;
          const imgs = PACKAGE_IMAGES[pkg];
          const cardCls = `relative block w-full rounded-2xl p-4 text-left text-ink transition-shadow ${
            isSel
              ? "border-2 border-pack-gold bg-pack-warm shadow-lg motion-safe:animate-[pack-pop_150ms_ease-out]"
              : isRec
                ? "border-2 border-pack-gold bg-pack-cream shadow-md"
                : "border border-pack-line bg-pack-cream shadow-sm"
          } ${isRec ? "pack-glitter md:scale-[1.02] md:py-7 scale-[1.02] mt-3" : ""}`;

          const content = (
            <>
              {isRec ? (
                <span className="absolute -top-3 left-4 rounded-full bg-pack-red px-3 py-1 text-xs font-bold tracking-wide text-pack-cream">
                  ⭐ RECOMENDADO
                </span>
              ) : null}
              {isSel ? (
                <span className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-pack-gold text-pack-cream">
                  <Check className="size-5" strokeWidth={3} />
                </span>
              ) : null}
              <div className="flex -space-x-2">
                {imgs.map((src, i) => (
                  <img
                    key={src + i}
                    src={src}
                    alt=""
                    aria-hidden="true"
                    width={44}
                    height={44}
                    loading="lazy"
                    className="size-11 rounded-xl border-2 border-pack-cream object-cover shadow-sm"
                  />
                ))}
              </div>
              <h3 className="mt-3 font-display text-xl leading-tight">{PACKAGE_TITLES[pkg]}</h3>
              <p className="mt-0.5 text-sm text-ink/70">{PACKAGE_SUBTITLES[pkg]}</p>
              <ul className="mt-3 space-y-1.5 text-[15px] leading-snug">
                {PACKAGE_BULLETS[pkg].map((b) => (
                  <li key={b} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-pack-gold" strokeWidth={3} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  {separate ? (
                    <p className="text-sm text-ink/50 line-through">separado {formatCurrencyBRL(separate)}</p>
                  ) : null}
                  {separate ? (
                    <span className="mt-1 inline-block rounded-full bg-pack-save px-2 py-0.5 text-xs font-bold text-pack-cream">
                      Economize {formatCurrencyBRL(Math.round((separate - price) * 100) / 100)}
                    </span>
                  ) : null}
                </div>
                <p className="min-h-9 text-[28px] leading-none font-bold">{formatCurrencyBRL(price)}</p>
              </div>
            </>
          );

          if (isRadio) {
            return (
              <button
                key={pkg}
                type="button"
                role="radio"
                aria-checked={isSel}
                disabled={disabled}
                onClick={() => !isSel && onChoose(pkg)}
                className={cardCls}
              >
                {content}
              </button>
            );
          }

          return (
            <article key={pkg} className={`${cardCls} cursor-pointer`} onClick={() => !busy && onChoose(pkg)}>
              {content}
              <button
                type="button"
                disabled={!!busy}
                onClick={(e) => {
                  e.stopPropagation();
                  onChoose(pkg);
                }}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-4 py-3 text-base font-bold text-pack-cream shadow-sm"
              >
                {busy === pkg ? <LoaderCircle className="mr-2 size-5 motion-safe:animate-spin" /> : null}
                Quero o {PACKAGE_TITLES[pkg]} 🎅
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function CheckoutPackageCards({
  selected,
  onChoose,
  disabled,
  title = true,
}: {
  selected: PackageType;
  onChoose: (pkg: PackageType) => void;
  disabled?: boolean;
  title?: boolean;
}) {
  const cfg = getSiteConfig();
  return (
    <section className="rounded-2xl bg-pk-white text-left text-pk-ink">
      {title ? (
        <>
          <h2 className="mb-1 text-xl font-extrabold">🎁 Escolha a experiência</h2>
          <p className="mb-4 text-sm text-pk-muted">Você pode trocar antes de pagar.</p>
        </>
      ) : null}
      <div role="radiogroup" aria-label="Pacotes">
        {PACKAGES_ORDER.map((pkg) => {
          const isSel = selected === pkg;
          const isRec = pkg === "magico";
          const price = cfg.prices[pkg];
          const separate =
            pkg === "magico"
              ? cfg.prices.separateMagico
              : pkg === "completo"
                ? cfg.prices.separateCompleto
                : null;
          const imgs = PACKAGE_IMAGES[pkg];

          return (
            <div
              key={pkg}
              className={`relative mb-3.5 overflow-hidden rounded-[20px] border-[1.5px] bg-white transition-[transform,box-shadow,border-color] duration-150 ${
                isRec
                  ? "border-2 border-pk-red bg-pk-soft shadow-[0_4px_0_#bd1529,0_10px_24px_rgba(217,30,52,.14)]"
                  : isSel
                    ? "border-2 border-pk-red shadow-[0_3.5px_0_#bd1529]"
                    : "border-[#e5dfd5] shadow-[0_3.5px_0_#dfd8cc]"
              }`}
            >
              {isRec ? (
                <div className="bg-pk-red py-2 text-center text-[13px] font-extrabold tracking-[.6px] text-pk-white">
                  ⭐ RECOMENDADO
                </div>
              ) : null}
              <button
                type="button"
                role="radio"
                aria-checked={isSel}
                disabled={disabled}
                onClick={() => onChoose(pkg)}
                className="flex w-full items-center gap-3 p-3.5 text-left"
              >
                <span
                  aria-hidden="true"
                  className={`grid size-[22px] shrink-0 place-items-center rounded-full border-2 ${
                    isSel ? "border-pk-red bg-pk-red" : "border-[#C9C9C9]"
                  }`}
                >
                  {isSel ? <span className="size-2 rounded-full bg-pk-white" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block whitespace-nowrap font-extrabold ${isRec ? "text-[19px] text-pk-red" : "text-[17px]"}`}>
                    {PACKAGE_TITLES[pkg]}
                  </span>
                  <span className="mt-0.5 block text-[13.5px] text-pk-muted">{PACKAGE_SUBTITLES[pkg]}</span>
                </span>
                <span className="shrink-0 text-right">
                  {separate ? (
                    <span className="block text-[12.5px] text-[#9A9A9A] line-through">{formatCurrencyBRL(separate)}</span>
                  ) : null}
                  <b className={`block whitespace-nowrap font-extrabold tabular-nums ${isRec ? "text-2xl text-pk-red" : "text-xl"}`}>
                    {formatCurrencyBRL(price)}
                  </b>
                  {separate ? (
                    <span className="mt-1.5 inline-block whitespace-nowrap rounded-full bg-pk-soft px-2.5 py-0.5 text-xs font-bold text-pk-red">
                      economize {formatCurrencyBRL(Math.round((separate - price) * 100) / 100)}
                    </span>
                  ) : null}
                </span>
              </button>
              <div className="mx-3.5 border-t border-dashed border-[#F2C9CF] pt-3 pb-3.5">
                {imgs.length > 1 ? (
                  <div className="mb-2.5 flex gap-2">
                    {imgs.map((src, i) => (
                      <img
                        key={src + i}
                        src={src}
                        alt=""
                        aria-hidden="true"
                        width={46}
                        height={46}
                        loading="lazy"
                        className="size-[46px] rounded-xl border-2 border-pk-white object-cover shadow-[0_1px_4px_rgba(0,0,0,.15)]"
                      />
                    ))}
                  </div>
                ) : null}
                <ul>
                  {PACKAGE_BULLETS[pkg].map((b) => (
                    <li key={b} className="flex gap-2.5 py-1 text-[14.5px] leading-[1.35]">
                      <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-pk-red">
                        <Check className="size-3 text-pk-white" strokeWidth={3.5} />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
