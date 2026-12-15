import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  LoaderCircle,
  Lock,
  Pencil,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { buildCaktoCheckoutUrl, syncOrderToCloud } from "@/lib/orderSync";
import { trackFunnelEvent, trackInitiateCheckout, trackViewContent } from "@/lib/tracking";
import { SiteFooter, SiteHeader, WhatsAppSupportButton } from "@/components/SiteHeader";
import { NorthPoleWaxSeal, ScrollLetter } from "@/components/ScrollLetter";
import { SampleVideoPlayer, SampleVideoPlayerHandle } from "@/components/SampleVideoPlayer";
import { TrustFaq } from "@/components/TrustFaq";
import {
  computeOrderTotal,
  getOrder,
  getOrderOrDefault,
  OrderRecord,
  regenerateChildLetter,
  updateOrder,
} from "@/lib/orderStore";

export function RevisarPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderRecord | null>(() => getOrderOrDefault(orderId));
  const [activeChildId, setActiveChildId] = useState<string | undefined>(() => order?.children[0]?.id);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [busyAction, setBusyAction] = useState<"save" | "regenerate" | "approve" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [bottomVisible, setBottomVisible] = useState(false);
  const [letterDone, setLetterDone] = useState(false);

  const letterRef = useRef<HTMLElement | null>(null);
  const bottomCtaRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<SampleVideoPlayerHandle | null>(null);

  const currentChild = order?.children.find((c) => c.id === activeChildId) ?? order?.children[0];
  const firstName = currentChild?.childName.split(" ")[0] ?? "";
  const total = order ? computeOrderTotal(order) : 24.9;

  useEffect(() => {
    if (order) {
      trackViewContent({
        content_name: "Revisão da Carta do Papai Noel",
        value: total,
        currency: "BRL",
        order_id: order.orderId,
      });
    }
  }, [order?.orderId]);

  useEffect(() => {
    if (currentChild) setEditText(currentChild.scriptText);
  }, [currentChild?.id, currentChild?.scriptText]);

  useEffect(() => {
    const onScroll = () => {
      if (letterRef.current) {
        setScrolledPast(letterRef.current.getBoundingClientRect().top < window.innerHeight * 0.5);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    let obs: IntersectionObserver | undefined;
    if (bottomCtaRef.current) {
      obs = new IntersectionObserver(([entry]) => setBottomVisible(!!entry?.isIntersecting));
      obs.observe(bottomCtaRef.current);
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      obs?.disconnect();
    };
  }, [!!order]);

  const handleSaveEdit = () => {
    if (!order || !currentChild || !editText.trim()) return;
    setBusyAction("save");
    const updated = updateOrder(order.orderId, (prev) => ({
      ...prev,
      children: prev.children.map((c) => (c.id === currentChild.id ? { ...c, scriptText: editText } : c)),
    }));
    setOrder(updated);
    setEditing(false);
    setBusyAction(null);
    setStatusMsg("Suas palavras foram guardadas na carta.");
  };

  const handleRegenerate = async () => {
    if (!order || !currentChild || currentChild.regenerationCount >= 3) return;
    setBusyAction("regenerate");
    setStatusMsg(null);
    await new Promise((r) => setTimeout(r, 700));
    const updated = await regenerateChildLetter(order.orderId, currentChild.id);
    setOrder(updated);
    setBusyAction(null);
    setStatusMsg("O Papai Noel escreveu uma nova versão.");
  };

  const handleApprove = async () => {
    if (!order || !currentChild) return;
    setBusyAction("approve");
    const updated = updateOrder(order.orderId, (prev) => {
      const nextChildren = prev.children.map((c) => (c.id === currentChild.id ? { ...c, approved: true } : c));
      const allApproved = nextChildren.every((c) => c.approved);
      return {
        ...prev,
        status: allApproved ? "awaiting_payment" : prev.status,
        children: nextChildren,
      };
    });
    setOrder(updated);
    setBusyAction(null);

    if (updated) {
      const nextUnapproved = updated.children.find((c) => !c.approved);
      if (nextUnapproved) {
        setActiveChildId(nextUnapproved.id);
        setStatusMsg("Carta aprovada. Revise e aprove as demais crianças.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const cfg = getSiteConfig();
      if (cfg.checkoutVariant === "B_cakto" && cfg.externalCheckoutUrl) {
        trackFunnelEvent("checkout", "revisar");
        trackInitiateCheckout({
          order_id: updated.orderId,
          value: computeOrderTotal(updated),
          currency: "BRL",
          content_name: "Vídeo + Carta Personalizada do Papai Noel",
        });
        await syncOrderToCloud(updated);
        window.location.assign(buildCaktoCheckoutUrl(cfg.externalCheckoutUrl, updated));
        return;
      }
      navigate(`/pagamento/${updated.orderId}`);
    }
  };

  const isAwaitingPayment = order?.status === "awaiting_payment";
  const stepIndex = isAwaitingPayment ? 1 : 0;
  const ctaLabel =
    order && order.children.length > 1 && !isAwaitingPayment
      ? currentChild?.approved
        ? "Carta aprovada — selecione outra criança"
        : "Aprovar carta desta criança"
      : isAwaitingPayment
        ? "Continuar para o pagamento"
        : `🎅 Pedir ao Papai Noel para gravar — ${formatCurrencyBRL(total)}`;

  const renderApproveButton = (extraCls = "") => (
    <Button
      variant="festive"
      className={`h-auto min-h-14 w-full whitespace-normal rounded-full px-6 py-4 text-[17px] font-extrabold focus-visible:ring-4 focus-visible:ring-gold ${extraCls}`}
      disabled={!!busyAction || editing || !currentChild?.scriptText}
      onClick={() => void handleApprove()}
    >
      {busyAction === "approve" ? <LoaderCircle className="motion-safe:animate-spin" /> : null}
      {ctaLabel}
    </Button>
  );

  const secondaryActionCls =
    "h-auto min-h-13 justify-start gap-3 whitespace-normal rounded-2xl border-[1.5px] border-[#e5dfd5] bg-white px-4 py-3 text-left text-[15px] font-bold text-ink shadow-[0_3.5px_0_#cfc7b8] hover:bg-[#fffefc] hover:text-ink active:translate-y-[2px] active:shadow-[0_1.5px_0_#cfc7b8] focus-visible:ring-2 focus-visible:ring-gold";

  const showMobileSticky = (scrolledPast || letterDone) && !bottomVisible && !editing;

  return (
    <div className="scene-night min-h-screen">
      <SiteHeader tone="night" />

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-6 sm:px-8 sm:pt-10 md:pb-16">
        <ol
          aria-label="Etapas do pedido"
          className="flex items-center justify-between gap-1 rounded-full border border-snow/15 bg-night-deep/70 px-3 py-2 text-xs font-semibold sm:text-sm"
        >
          {["Carta", "Pagamento", "Vídeo"].map((label, idx) => {
            const done = idx < stepIndex;
            const current = idx === stepIndex;
            return (
              <li
                key={label}
                aria-current={current ? "step" : undefined}
                className="flex min-w-0 flex-1 items-center gap-1.5"
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${
                    done
                      ? "border-gold bg-gold text-ink"
                      : current
                        ? "border-gold text-gold"
                        : "border-snow/30 text-snow/70"
                  }`}
                >
                  {done ? <Check className="size-4" /> : idx + 1}
                </span>
                <span className={`truncate ${current ? "text-gold" : done ? "text-snow" : "text-snow/70"}`}>
                  {label}
                </span>
                {idx < 2 ? (
                  <span aria-hidden="true" className={`hidden h-px flex-1 sm:block ${done ? "bg-gold" : "bg-snow/20"}`} />
                ) : null}
              </li>
            );
          })}
        </ol>

        <h1 className="mt-8 font-display text-3xl font-semibold leading-tight sm:text-5xl">
          {currentChild ? (
            <>
              <span data-clarity-mask="true" className="font-script text-5xl font-normal text-gold sm:text-6xl">
                {firstName}
              </span>
              , o Papai Noel escreveu para você
            </>
          ) : (
            "Sua carta do Papai Noel"
          )}
        </h1>

        <div className="mt-3 min-h-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-night-deep/70 px-3 py-1 text-sm text-snow">
            <Sparkles className="size-4 text-gold" aria-hidden="true" />
            Vídeo personalizado · <b className="text-gold">{formatCurrencyBRL(total)}</b>
          </p>
        </div>

        {statusMsg ? (
          <p role="status" className="mt-5 text-base text-gold">
            {statusMsg}
          </p>
        ) : null}

        {!order ? (
          <div className="mt-6">
            <p className="mb-4 text-snow/80">Não encontramos este pedido neste navegador.</p>
            <Button variant="outline" asChild className="min-h-12 text-ink">
              <Link to="/chamada">Voltar ao formulário</Link>
            </Button>
          </div>
        ) : currentChild ? (
          <>
            {order.children.length > 1 ? (
              <nav aria-label="Cartas das crianças" className="mt-5 flex flex-wrap gap-2">
                {order.children.map((ch) => (
                  <Button
                    key={ch.id}
                    variant={currentChild.id === ch.id ? "default" : "outline"}
                    disabled={!!busyAction || editing}
                    className="min-h-12"
                    onClick={() => setActiveChildId(ch.id)}
                  >
                    {ch.childName}
                    {ch.approved ? <Check className="size-4" /> : null}
                  </Button>
                ))}
              </nav>
            ) : null}

            <article ref={letterRef} className="unroll letter-sheet relative mt-8 px-6 py-9 sm:px-12 sm:py-12">
              <div className="mb-6 flex items-center justify-between gap-4 border-b border-[color:var(--letter-ink)]/20 pb-4">
                <span className="font-display text-lg font-semibold">Do Polo Norte, com carinho</span>
                <Sparkles className="size-5" aria-hidden="true" />
              </div>

              {editing ? (
                <div data-clarity-mask="true">
                  <label htmlFor="letter-text" className="mb-2 block text-base font-semibold">
                    Escreva a carta com suas palavras
                  </label>
                  <textarea
                    id="letter-text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    placeholder="Digite aqui a carta do Papai Noel com suas próprias palavras..."
                    maxLength={1200}
                    rows={14}
                    className="w-full resize-y rounded-md border-2 border-[color:var(--letter-ink)]/30 bg-[#fffaf0] p-4 font-display text-lg leading-[1.7] text-[color:var(--letter-ink)] outline-none focus:border-[color:var(--letter-ink)]"
                  />
                  <p className="mt-2 text-xs font-semibold leading-snug text-brand">
                    ✍️ Revise a escrita e evite abreviações para entendermos tudo direitinho — o Papai Noel falará exatamente como estiver escrito!
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-sm">{editText.length} / 1.200 caracteres</span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="min-h-12 border-[color:var(--letter-ink)]/40 bg-transparent text-[color:var(--letter-ink)]"
                        onClick={() => {
                          setEditing(false);
                          setEditText(currentChild.scriptText);
                        }}
                      >
                        Cancelar
                      </Button>
                      <Button className="min-h-12" disabled={!editText.trim()} onClick={handleSaveEdit}>
                        <Check className="size-4" />
                        Salvar
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <ScrollLetter
                  text={currentChild.scriptText}
                  childName={currentChild.childName}
                  onDone={() => setLetterDone(true)}
                />
              )}

              <div className="mt-9 flex items-end justify-between gap-4 border-t border-[color:var(--letter-ink)]/20 pt-5">
                <NorthPoleWaxSeal />
                <div className="text-right">
                  <span className="font-script text-5xl">Papai Noel</span>
                  <span className="mt-1 block text-sm">Oficina do Polo Norte</span>
                </div>
              </div>
            </article>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Button
                variant="ghost"
                className={secondaryActionCls}
                disabled={!!busyAction || editing}
                onClick={() => setEditing(true)}
              >
                <Pencil className="size-5 shrink-0" />
                ✏️ Editar com minhas palavras
              </Button>
              <Button
                variant="ghost"
                className={secondaryActionCls}
                disabled={!!busyAction || editing || currentChild.regenerationCount >= 3}
                onClick={() => void handleRegenerate()}
              >
                {busyAction === "regenerate" ? (
                  <LoaderCircle className="size-5 shrink-0 motion-safe:animate-spin" />
                ) : (
                  <RefreshCw className="size-5 shrink-0" />
                )}
                 <span>
                  ✨ Pedir outra versão ao Papai Noel{" "}
                  <span className="font-medium text-muted-foreground">
                    ({Math.max(0, 3 - currentChild.regenerationCount)} de 3 restantes)
                  </span>
                </span>
              </Button>
            </div>

            {busyAction === "regenerate" ? (
              <p role="status" className="mt-4 text-base text-snow">
                O Papai Noel está molhando a pena para escrever de novo...
              </p>
            ) : null}

            <section className="mt-10" aria-labelledby="sample-title">
              <h2 id="sample-title" className="mb-3 font-display text-2xl font-semibold">
                <button
                  type="button"
                  onClick={() => playerRef.current?.play()}
                  className="inline-flex min-h-11 items-center gap-2 text-left text-snow underline decoration-gold/60 underline-offset-4 hover:text-gold"
                >
                  <span>Veja um exemplo de como fica o vídeo</span>
                  <Play className="size-5 shrink-0 text-gold" aria-hidden="true" />
                </button>
              </h2>
              <SampleVideoPlayer ref={playerRef} country="BR" />
              <p className="mt-2 text-center text-xs text-snow/75">
                Exemplo com nome fictício. O vídeo de {firstName || "sua criança"} terá o nome e a carta que você acabou
                de ler.
              </p>
              <div className="mt-5">{renderApproveButton()}</div>
            </section>

            <section
              className="mt-10 rounded-3xl border border-snow/15 bg-night-deep/85 p-6 shadow-frame sm:p-8"
              aria-labelledby="receive-title"
            >
              <h2 id="receive-title" className="font-display text-2xl font-extrabold">
                O que <span className="text-gold">{firstName || "sua criança"}</span> vai receber
              </h2>
              <ul className="mt-4 space-y-3.5 text-[15.5px] leading-relaxed text-snow/95">
                {[
                  `Um vídeo do Papai Noel falando o nome ${firstName || "sua criança"} e lendo esta carta`,
                  "Cerca de 45 segundos, no formato deitado (16:9)",
                  "Entrega por link e e-mail após o pagamento",
                  "Pode baixar e compartilhar no WhatsApp",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                      <Check className="size-3.5 stroke-[3]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-baseline justify-between border-t border-snow/15 pt-4 text-lg font-bold">
                <span>Total</span>
                <span className="font-display text-3xl font-extrabold text-gold">{formatCurrencyBRL(total)}</span>
              </p>
            </section>

            <TrustFaq tone="night" className="mt-8" />

            <div ref={bottomCtaRef} className="mt-6">
              {renderApproveButton()}
              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-sm text-snow/85">
                <span className="inline-flex items-center gap-1">
                  <Lock className="size-4" />
                  Pix na hora ou cartão
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="size-4" />
                  Pagamento seguro
                </span>
                <span aria-hidden="true">·</span>
                <span>Carta privada</span>
              </p>
            </div>

            {showMobileSticky ? (
              <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/30 bg-night-deep/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
                {renderApproveButton("min-h-12 py-3 text-base")}
                <p className="mt-1.5 text-center text-xs text-snow/80">
                  <Lock className="mr-1 inline size-3" />
                  Pix na hora ou cartão · Pagamento seguro
                </p>
              </div>
            ) : null}
          </>
        ) : null}

        <div className="mt-6 flex justify-center pb-6 text-snow">
          <WhatsAppSupportButton />
        </div>
      </main>

      <div className="border-t border-snow/10 bg-night-deep/80">
        <SiteFooter tone="night" />
      </div>
    </div>
  );
}
