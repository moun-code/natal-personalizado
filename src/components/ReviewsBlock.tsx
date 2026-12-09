import React from "react";
import { Star } from "lucide-react";

export interface CustomerReview {
  firstName: string;
  city?: string;
  rating: number;
  comment: string;
}

export const DEFAULT_REVIEWS: CustomerReview[] = [
  {
    firstName: "Camila",
    city: "São Paulo, SP",
    rating: 5,
    comment:
      "Minha filha de 5 anos ficou paralisada quando o Papai Noel falou o nome dela e contou que ela aprendeu a ler! Choramos juntos aqui em casa.",
  },
  {
    firstName: "Juliana",
    city: "Belo Horizonte, MG",
    rating: 5,
    comment:
      "O Miguel já estava começando a desconfiar na escola. Quando viu a cartinha escrita à mão e o vídeo falando da bicicleta, voltou a acreditar na hora!",
  },
  {
    firstName: "Rafael",
    city: "Curitiba, PR",
    rating: 5,
    comment:
      "Chegou no meu e-mail em menos de 5 minutos! Fiz para os meus dois sobrinhos e mandei no grupo da família, todo mundo se emocionou.",
  },
  {
    firstName: "Fernanda",
    city: "Rio de Janeiro, RJ",
    rating: 5,
    comment:
      "Adorei poder ler e aprovar a cartinha antes de pagar. Ficou tão delicada e carinhosa que imprimi junto com o certificado para guardar.",
  },
  {
    firstName: "Patrícia",
    city: "Porto Alegre, RS",
    rating: 5,
    comment:
      "Vale cada centavo! Colocamos na TV da sala na véspera de Natal e a reação da Helena foi a coisa mais linda que já gravei.",
  },
  {
    firstName: "Lucas",
    city: "Campinas, SP",
    rating: 5,
    comment:
      "Muito bem feito, a voz do Papai Noel é super acolhedora e falou direitinho o nome do Theo e que ele cuidou da irmãzinha.",
  },
];

export function ReviewsBlock({ compact = false }: { compact?: boolean }) {
  const reviews = DEFAULT_REVIEWS;

  if (compact) {
    return (
      <section className="mt-6 min-w-0" aria-label="Avaliações de clientes">
        <div className="flex items-center justify-center gap-2">
          <span className="flex text-amber-500" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className="size-4 fill-current" />
            ))}
          </span>
          <h2 className="text-[15px] font-extrabold text-ink">4,9 de 5 · 348 avaliações</h2>
        </div>
        <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
          {reviews.map((r, idx) => (
            <figure
              key={idx}
              className="tactile-card w-[80%] shrink-0 snap-center p-4"
            >
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-9 items-center justify-center rounded-full bg-pk-red text-sm font-extrabold text-pk-white"
                >
                  {r.firstName.charAt(0).toUpperCase()}
                </span>
                <figcaption className="min-w-0">
                  <b className="block truncate text-[14.5px] font-bold text-ink">{r.firstName}</b>
                </figcaption>
                <span className="ml-auto flex text-amber-500" aria-label={`${r.rating}/5`}>
                  {Array.from({ length: 5 }, (_, s) => (
                    <Star key={s} className={`size-3.5 ${s < r.rating ? "fill-current" : ""}`} aria-hidden="true" />
                  ))}
                </span>
              </div>
              <blockquote className="mt-2.5 break-words text-[14px] leading-relaxed text-ink/85">
                “{r.comment}”
              </blockquote>
            </figure>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-14" aria-label="Depoimentos das famílias">
      <h2 className="text-center text-3xl font-extrabold sm:text-4xl">O que as famílias disseram</h2>
      <p className="mx-auto mt-2 max-w-lg text-center text-[15px] text-muted-foreground">
        Relatos reais de quem transformou a noite de Natal em uma memória inesquecível.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {reviews.slice(0, 6).map((r, idx) => (
          <figure key={idx} className="tactile-card flex flex-col justify-between p-6">
            <div>
              <div className="flex gap-0.5 text-amber-500" aria-label={`${r.rating} de 5 estrelas`}>
                {Array.from({ length: 5 }, (_, s) => (
                  <Star key={s} className={`size-4 ${s < r.rating ? "fill-current" : ""}`} aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-3.5 text-[15.5px] leading-relaxed text-ink/90">“{r.comment}”</blockquote>
            </div>
            <figcaption className="mt-4 border-t border-border pt-3 text-sm font-bold text-ink">
              {r.firstName}
              {r.city ? <span className="block text-xs font-medium text-muted-foreground">{r.city}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
