import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  Play,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { buildCaktoCheckoutUrl, syncOrderToCloud } from "@/lib/orderSync";
import { trackFunnelEvent, trackInitiateCheckout } from "@/lib/tracking";
import { ChristmasCountdown } from "@/components/ChristmasCountdown";
import { CheckoutPackageCards } from "@/components/PackageCards";
import { ReviewsBlock } from "@/components/ReviewsBlock";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { SiteFooter, SiteHeader, WhatsAppSupportButton } from "@/components/SiteHeader";
import { Snowfall } from "@/components/Snowfall";
import { TrustFaq } from "@/components/TrustFaq";
import {
  addExtraChildToOrder,
  BumpKey,
  computeOrderTotal,
  createPixChargeForOrder,
  formatCpfMask,
  formatPhoneMask,
  getOrder,
  getOrderOrDefault,
  isValidCpf,
  OrderRecord,
  PackageType,
  updateOrder,
} from "@/lib/orderStore";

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

const BUMP_ITEMS: Array<{
  key: BumpKey;
  label: string;
  img: string;
}> = [
  { key: "certificate", label: "Certificado do Polo Norte", img: "/images/checkout/extra-certificado.png" },
  { key: "christmas_call", label: "Ligação na noite de Natal", img: "/images/checkout/extra-ligacao.png" },
  { key: "audio", label: "Áudio para o WhatsApp", img: "/images/checkout/extra-audio.png" },
  { key: "extra_child", label: "Vídeo para outra criança", img: "/images/checkout/extra-crianca.png" },
  { key: "print_kit", label: "Kit de Natal para imprimir", img: "/images/checkout/extra-kit.png" },
];

function CardBadgesRow({ provider = "mp" }: { provider?: "mp" | "cakto" }) {
  return (
    <div className="mt-3 rounded-2xl border-[1.5px] border-[#e5dfd5] bg-white px-3.5 py-3 text-xs text-muted-foreground shadow-[0_2.5px_0_#dfd8cc]">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1 font-semibold text-ink/85">
          <LockKeyhole className="size-3.5 text-pine" />
          Compra 100% segura
        </span>
        <span className="flex items-center gap-1 font-semibold text-ink/85">
          <ShieldCheck className="size-3.5 text-pine" />
          Garantia de 7 dias
        </span>
        <span>
          Pagamento processado {provider === "cakto" ? "pela" : "pelo"}{" "}
          <b className="font-bold text-ink">{provider === "cakto" ? "Cakto" : "Mercado Pago"}</b>
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1" aria-label="Meios aceitos">
        {[
          { label: "Pix", color: "#32bcad", bg: "#fff", text: "pix" },
          { label: "Visa", color: "#1a1f71", bg: "#fff", text: "VISA" },
          { label: "Mastercard", color: "#eb001b", bg: "#fff", text: "MC" },
          { label: "Elo", color: "#000", bg: "#fff", text: "elo" },
          { label: "AMEX", color: "#fff", bg: "#2e77bb", text: "AMEX" },
          { label: "Hipercard", color: "#fff", bg: "#b3131b", text: "Hiper" },
        ].map((b) => (
          <span
            key={b.label}
            style={{ backgroundColor: b.bg, color: b.color }}
            className="inline-flex h-5 min-w-[34px] items-center justify-center rounded-[3px] border border-zinc-300 px-1 text-[9px] font-extrabold"
          >
            {b.text}
          </span>
        ))}
      </div>
    </div>
  );
}

function SleighTracker({ stage, paid }: { stage: number; paid: boolean }) {
  const pts: Array<[number, number]> = [
    [30, 150],
    [110, 90],
    [200, 120],
    [290, 60],
    [370, 100],
  ];
  const labels = ["Pedido recebido", "Na oficina", "Gravando voz", "Montando vídeo", "Entregue"];
  const [sx, sy] = pts[stage] ?? pts[0];

  return (
    <div className="mt-5">
      <svg viewBox="0 0 400 190" className="w-full" role="img" aria-label="Rastreador do trenó">
        <path
          d="M30 150 Q70 80 110 90 T200 120 T290 60 T370 100"
          fill="none"
          style={{ stroke: "var(--snow)" }}
          strokeOpacity=".35"
          strokeWidth="2"
          strokeDasharray="5 7"
        />
        {pts.map(([x, y], idx) => (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r={7}
            style={{ fill: paid && idx <= stage ? "var(--gold)" : "var(--night-glow)", stroke: "var(--gold)" }}
            strokeWidth="1.5"
          />
        ))}
        <text x="30" y="178" textAnchor="middle" fontSize="11" style={{ fill: "var(--snow)" }}>
          Polo Norte
        </text>
        <g transform="translate(370 100)">
          <path d="M-12 -2 L0 -14 L12 -2Z" style={{ fill: "var(--wax)" }} />
          <rect x="-10" y="-2" width="20" height="14" style={{ fill: "var(--parchment)" }} />
          <rect className="window-glow" x="-3" y="2" width="6" height="6" style={{ fill: "var(--gold)" }} />
        </g>
        <text x="370" y="132" textAnchor="middle" fontSize="11" style={{ fill: "var(--snow)" }}>
          Sua casa
        </text>
        <g style={{ transform: `translate(${sx}px, ${sy - 22}px)`, transition: "transform 1.5s ease-in-out" }}>
          <path d="M-16 6 Q-16 -6 -4 -6 H10 L14 6Z" style={{ fill: "var(--wax)" }} />
          <path
            d="M-20 10 H18 Q22 10 22 6"
            fill="none"
            style={{ stroke: "var(--gold)" }}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <ol className="mt-2 grid grid-cols-5 gap-1 text-[11px] leading-tight text-snow/80 sm:text-xs">
        {labels.map((lb, idx) => (
          <li key={lb} className={paid && idx <= stage ? "font-semibold text-gold" : ""}>
            {lb}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function PagamentoPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const cfg = getSiteConfig();

  const [order, setOrder] = useState<OrderRecord | null>(() => getOrderOrDefault(orderId));
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState(order?.customerEmail || "");
  const [phoneInput, setPhoneInput] = useState(order?.phone || "");
  const [cpfInput, setCpfInput] = useState("");
  const [showCpfField, setShowCpfField] = useState(false);
  const [cpfError, setCpfError] = useState<string | null>(null);

  const [extraOpen, setExtraOpen] = useState(false);
  const [extraName, setExtraName] = useState("");
  const [extraNote, setExtraNote] = useState("");

  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showSampleInline, setShowSampleInline] = useState(false);
  const [letterExpanded, setLetterExpanded] = useState(false);

  // Card form fields
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [installments, setInstallments] = useState("1");

  // Exit-intent offer modal ("Espera! Faz o vídeo por R$ 19,90")
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [exitShownOnce, setExitShownOnce] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("checkout-rw");
    return () => document.documentElement.classList.remove("checkout-rw");
  }, []);

  useEffect(() => {
    if (!order?.pixCharge) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [order?.pixCharge?.expiresAt]);

  const isExternalCakto =
    cfg.checkoutVariant === "B_cakto" && !!cfg.externalCheckoutUrl && (!order || order.status !== "paid");

  // External checkout redirect if B_cakto is configured
  useEffect(() => {
    if (!isExternalCakto) return;
    trackFunnelEvent("checkout", "pagamento");
    trackInitiateCheckout({
      order_id: order?.orderId,
      value: order ? computeOrderTotal(order) : cfg.prices.video,
      currency: "BRL",
    });
    if (order) {
      // Não trava o cliente esperando a planilha: espera no máximo 800 ms e segue para o Cakto.
      // O fetch usa keepalive, então a gravação continua em segundo plano depois da troca de página.
      const irParaCheckout = () => window.location.assign(buildCaktoCheckoutUrl(cfg.externalCheckoutUrl, order));
      void Promise.race([syncOrderToCloud(order).catch(() => undefined), new Promise((r) => setTimeout(r, 800))]).then(irParaCheckout);
    } else {
      window.location.assign(cfg.externalCheckoutUrl);
    }
  }, [isExternalCakto, order?.orderId, cfg.externalCheckoutUrl]);

  // Exit-intent detection on mouse leave at top of viewport or browser back
  useEffect(() => {
    if (!order || isExternalCakto || order.exitOfferAccepted || exitShownOnce || order.status === "paid") return;
    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 4 && !exitShownOnce) {
        setExitShownOnce(true);
        setExitModalOpen(true);
      }
    };
    document.addEventListener("mouseleave", onMouseLeave);
    return () => document.removeEventListener("mouseleave", onMouseLeave);
  }, [order?.orderId, isExternalCakto, order?.exitOfferAccepted, exitShownOnce, order?.status]);

  if (isExternalCakto) {
    return (
      <div className="scene-night relative min-h-screen overflow-hidden">
        <Snowfall density={0.6} />
        <SiteHeader tone="night" />
        <main className="relative z-10 mx-auto max-w-xl px-4 pt-16 pb-24 text-center">
          <div className="aged-paper rounded-lg p-8 text-ink shadow-frame">
            <LoaderCircle className="mx-auto size-10 text-brand motion-safe:animate-spin" />
            <h1 className="mt-4 font-display text-2xl sm:text-3xl">Abrindo pagamento seguro…</h1>
            <p className="mt-2 text-sm text-ink/75">
              Você está sendo redirecionado para o checkout oficial da Cakto.
            </p>
            <a
              href={cfg.externalCheckoutUrl}
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 py-3 font-bold text-snow shadow-brand hover:bg-brand-deep"
            >
              Ir para o pagamento agora →
            </a>
          </div>
        </main>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="scene-night relative min-h-screen overflow-hidden">
        <Snowfall density={0.6} />
        <SiteHeader tone="night" />
        <main className="relative z-10 mx-auto max-w-2xl px-4 pt-10 pb-24 text-center">
          <div className="aged-paper rounded-lg p-8 text-ink shadow-frame">
            <h1 className="font-display text-3xl">Não encontramos um pedido neste navegador</h1>
            <p className="mt-3 text-ink/75">
              Abra esta página no mesmo navegador em que você criou a cartinha ou comece uma nova conversa com o Papai
              Noel.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/chamada">Ir para a Chamada do Papai Noel</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/chamada">Criar carta escrita</Link>
              </Button>
            </div>
          </div>
        </main>
        <SiteFooter tone="night" />
      </div>
    );
  }

  // Sleigh tracker view when already paid/delivered and accessed via /pagamento/:orderId?status=1
  if (order.status === "paid" || order.status === "delivered") {
    const childFirst = order.children[0]?.childName || "sua criança";
    return (
      <div className="scene-night relative min-h-screen overflow-hidden">
        <Snowfall density={0.6} />
        <SiteHeader tone="night" />
        <main className="relative z-10 mx-auto max-w-2xl px-4 pt-6 pb-24 text-center sm:px-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Rastreador do trenó</p>
          <SleighTracker stage={4} paid />
          <div className="aged-paper mt-6 rounded-lg p-7 text-ink shadow-frame sm:p-10">
            <h1 className="font-display text-3xl sm:text-4xl">✅ Entregue!</h1>
            <p className="mt-4 text-lg leading-8 text-ink/75">O vídeo de {childFirst} está pronto para assistir.</p>
            <Button asChild size="lg" className="mt-8 h-14 rounded-full px-8 text-lg">
              <Link to={`/video/${order.orderId}?k=${order.accessToken}`}>
                <Play className="size-5" fill="currentColor" />
                Assistir ao vídeo de {childFirst}
              </Link>
            </Button>
          </div>
        </main>
        <SiteFooter tone="night" />
      </div>
    );
  }

  const total = computeOrderTotal(order);
  const childName = order.children[0]?.childName || "seu filho";
  const savedLetter =
    sessionStorage.getItem(`chamada-letter:${order.orderId}`) || order.children[0]?.scriptText || "";

  const bumpPriceMap: Record<BumpKey, number> = {
    certificate: cfg.prices.certificate,
    christmas_call: cfg.prices.christmasCall,
    audio: cfg.prices.audio,
    extra_child: cfg.prices.extraChild,
    print_kit: cfg.prices.printKit,
  };

  const toggleBump = (key: BumpKey, checked: boolean) => {
    if (key === "extra_child") {
      setExtraOpen(checked);
      return;
    }
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      pixCharge: null,
      bumps: { ...prev.bumps, [key]: checked },
    }));
    if (updated) setOrder(updated);
  };

  const selectPackage = (pkg: PackageType) => {
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      pixCharge: null,
      package: pkg,
    }));
    if (updated) setOrder(updated);
  };

  const updateCallSchedule = (day: "24" | "25", time: string) => {
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      callSchedule: { ...prev.callSchedule, day, time },
    }));
    if (updated) setOrder(updated);
  };

  const handleSaveEmail = () => {
    if (!/^\S+@\S+\.\S+$/.test(emailInput.trim())) {
      setErrorMsg("Digite um e-mail válido.");
      return;
    }
    setErrorMsg(null);
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      customerEmail: emailInput.trim(),
      phone: phoneInput.trim(),
    }));
    if (updated) setOrder(updated);
    setEditingEmail(false);
  };

  const handleAddExtraChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (extraName.trim().length < 2 || extraNote.trim().length < 5) {
      setErrorMsg(
        extraName.trim().length < 2
          ? "Informe o nome da criança."
          : "Conte algo especial que ela fez (mínimo 5 letras)."
      );
      return;
    }
    setBusy("child");
    setErrorMsg(null);
    await addExtraChildToOrder(order.orderId, {
      childName: extraName,
      behaviorNote: extraNote,
    });
    setBusy(null);
    navigate(`/criando/${order.orderId}`);
  };

  const handleGeneratePix = async () => {
    setErrorMsg(null);
    setCpfError(null);
    if (cpfInput.replace(/\D/g, "") && !isValidCpf(cpfInput)) {
      setCpfError("Confira o CPF: os números não conferem");
      return;
    }
    setBusy("pix");
    try {
      await createPixChargeForOrder(order.orderId);
      setOrder(getOrder(order.orderId));
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Não foi possível gerar o Pix.");
    } finally {
      setBusy(null);
    }
  };

  const handleAcceptExitOffer = async () => {
    setBusy("exit");
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      exitOfferAccepted: true,
      pixCharge: null,
    }));
    if (updated) {
      await createPixChargeForOrder(updated.orderId, cfg.prices.exitOfferPix);
      setOrder(getOrder(updated.orderId));
    }
    setMethod("pix");
    setExitModalOpen(false);
    setBusy(null);
  };

  const handleApprovePayment = () => {
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      status: "paid",
    }));
    if (updated) setOrder(updated);
    navigate(`/obrigado/${order.orderId}`);
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cardNumber.replace(/\D/g, "").length < 13 || cardHolder.trim().length < 3 || cardCvv.length < 3) {
      setErrorMsg("Confira os campos do cartão antes de pagar.");
      return;
    }
    setBusy("card");
    setErrorMsg(null);
    setTimeout(() => {
      setBusy(null);
      handleApprovePayment();
    }, 900);
  };

  const pixRemainingMs = order.pixCharge ? Math.max(0, Date.parse(order.pixCharge.expiresAt) - nowMs) : 0;
  const pixExpired = !!order.pixCharge && pixRemainingMs <= 0;
  const pixCountdownStr = `${String(Math.floor(pixRemainingMs / 60000)).padStart(2, "0")}:${String(
    Math.floor(pixRemainingMs / 1000) % 60
  ).padStart(2, "0")}`;

  const extraChildFormNode = (
    <form onSubmit={handleAddExtraChild} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="text-sm">
        Nome
        <input
          required
          type="text"
          className="field min-h-12"
          value={extraName}
          onChange={(e) => setExtraName(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Conquista
        <input
          required
          type="text"
          className="field min-h-12"
          value={extraNote}
          onChange={(e) => setExtraNote(e.target.value)}
        />
      </label>
      <p className="text-xs sm:col-span-2">
        Se não preencher agora, você poderá concluir depois do pagamento principal.
      </p>
      <Button type="submit" disabled={!!busy} className="min-h-12 sm:col-span-2">
        Adicionar e revisar a nova carta
      </Button>
    </form>
  );

  const isVariantPackages = cfg.checkoutVariant === "B_novo";

  return (
    <div className="festive-checkout relative min-h-screen overflow-hidden bg-cream text-ink">
      {/* Exit-intent R$ 19,90 modal */}
      {exitModalOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-offer-title"
        >
          <div className="tactile-card relative w-full max-w-md p-6 text-left">
            <button
              type="button"
              onClick={() => setExitModalOpen(false)}
              className="absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-ink"
              aria-label="Fechar oferta"
            >
              <X className="size-5" />
            </button>
            <h2 id="exit-offer-title" className="pr-8 font-display text-2xl leading-tight font-extrabold">
              Espera! 🎅 Faz o vídeo de <span>{childName}</span> por {formatCurrencyBRL(cfg.prices.exitOfferPix)}
            </h2>
            <p className="mt-2 text-base text-muted-foreground">Só agora, nesta tela.</p>
            <button
              type="button"
              className="tactile-cta mt-5"
              disabled={busy === "exit"}
              onClick={() => void handleAcceptExitOffer()}
            >
              {busy === "exit" ? <LoaderCircle className="size-5 motion-safe:animate-spin" /> : null}
              {busy === "exit" ? "Gerando seu Pix…" : `Quero por ${formatCurrencyBRL(cfg.prices.exitOfferPix)}`}
            </button>
            <Button variant="link" className="mt-2 min-h-11 w-full text-muted-foreground" onClick={() => setExitModalOpen(false)}>
              Não, obrigado
            </Button>
          </div>
        </div>
      ) : null}

      <main className="relative z-10 mx-auto min-h-dvh max-w-xl px-4 pt-4 pb-24 text-left text-ink sm:px-6">
        {isVariantPackages ? (
          <>
            <div className="-mx-4 -mt-4 bg-holly px-4 py-3 text-center text-xs text-snow sm:mx-0 sm:rounded-t-lg sm:text-sm">
              <ChristmasCountdown compact />
            </div>
            <section className="relative -mx-4 overflow-hidden bg-pine-deep text-snow sm:mx-0 sm:rounded-b-lg">
              <img
                src="/assets/fireplace-tree-CcbP-HNX.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 size-full object-cover"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-pine-deep/70" />
              <div className="relative flex items-center gap-4 px-5 py-4 sm:px-8 sm:py-7">
                <img
                  src="/assets/santa-bust-fOjNma-6.webp"
                  alt="Papai Noel"
                  className="size-16 shrink-0 rounded-full border-2 border-gold object-cover sm:size-24"
                />
                <div>
                  <p className="hidden font-script text-2xl text-gold sm:block">Uma sorpresa feita com carinho</p>
                  <h1 className="font-display text-xl font-semibold leading-tight sm:text-3xl">
                    O vídeo do Papai Noel para {childName} está quase pronto!
                  </h1>
                </div>
              </div>
            </section>

            {savedLetter ? (
              <section className="mt-3 rounded-[14px] border border-primary/25 bg-card px-3 py-2 text-ink shadow-sm">
                <p className="truncate text-sm font-semibold leading-5">
                  ✅ A carta do Papai Noel para {childName} está pronta
                </p>
                <button
                  type="button"
                  onClick={() => setLetterExpanded((v) => !v)}
                  className="relative mt-0.5 block w-full text-left"
                >
                  <span
                    className={`whitespace-pre-line font-script text-base leading-[1.15rem] text-ink/80 ${
                      letterExpanded ? "block" : "line-clamp-2"
                    }`}
                  >
                    {savedLetter}
                  </span>
                  <span className="text-[11px] font-semibold text-primary">
                    {letterExpanded ? "mostrar menos" : "…ler mais"}
                  </span>
                </button>
              </section>
            ) : null}

            <div className="mt-4 space-y-4">
              {showSampleInline ? (
                <div className="overflow-hidden rounded-2xl border-[1.5px] border-pk-line bg-pk-white p-1.5">
                  <SampleVideoPlayer country="BR" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSampleInline(true)}
                  className="flex w-full items-center gap-3 rounded-2xl border-[1.5px] border-pk-line bg-pk-white p-2.5 text-left text-pk-ink"
                >
                  <span className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl">
                    <img src="/images/santa-example-br.webp" alt="" className="size-full object-cover" />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid size-8 place-items-center rounded-full bg-pk-red text-pk-white">
                        <Play className="ml-0.5 size-4" fill="currentColor" />
                      </span>
                    </span>
                  </span>
                  <span className="text-[15px] font-extrabold">▶ Veja um exemplo do vídeo</span>
                </button>
              )}

              <CheckoutPackageCards selected={order.package} onChoose={selectPackage} />
            </div>
          </>
        ) : (
          /* High-converting A_antigo BR Checkout */
          <>
            <div className="-mx-4 -mt-4 mb-3 flex items-center justify-center gap-3 bg-pk-soft/60 py-2 text-[12.5px] text-ink/80">
              <span className="flex items-center gap-1">
                <LockKeyhole className="size-3.5 text-pk-red" />
                Pagamento seguro
              </span>
              <span aria-hidden="true" className="text-ink/30">
                |
              </span>
              <span>⚡ Entrega digital rápida</span>
            </div>

            <h1 className="sr-only">Sua surpresa de Natal está quase pronta!</h1>
            <img
              src="/images/checkout/checkout-topo-2.png"
              alt=""
              width={1920}
              height={640}
              fetchPriority="high"
              className="-mx-4 block aspect-[3/1] w-[calc(100%+2rem)] max-w-none object-cover"
            />

            <div className="tactile-card mt-4 flex gap-3.5 p-3">
              <div className="relative h-[88px] w-[132px] shrink-0 overflow-hidden rounded-xl bg-ink">
                <img
                  src="/images/checkout/papai-noel-checkout.webp"
                  alt="Prévia do vídeo do Papai Noel"
                  width={132}
                  height={88}
                  className="size-full object-cover object-left opacity-90"
                />
                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink/60 ring-2 ring-snow">
                    <span className="ml-1 size-0 border-y-[7px] border-l-[11px] border-y-transparent border-l-snow" />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1 text-[9px] font-semibold text-snow"
                >
                  <span className="h-1 flex-1 rounded bg-snow/40">
                    <span className="block h-1 w-[8%] rounded bg-pk-red" />
                  </span>
                  0:00 / 1:06
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[15.5px] font-extrabold leading-tight text-ink">
                  Vídeo do Papai Noel para <span data-clarity-mask="true">{childName}</span>
                </p>
                <ul className="mt-1.5 space-y-1 text-[13px] leading-snug text-ink/85">
                  <li>
                    <span className="font-bold text-pine">✓</span> Fala o nome e lê a cartinha
                  </li>
                  <li>
                    <span className="font-bold text-pine">✓</span> Entrega em menos de 24 horas no e-mail
                  </li>
                  <li>
                    <span className="font-bold text-pine">✓</span> 100% personalizado para sua criança - do começo ao fim do vídeo, tudinho!
                  </li>
                  <li>
                    <span className="font-bold text-pine">✓</span> Assista e baixe quando quiser
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-2 min-h-[44px] text-[14px]">
              {!editingEmail ? (
                <p className="text-sm text-ink/75">
                  O vídeo vai para <b className="break-all text-ink">{order.customerEmail}</b>{" "}
                  <button
                    type="button"
                    className="min-h-11 px-1 font-semibold text-holly underline"
                    onClick={() => setEditingEmail(true)}
                  >
                    (trocar)
                  </button>
                </p>
              ) : (
                <div className="mt-2 space-y-2 rounded-xl border border-ink/15 bg-snow p-3">
                  <label className="block text-sm font-semibold">
                    E-mail para receber o vídeo
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Digite aqui seu melhor e-mail..."
                      className="field mt-1"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    WhatsApp (opcional)
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(formatPhoneMask(e.target.value, "+55"))}
                      placeholder="Digite aqui seu WhatsApp: (11) 98765-4321"
                      className="field mt-1"
                    />
                  </label>
                  <Button size="sm" onClick={handleSaveEmail}>
                    Salvar contato
                  </Button>
                </div>
              )}
            </div>

            <img
              src="/images/checkout/como-funciona.png"
              alt="Como funciona: você confirma o pagamento, o Papai Noel prepara o vídeo personalizado e você recebe o vídeo no e-mail informado"
              width={1920}
              height={600}
              loading="lazy"
              className="mt-3 block aspect-[1920/600] w-full rounded-lg"
            />

            <section className="tactile-card mt-5 p-4">
              <h2 className="text-[17px] font-extrabold text-ink">🎁 Quer deixar a surpresa ainda maior?</h2>
              <p className="mt-0.5 mb-3 text-[13px] font-medium text-muted-foreground">Extras opcionais para adicionar ao pedido</p>
              <ul className="divide-y divide-[#eae4d9] rounded-2xl border-[1.5px] border-[#e5dfd5] bg-[#faf7f2]">
                {BUMP_ITEMS.map((item) => {
                  const checked = item.key === "extra_child" ? extraOpen : order.bumps[item.key];
                  return (
                    <li key={item.key}>
                      <label style={{ minHeight: 71 }} className="flex cursor-pointer items-center gap-3 px-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => toggleBump(item.key, e.target.checked)}
                          className="size-6 shrink-0 accent-[var(--pk-red)]"
                        />
                        <img
                          src={item.img}
                          alt=""
                          width={56}
                          height={56}
                          loading="lazy"
                          className="size-14 shrink-0 rounded-[10px] object-cover"
                        />
                        <span className="min-w-0 flex-1 text-[15px] font-semibold leading-tight">{item.label}</span>
                        <b className="shrink-0 text-[15px] tabular-nums">+{formatCurrencyBRL(bumpPriceMap[item.key])}</b>
                      </label>

                      {item.key === "christmas_call" && checked ? (
                        <div className="grid grid-cols-2 gap-3 px-3 pb-3">
                          <label className="text-sm">
                            Dia
                            <select
                              className="field min-h-11"
                              value={order.callSchedule.day}
                              onChange={(e) =>
                                updateCallSchedule(e.target.value === "25" ? "25" : "24", order.callSchedule.time)
                              }
                            >
                              <option value="24">24/12</option>
                              <option value="25">25/12</option>
                            </select>
                          </label>
                          <label className="text-sm">
                            Horário
                            <select
                              className="field min-h-11"
                              value={order.callSchedule.time}
                              onChange={(e) => updateCallSchedule(order.callSchedule.day, e.target.value)}
                            >
                              {CALL_TIMES.map((t) => (
                                <option key={t} value={t}>
                                  {t === "00:00" ? "00:00 (meia-noite)" : t}
                                </option>
                              ))}
                            </select>
                          </label>
                          <p className="col-span-2 text-xs text-ink/65">Horário de Brasília</p>
                        </div>
                      ) : null}

                      {item.key === "extra_child" && extraOpen ? (
                        <div className="px-3 pb-3">{extraChildFormNode}</div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}

        {/* Payment Section (Pix QR or Payment Method Selector) */}
        {order.pixCharge && method === "pix" && !pixExpired ? (
          <div className="tactile-card mt-5 p-5 text-center">
            <h2 className="text-2xl font-extrabold">Falta só escanear e pagar</h2>
            <img
              src={`data:image/png;base64,${order.pixCharge.imageBase64}`}
              alt="QR Code do Pix"
              width={280}
              height={280}
              className="mx-auto mt-4 size-64 rounded-2xl border border-[#e5dfd5] bg-white p-3"
            />
            <p className="mt-3 text-sm text-muted-foreground" role="timer">
              Validade real do Pix: <b className="font-mono text-lg font-extrabold text-ink tabular-nums">{pixCountdownStr}</b>
            </p>
            <input
              aria-label="Código Pix copia e cola"
              readOnly
              value={order.pixCharge.payload}
              className="field text-xs"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(order.pixCharge!.payload).catch(() => {});
                setCopiedPix(true);
                setTimeout(() => setCopiedPix(false), 2500);
              }}
              className="tactile-cta mt-3"
            >
              {copiedPix ? <Check className="size-5" /> : <Copy className="size-5" />}
              {copiedPix ? "Copiado!" : "Copiar código Pix"}
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-pine">
              <LoaderCircle className="size-4 motion-safe:animate-spin" />
              Aguardando pagamento…
            </p>
            <Button
              variant="outline"
              onClick={handleApprovePayment}
              className="mt-3 min-h-11 w-full border-dashed border-pine text-xs font-bold text-pine"
            >
              ✅ Simular pagamento aprovado (para testar pós-compra)
            </Button>
            <Button
              variant="link"
              className="mt-2 min-h-11"
              onClick={() => {
                const updated = updateOrder(order.orderId, (prev) => ({ ...prev, pixCharge: null }));
                if (updated) setOrder(updated);
              }}
            >
              <RefreshCw className="size-3.5" />
              Escolher outra forma de pagamento
            </Button>
          </div>
        ) : (
          <>
            <div className="tactile-card mt-5 flex items-baseline justify-between px-4.5 py-3">
              <b className="text-lg font-extrabold">Total</b>
              <strong className="text-[26px] font-extrabold text-pk-red tabular-nums">{formatCurrencyBRL(total)}</strong>
            </div>

            <div role="radiogroup" aria-label="Forma de pagamento" className="mt-3.5 grid grid-cols-2 gap-2.5">
              {(["pix", "card"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={method === m}
                  onClick={() => setMethod(m)}
                  className={`tactile-option ${method === m ? "is-selected" : ""}`}
                >
                  {m === "pix" ? <QrCode className="size-4" /> : <CreditCard className="size-4" />}
                  {m === "pix" ? "Pix" : "Cartão de crédito"}
                </button>
              ))}
            </div>

            {method === "pix" ? (
              <div className="mt-3">
                {showCpfField ? (
                  <label className="mb-3 block text-sm font-bold">
                    CPF do responsável (opcional)
                    <input
                      value={cpfInput}
                      onChange={(e) => {
                        setCpfInput(formatCpfMask(e.target.value));
                        setCpfError(null);
                      }}
                      inputMode="numeric"
                      placeholder="Digite o CPF: 000.000.000-00"
                      className="field mt-1"
                    />
                    {cpfError ? <span className="mt-1 block text-xs font-semibold text-destructive">{cpfError}</span> : null}
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCpfField(true)}
                    className="mb-2 inline-flex min-h-10 cursor-pointer items-center text-xs font-bold text-muted-foreground underline underline-offset-3 hover:text-ink"
                  >
                    + informar CPF (opcional)
                  </button>
                )}

                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => void handleGeneratePix()}
                  className="tactile-cta flex-col gap-0.5 py-3.5"
                >
                  <span className="flex items-center gap-2 text-[18px] font-extrabold">
                    {busy === "pix" ? <LoaderCircle className="size-5 motion-safe:animate-spin" /> : <LockKeyhole className="size-5" />}
                    Finalizar minha surpresa →
                  </span>
                  <span className="text-[13.5px] font-semibold opacity-95">
                    {pixExpired ? "Gerar novo Pix" : "Gerar Pix"} • {formatCurrencyBRL(total)}
                  </span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleCardSubmit} className="tactile-card mt-3.5 space-y-3.5 p-4.5">
                <label className="block text-sm font-bold">
                  Número do cartão
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Digite o número do cartão (0000 0000 0000 0000)..."
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) =>
                      setCardNumber(
                        e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 16)
                          .replace(/(\d{4})(?=\d)/g, "$1 ")
                      )
                    }
                    className="field mt-1"
                  />
                </label>
                <label className="block text-sm font-bold">
                  Nome impresso no cartão
                  <input
                    type="text"
                    placeholder="Digite o nome impresso no cartão..."
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                    className="field mt-1"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-bold">
                    Validade
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="MM/AA"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                        setCardExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                      }}
                      className="field mt-1"
                    />
                  </label>
                  <label className="block text-sm font-bold">
                    CVV
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="123"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      className="field mt-1"
                    />
                  </label>
                </div>
                <label className="block text-sm font-bold">
                  Parcelamento
                  <select
                    value={installments}
                    onChange={(e) => setInstallments(e.target.value)}
                    className="field mt-1"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={String(n)}>
                        {n}x de {formatCurrencyBRL(total / n)} {n === 1 ? "(à vista)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={!!busy}
                  className="tactile-cta mt-2"
                >
                  {busy === "card" ? <LoaderCircle className="size-5 motion-safe:animate-spin" /> : <LockKeyhole className="size-5" />}
                  {busy === "card" ? "Processando…" : `Pagar com cartão · ${formatCurrencyBRL(total)}`}
                </button>
              </form>
            )}

            <CardBadgesRow />
            <ReviewsBlock compact />
          </>
        )}

        {errorMsg ? (
          <p role="alert" className="mt-3 rounded-2xl border-[1.5px] border-destructive/40 bg-destructive/10 p-3.5 text-sm font-semibold text-destructive">
            {errorMsg}
          </p>
        ) : null}

        <details className="tactile-card group mt-6 p-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-base font-extrabold">
            Perguntas frequentes
            <ChevronDown className="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <TrustFaq className="mt-3 [&>h2]:hidden" />
        </details>

        <div className="mt-5 flex justify-center">
          <WhatsAppSupportButton />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
