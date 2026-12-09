import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { playQuizSound } from "@/lib/soundEffects";
import {
  addExtraChildToOrder,
  createPixChargeForOrder,
  formatPhoneMask,
  getOrder,
  getOrderOrDefault,
  OrderRecord,
  SESSION_SUMMARY_KEY,
  updateOrder,
} from "@/lib/orderStore";

const COUNTDOWN_DAYS = [
  { day: 20, emoji: "🎁", theme: "Os duendes estão terminando o presente" },
  { day: 21, emoji: "🦌", theme: "O Rodolfo e as renas estão treinando para a grande noite" },
  { day: 22, emoji: "📋", theme: "O Papai Noel conferiu a lista: NOME está nela!" },
  { day: 23, emoji: "🛷", theme: "O trenó está pronto, falta só um dia" },
  { day: 24, emoji: "🌙", theme: "Hoje é a noite! Hora de dormir cedo para eu passar aí" },
];

const CALL_TIMES = [
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
  "22:30",
  "23:00",
  "23:30",
  "00:00",
];

export function ObrigadoPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const cfg = getSiteConfig();

  const [order, setOrder] = useState<OrderRecord | null>(() => getOrderOrDefault(orderId, true));
  const [videoProgress, setVideoProgress] = useState(25);
  const [videoReady, setVideoReady] = useState(false);

  // WhatsApp opt-in state
  const [waChecked, setWaChecked] = useState(false);
  const [waPhone, setWaPhone] = useState(order?.phone || "");
  const [waSaved, setWaSaved] = useState(!!order?.whatsappOptIn && !!order?.phone);

  // Upsell Pix state
  const [upsellPix, setUpsellPix] = useState<{
    payload: string;
    imageBase64: string;
    amount: number;
    expiresAt: string;
    kind: "countdown" | "call";
  } | null>(null);
  const [copiedUpsellPix, setCopiedUpsellPix] = useState(false);
  const [upsellConfirmedMsg, setUpsellConfirmedMsg] = useState("");
  const [callDay, setCallDay] = useState<"24" | "25">("24");
  const [callTime, setCallTime] = useState("23:30");

  // Extra child state
  const [showExtraChild] = useState(() => {
    try {
      return sessionStorage.getItem(`br-extra-child:${orderId}`) === "1";
    } catch {
      return false;
    }
  });
  const [extraName, setExtraName] = useState("");
  const [extraBehavior, setExtraBehavior] = useState("");

  useEffect(() => {
    playQuizSound("festa");
    const t1 = setInterval(() => {
      setVideoProgress((prev) => {
        if (prev >= 100) {
          setVideoReady(true);
          clearInterval(t1);
          return 100;
        }
        return prev + 25;
      });
    }, 2200);
    return () => clearInterval(t1);
  }, []);

  if (!order) {
    return (
      <main className="min-h-dvh bg-cream px-4 py-12 text-center text-ink">
        <div className="tactile-card mx-auto max-w-md p-7">
          <h1 className="font-display text-2xl font-extrabold">Acompanhe seu pedido pelo e-mail</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            O link privado será enviado após a confirmação do pagamento.
          </p>
          <Button variant="link" className="mt-4" asChild>
            <Link to="/">Voltar ao site</Link>
          </Button>
        </div>
      </main>
    );
  }

  const childName = order.children[0]?.childName || "sua criança";
  const currentOffer = order.upsellStage;

  const handleOpenUpsellPix = async (kind: "countdown" | "call") => {
    const price = kind === "countdown" ? cfg.prices.upsellCountdown : cfg.prices.upsellCall;
    const charge = await createPixChargeForOrder(order.orderId, price);
    setUpsellPix({ ...charge, kind });
  };

  const handleConfirmUpsell = () => {
    if (!upsellPix) return;
    const kind = upsellPix.kind;
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      upsellCountdownPaid: kind === "countdown" ? true : prev.upsellCountdownPaid,
      upsellCallPaid: kind === "call" ? true : prev.upsellCallPaid,
      bumps: kind === "call" ? { ...prev.bumps, christmas_call: true } : prev.bumps,
      callSchedule: kind === "call" ? { ...prev.callSchedule, day: callDay, time: callTime } : prev.callSchedule,
      upsellStage: "done",
    }));
    if (updated) setOrder(updated);
    setUpsellPix(null);
    setUpsellConfirmedMsg(
      kind === "countdown"
        ? "Contagem confirmada! De 20 a 24/12, um vídeo novo chega toda manhã no seu e-mail."
        : "Ligação confirmada! O horário escolhido foi reservado; você recebe o link por e-mail."
    );
  };

  const handleDeclineUpsell = () => {
    setUpsellPix(null);
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      upsellStage: prev.upsellStage === "countdown" ? "call" : "done",
    }));
    if (updated) setOrder(updated);
  };

  const handleSaveWa = () => {
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      phone: waPhone,
      whatsappOptIn: true,
    }));
    if (updated) setOrder(updated);
    setWaSaved(true);
  };

  return (
    <main className="min-h-dvh bg-cream px-4 pb-16 pt-6 text-ink">
      <div className="mx-auto w-full max-w-md space-y-4">
        {/* Top Red Status Box */}
        <section
          className="rounded-3xl bg-pk-red p-5.5 text-pk-white shadow-[0_4px_0_var(--brand-deep)]"
          role="status"
          aria-live="polite"
        >
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">✅ Pagamento aprovado!</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-pk-white/95">
            {videoReady ? (
              <>
                O vídeo de <strong>{childName}</strong> está pronto!
              </>
            ) : (
              <>
                O Papai Noel está gravando o vídeo de <strong>{childName}</strong>…
              </>
            )}
          </p>
          <div
            className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-pk-white/25"
            role="progressbar"
            aria-label="Progresso da gravação"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={videoProgress}
          >
            <div
              className="h-full rounded-full bg-pk-white transition-all duration-700"
              style={{ width: `${videoProgress}%` }}
            />
          </div>
          {videoReady ? null : (
            <p className="mt-2.5 flex items-center gap-2 text-sm text-pk-white/90">
              <LoaderCircle className="size-4 shrink-0 motion-safe:animate-spin" />
              Gravando na oficina… você também recebe o link por e-mail.
            </p>
          )}
        </section>

        {videoReady ? (
          <section className="tactile-card p-5">
            <p className="text-lg font-extrabold">🎉 O vídeo de {childName} está pronto!</p>
            <Link
              to={`/video/${order.orderId}?k=${order.accessToken}`}
              className="tactile-cta mt-3"
            >
              Assistir agora
            </Link>
          </section>
        ) : null}

        {showExtraChild ? (
          <section className="rounded-2xl border-2 border-pk-red bg-pk-white p-5 text-left text-pk-ink">
            <h2 className="font-display text-2xl text-pk-red">👧👦 Vídeo para outra criança</h2>
            <p className="mt-2 text-sm">
              O vídeo principal já está pago. Agora você pode completar os dados da outra criança e criar a carta por{" "}
              {formatCurrencyBRL(cfg.prices.extraChild)}.
            </p>
            <div className="mt-4 grid gap-3">
              <label className="text-sm font-semibold">
                Nome da criança
                <input
                  className="field mt-1 min-h-12"
                  placeholder="Digite aqui o nome da criança..."
                  value={extraName}
                  onChange={(e) => setExtraName(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="text-sm font-semibold">
                Algo especial que ela fez
                <textarea
                  className="field mt-1 min-h-24 py-3"
                  placeholder="Digite aqui algo especial que ela fez ou conquistou..."
                  value={extraBehavior}
                  onChange={(e) => setExtraBehavior(e.target.value)}
                  maxLength={500}
                />
              </label>
              <Button
                className="min-h-14 bg-pk-red text-pk-white hover:bg-pk-red-dark"
                onClick={async () => {
                  if (extraName.trim().length < 2 || extraBehavior.trim().length < 5) return;
                  await addExtraChildToOrder(order.orderId, {
                    childName: extraName,
                    behaviorNote: extraBehavior,
                  });
                  sessionStorage.removeItem(`br-extra-child:${order.orderId}`);
                  navigate(`/criando/${order.orderId}`);
                }}
              >
                Criar e revisar a nova carta
              </Button>
            </div>
          </section>
        ) : null}

        {/* WhatsApp Opt-in */}
        {!waSaved ? (
          <section className="tactile-card p-4.5">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-bold">
              <input
                type="checkbox"
                checked={waChecked}
                onChange={(e) => setWaChecked(e.target.checked)}
                className="size-5.5 shrink-0 accent-[var(--pk-red)]"
              />
              Quero receber o vídeo e avisos pelo WhatsApp
            </label>
            {waChecked ? (
              <div className="mt-2.5">
                <input
                  aria-label="WhatsApp com DDD"
                  inputMode="tel"
                  value={waPhone}
                  onChange={(e) => setWaPhone(formatPhoneMask(e.target.value, "+55"))}
                  placeholder="Digite aqui seu WhatsApp: (11) 91234-5678"
                  className="field min-h-12"
                />
                <button
                  type="button"
                  onClick={handleSaveWa}
                  className="tactile-cta mt-3"
                >
                  Confirmar WhatsApp
                </button>
              </div>
            ) : null}
          </section>
        ) : (
          <p role="status" className="tactile-card p-4 text-sm font-semibold">
            ✅ Pronto! Você também vai receber o vídeo e os avisos pelo WhatsApp.
          </p>
        )}

        {/* Upsell / Downsell Section */}
        {upsellConfirmedMsg ? (
          <section className="rounded-2xl border-2 border-pk-red bg-pk-white p-5 text-left text-pk-ink">
            <p className="text-lg font-semibold">✓ {upsellConfirmedMsg}</p>
            {order.bumps.christmas_call ? (
              <Link
                to={`/ligacao/${order.callSchedule.linkToken}?simulate=true`}
                className="mt-3 inline-block text-sm font-semibold text-pk-red underline"
              >
                Testar tela da Ligação do Papai Noel →
              </Link>
            ) : null}
          </section>
        ) : currentOffer !== "done" ? (
          <section
            className={`relative w-full rounded-3xl border-2 p-5 text-left text-pk-ink ${
              currentOffer === "countdown"
                ? "mt-10 border-pk-gold bg-pk-cream pt-8 shadow-xl"
                : "border-pk-red bg-pk-white"
            }`}
          >
            {currentOffer === "countdown" ? (
              <>
                <img
                  src="/assets/christmas-bow-BR0uju6M.png"
                  alt=""
                  width={1152}
                  height={576}
                  loading="lazy"
                  className="pointer-events-none absolute -top-10 left-1/2 w-64 -translate-x-1/2"
                />
                <p className="mx-auto mt-4 w-fit rounded-full border-2 border-pk-gold bg-pk-red px-4 py-1.5 text-center font-display text-xs font-semibold tracking-[0.12em] text-pk-white uppercase">
                  ✦ A magia não precisa acabar hoje ✦
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <img
                    src="/assets/santa-portrait-zSG__sMk.jpg"
                    alt="Papai Noel"
                    width={816}
                    height={816}
                    loading="lazy"
                    className="size-24 shrink-0 rounded-full border-4 border-pk-gold object-cover shadow-md"
                  />
                  <h2 className="font-display text-2xl leading-tight font-bold text-pk-red">
                    🎄 Contagem Regressiva do Papai Noel
                  </h2>
                </div>
                <p className="mt-3 text-center font-display text-lg leading-snug italic">
                  Que tal o Papai Noel falar com <span>{childName}</span> <b className="text-pk-red">TODOS OS DIAS</b>{" "}
                  até o Natal?
                </p>
                <p className="mt-3">
                  De 20 a 24 de dezembro, <span>{childName}</span> recebe 1 vídeo novo por dia — 5 vídeos chamando pelo
                  nome:
                </p>
                <ul className="mt-3 space-y-2 border-l-2 border-pk-gold pl-3">
                  {COUNTDOWN_DAYS.map((d) => (
                    <li key={d.day} className="flex items-center gap-2 rounded-xl bg-pk-warm px-2 py-1.5 text-sm">
                      <span className="text-xl" aria-hidden="true">
                        {d.emoji}
                      </span>
                      <span className="shrink-0 rounded-md bg-pk-red px-2 py-0.5 font-bold text-pk-white">
                        {d.day}/12
                      </span>
                      <span>{d.theme.replace("NOME", childName)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-center text-sm text-pk-muted italic">
                  ✉️ Chega toda manhã no seu e-mail (e WhatsApp, se autorizado).
                </p>
                <ul className="mt-3 space-y-1.5 rounded-xl bg-pk-soft p-3 text-sm">
                  {[
                    `Imagine a carinha de ${childName} acordando com um vídeo novo do Papai Noel`,
                    `Cada vídeo chama ${childName} pelo nome e fala da conquista deste ano`,
                    "Você não precisa fazer nada: chega pronto às 8h",
                  ].map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="font-bold text-pk-red">✓</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="mx-auto mt-4 w-fit rounded-full border-2 border-pk-gold bg-pk-warm px-4 py-2 text-center font-display text-lg font-bold text-pk-red">
                  5 vídeos por {formatCurrencyBRL(cfg.prices.upsellCountdown)} —{" "}
                  {formatCurrencyBRL(Math.floor((cfg.prices.upsellCountdown / 5) * 100) / 100)} por vídeo
                </p>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl text-pk-red">📞 Ligação do Papai Noel na noite de Natal</h2>
                <p className="mt-2">
                  Na noite de 24, o Papai Noel liga por vídeo para <span>{childName}</span> e fala pelo nome. Escolha o
                  horário abaixo. Por <b className="text-pk-red">{formatCurrencyBRL(cfg.prices.upsellCall)}</b>.
                </p>
                {!upsellPix ? (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <label className="text-sm">
                      Dia da ligação
                      <select
                        className="field mt-1 min-h-12"
                        value={callDay}
                        onChange={(e) => setCallDay(e.target.value === "25" ? "25" : "24")}
                      >
                        <option value="24">24/12</option>
                        <option value="25">25/12</option>
                      </select>
                    </label>
                    <label className="text-sm">
                      Horário (Brasília)
                      <select
                        className="field mt-1 min-h-12"
                        value={callTime}
                        onChange={(e) => setCallTime(e.target.value)}
                      >
                        {CALL_TIMES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : null}
              </>
            )}

            {upsellPix ? (
              <div className="mt-4 text-center">
                <p className="font-semibold">Pix de {formatCurrencyBRL(upsellPix.amount)} — escaneie ou copie</p>
                <img
                  src={`data:image/png;base64,${upsellPix.imageBase64}`}
                  alt="QR Code do Pix"
                  width={220}
                  height={220}
                  className="mx-auto mt-3 size-52 bg-pk-white p-2"
                />
                <input
                  aria-label="Código Pix copia e cola"
                  readOnly
                  value={upsellPix.payload}
                  className="field mt-3 text-xs"
                />
                <Button
                  className="mt-3 min-h-12 w-full bg-pk-red text-pk-white hover:bg-pk-red-dark"
                  onClick={() => {
                    navigator.clipboard.writeText(upsellPix.payload).catch(() => {});
                    setCopiedUpsellPix(true);
                    setTimeout(() => setCopiedUpsellPix(false), 2000);
                  }}
                >
                  {copiedUpsellPix ? "Copiado!" : "Copiar código Pix"}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleConfirmUpsell}
                  className="mt-2 min-h-11 w-full border-dashed border-pine text-xs font-semibold text-pine"
                >
                  ✅ Simular confirmação deste Pix (teste)
                </Button>
              </div>
            ) : (
              <div className="mt-4 grid gap-2">
                <Button
                  className="h-auto min-h-14 whitespace-normal rounded-full border-2 border-pk-gold bg-pk-red py-3 text-lg text-pk-white shadow-lg hover:bg-pk-red-dark"
                  onClick={() => void handleOpenUpsellPix(currentOffer)}
                >
                  {currentOffer === "countdown"
                    ? `Sim! Quero a contagem regressiva 🎅 — ${formatCurrencyBRL(cfg.prices.upsellCountdown)}`
                    : `Sim, quero a ligação 🎅 — ${formatCurrencyBRL(cfg.prices.upsellCall)}`}
                </Button>
                <Button
                  type="button"
                  variant="link"
                  className="min-h-12 text-sm text-pk-muted underline"
                  onClick={handleDeclineUpsell}
                >
                  Não, obrigado
                </Button>
              </div>
            )}
          </section>
        ) : null}

        <Link
          to={`/video/${order.orderId}?k=${order.accessToken}`}
          className="tactile-cta text-center"
        >
          <span>Acompanhar o vídeo de {childName} 🎅</span>
        </Link>
      </div>
    </main>
  );
}

export function ObrigadoIndexPage() {
  const navigate = useNavigate();
  const order = getOrder();

  useEffect(() => {
    if (order) {
      navigate(`/obrigado/${order.orderId}`, { replace: true });
    }
  }, [order?.orderId, navigate]);

  return (
    <main className="min-h-dvh bg-pk-white px-4 py-12 text-pk-ink">
      <div className="mx-auto max-w-md text-center">
        <h1 className="font-display text-2xl">Acompanhe seu pedido pelo e-mail</h1>
        <p className="mt-3">
          O link privado será enviado após a confirmação do pagamento. Você também pode voltar à aba onde criou a carta.
        </p>
        <Button variant="link" className="mt-4" asChild>
          <Link to="/">Voltar ao site</Link>
        </Button>
      </div>
    </main>
  );
}

export function ObrigadoProvisorioPage() {
  const [summary] = useState<Record<string, string> | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_SUMMARY_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const rows: Array<[string, string | undefined, boolean?]> = summary
    ? [
        ["Criança", `${summary.childName}, ${summary.childAge} anos`],
        ["Presente", summary.giftWish],
        ["Elogio", summary.behaviorNote],
        ["Tom · Idioma", `${summary.tone} · Português (Brasil)`],
        ["Responsável", summary.customerName],
        ["E-mail", summary.customerEmail],
        ["WhatsApp", summary.phone],
        ["País", summary.country],
        ["Status", summary.status === "awaiting_payment" ? "Aguardando pagamento" : "Rascunho", true],
        ["Código do pedido", summary.orderId],
      ]
    : [];

  return (
    <div className="min-h-screen bg-background font-body text-foreground">
      <SiteHeader />
      <section className="bg-pine text-cream">
        <div className="mx-auto max-w-2xl px-6 py-20">
          <span className="grid size-14 place-items-center rounded-full bg-cream/15 font-display text-2xl text-accent">
            ✓
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight">Pedido recebido!</h1>
          <p className="mt-4 text-cream/80">
            Sua mensagem foi aprovada e está aguardando pagamento. Nenhuma cobrança foi realizada; o pagamento ainda não
            está disponível.
          </p>
          {!summary ? (
            <p className="mt-8 rounded-2xl border border-cream/15 bg-cream/10 px-5 py-4 text-sm text-cream/80">
              Não encontramos um pedido recente nesta sessão. Faça um novo pedido para ver o resumo.
            </p>
          ) : (
            <dl className="mt-8 divide-y divide-cream/15 rounded-2xl border border-cream/15 bg-cream/10 text-sm">
              {rows.map(([label, val, highlight]) => (
                <div key={label} className="flex justify-between gap-6 px-5 py-3.5">
                  <dt className="text-cream/70">{label}</dt>
                  <dd className={`break-words text-right font-semibold ${highlight ? "text-accent" : ""}`}>{val}</dd>
                </div>
              ))}
            </dl>
          )}
          <Link
            to="/"
            className="mt-8 inline-block rounded-full bg-cream px-7 py-3.5 text-base font-semibold text-pine transition-colors hover:bg-accent"
          >
            Voltar ao início
          </Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
