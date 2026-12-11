import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL, getSiteConfig } from "@/config/siteConfig";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { FREE_LETTER_BADGE } from "@/components/TrustFaq";
import { ChildGender, createOrder, formatPhoneMask, isValidWhatsappPhone, ToneType } from "@/lib/orderStore";
import { syncOrderToCloud } from "@/lib/orderSync";
import { trackFunnelEvent, trackLead, trackViewContent } from "@/lib/tracking";

const TONES: ToneType[] = ["Carinhoso", "Engraçado", "Motivacional"];
const TONE_ICONS: Record<ToneType, string> = {
  Carinhoso: "♥",
  Engraçado: "☺",
  Motivacional: "★",
};

const COUNTRIES = [
  { name: "Brasil", dial: "+55" },
  { name: "Portugal", dial: "+351" },
  { name: "Estados Unidos", dial: "+1" },
  { name: "Espanha", dial: "+34" },
  { name: "México", dial: "+52" },
  { name: "Argentina", dial: "+54" },
  { name: "Reino Unido", dial: "+44" },
  { name: "Canadá", dial: "+1" },
];

const DIAL_CODES = ["+55", "+1", "+34", "+351", "+52", "+54", "+44"];

function InlineBlank({
  id,
  label,
  error,
  className = "",
  value,
  onChange,
  ...rest
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  value: string;
  onChange: (val: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <span className="inline-block max-w-full align-baseline">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        placeholder={rest.placeholder ?? `digite aqui ${label.toLowerCase()}...`}
        className={`letter-blank ${className}`}
        {...rest}
      />
      {error ? <span className="block font-body text-sm leading-5 text-destructive">{error}</span> : null}
    </span>
  );
}

// "Ana e Pedro", "Ana, Pedro" ou "Ana/Pedro" são duas crianças; "Maria Luísa" e "João da Silva" são uma só
const variosNomes = (v: string) => /[,&+/;]|\s+e\s+/i.test(v);
const MSG_VARIOS_NOMES = "Cada vídeo é feito para uma criança só. Escreva apenas um nome.";

export function PedidoPage() {
  const navigate = useNavigate();
  const cfg = getSiteConfig();

  const [step, setStep] = useState<"letter" | "address" | "sending">("letter");
  const [form, setForm] = useState({
    childName: "",
    childAge: "",
    childGender: "" as ChildGender | "",
    childLetter: "",
    giftWish: "",
    behaviorNote: "",
    noteSender: "",
    note: "",
    tone: "Carinhoso" as ToneType,
    language: "pt-BR",
    extraChildren: [] as Array<{
      childName: string;
      childAge: number;
      giftWish: string;
      behaviorNote: string;
      tone: ToneType;
    }>,
    customerName: "",
    relationship: "",
    customerEmail: "",
    country: "Brasil",
    dialCode: "+55",
    phone: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const updateField = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) => {
    trackFunnelEvent("inicio_formulario", "pedido");
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const validateLetterStep = () => {
    const errs: Record<string, string> = {};
    if (form.childName.trim().length < 2) errs.childName = "Informe o nome da criança";
    else if (variosNomes(form.childName)) errs.childName = MSG_VARIOS_NOMES;
    const ageNum = Number(form.childAge);
    if (!ageNum || ageNum < 1 || ageNum > 17) errs.childAge = "Informe a idade (1 a 17)";
    if (!form.childGender) errs.childGender = "Selecione o gênero da criança (Menino ou Menina)";
    if (form.giftWish.trim().length < 2) errs.giftWish = "Conte qual presente ela pediu";
    if (form.behaviorNote.trim().length < 5) errs.behaviorNote = "Conte algo especial que ela fez";
    if (
      form.extraChildren.some(
        (c) =>
          c.childName.trim().length < 2 ||
          c.childAge < 1 ||
          c.giftWish.trim().length < 2 ||
          c.behaviorNote.trim().length < 5
      )
    ) {
      errs.extraChildren = "Confira nome, idade, presente e comportamento de todas as crianças.";
    } else if (form.extraChildren.some((c) => variosNomes(c.childName))) {
      errs.extraChildren = MSG_VARIOS_NOMES;
    }
    return errs;
  };

  const handleCloseLetter = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLetterStep();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setStep("address");
    window.scrollTo({ top: 0 });
  };

  const handleSendOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErr(null);
    const errs = validateLetterStep();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setStep("letter");
      return;
    }
    if (form.customerName.trim().length < 2) errs.customerName = "Informe seu nome";
    const sender = (form.noteSender || form.relationship).trim();
    if (sender.length < 2) errs.relationship = "Informe quem manda o recado (ex.: Mamãe, Papai, Vovó Ana)";
    if (!/^\S+@\S+\.\S+$/.test(form.customerEmail.trim())) errs.customerEmail = "E-mail inválido";
    if (!isValidWhatsappPhone(form.phone, form.dialCode)) {
      errs.phone = "Informe um WhatsApp válido com DDD (ex: 11 91234-5678)";
    }
    if (!form.consent) errs.consent = "Para continuar, aceite a Política de Privacidade e os Termos";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setStep("sending");
    try {
      const order = await createOrder({
        childName: form.childName.trim(),
        childAge: Number(form.childAge),
        childGender: form.childGender,
        childLetter: form.childLetter.trim(),
        giftWish: form.giftWish.trim(),
        behaviorNote: form.behaviorNote.trim(),
        noteSender: sender,
        note: form.note.trim(),
        tone: form.tone,
        extraChildren: form.extraChildren,
        language: form.language,
        country: form.country,
        dialCode: form.dialCode,
        customerName: form.customerName.trim(),
        relationship: sender,
        customerEmail: form.customerEmail.trim(),
        phone: form.phone,
        consent: true,
        autoApprove: false,
      });
      void syncOrderToCloud(order);
      trackFunnelEvent("formulario_enviado", "pedido");
      trackLead({
        content_name: "Pedido Direto — Carta Papai Noel",
        value: cfg.prices.video,
        currency: "BRL",
        email: form.customerEmail.trim(),
        phone: form.phone,
        name: form.customerName.trim(),
      });
      trackViewContent({ content_name: "Carta Criada", value: cfg.prices.video, currency: "BRL", order_id: order.orderId });
      await new Promise((r) => setTimeout(r, 2600));
      navigate(`/criando/${order.orderId}`);
    } catch {
      setStep("address");
      setSubmitErr("O vento do Polo Norte atrapalhou o envio. Confira sua conexão e tente de novo.");
    }
  };

  const trimmedName = form.childName.trim();
  const waxInitial = (trimmedName[0] ?? "N").toUpperCase();

  return (
    <div className="scene-night relative min-h-screen overflow-hidden font-body">
      <Snowfall density={0.5} />
      <SiteHeader tone="night" />

      {step === "letter" ? (
        <main className="relative z-10 mx-auto max-w-2xl px-4 pt-6 pb-24 sm:px-6">
          <p className="text-center text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            Passo 1 de 2 · A carta
          </p>
          <form
            onSubmit={handleCloseLetter}
            noValidate
            className="aged-paper relative mt-5 rounded-sm px-5 py-8 text-ink shadow-frame sm:px-10 sm:py-12"
          >
            <p
              aria-hidden="true"
              className="min-h-14 text-center font-script text-5xl leading-tight text-gold [text-shadow:0_1px_0_var(--brand-deep)] sm:text-6xl"
            >
              {trimmedName || "\u00A0"}
            </p>
            <h1 className="mt-4 font-display text-2xl italic">Querido Papai Noel,</h1>
            <div className="mt-5 space-y-5 font-display text-lg leading-[2.4rem] sm:text-xl sm:leading-[2.8rem]">
              <p>
                quem escreve é a família de{" "}
                <InlineBlank
                  id="childName"
                  label="Nome da criança"
                  error={errors.childName}
                  className="w-full sm:w-52"
                  value={form.childName}
                  maxLength={80}
                  autoComplete="off"
                  onChange={(v) => updateField("childName", v)}
                />
                , que tem{" "}
                <InlineBlank
                  id="childAge"
                  label="Idade da criança"
                  error={errors.childAge}
                  className="w-16 text-center"
                  inputMode="numeric"
                  value={form.childAge}
                  maxLength={2}
                  onChange={(v) => updateField("childAge", v.replace(/\D/g, ""))}
                />{" "}
                anos.
                <span className="mt-1 block font-body text-xs font-semibold leading-snug text-brand">
                  ✍️ Confira a grafia do nome: o Papai Noel falará exatamente como você escrever!
                </span>
              </p>
              <div>
                <label className="block font-body text-sm font-bold text-ink">
                  Gênero da Criança *
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3 font-body">
                  {(["Menino", "Menina"] as const).map((g) => {
                    const checked = form.childGender === g;
                    return (
                      <label key={g} className="cursor-pointer">
                        <input
                          type="radio"
                          name="childGender"
                          value={g}
                          checked={checked}
                          onChange={() => updateField("childGender", g)}
                          className="peer sr-only"
                        />
                        <span
                          className={`tactile-option ${checked ? "is-selected" : ""}`}
                        >
                          <span>{g === "Menino" ? "👦 Menino" : "👧 Menina"}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.childGender ? (
                  <span className="mt-1.5 block font-body text-sm font-semibold leading-5 text-destructive">
                    {errors.childGender}
                  </span>
                ) : null}
              </div>
              <p>
                Este ano ela pediu{" "}
                <InlineBlank
                  id="giftWish"
                  label="Presente pedido"
                  error={errors.giftWish}
                  className="w-full sm:w-80"
                  value={form.giftWish}
                  maxLength={200}
                  onChange={(v) => updateField("giftWish", v)}
                />
                <span className="mt-1 block font-body text-xs font-semibold leading-snug text-brand">
                  ✍️ Escreva corretamente e sem abreviações para entendermos bem — o Papai Noel falará do jeito que você escrever!
                </span>
              </p>
              <div>
                <label htmlFor="behaviorNote">e merece um elogio especial porque…</label>
                <textarea
                  id="behaviorNote"
                  rows={3}
                  maxLength={500}
                  value={form.behaviorNote}
                  onChange={(e) => updateField("behaviorNote", e.target.value)}
                  className="letter-blank mt-1 block w-full resize-none leading-[2.4rem]"
                  placeholder="Digite aqui o que ela fez de bonito (ex: ajudou o irmão, foi corajosa na escola)…"
                />
                <span className="mt-1.5 block font-body text-xs font-semibold leading-snug text-brand">
                  ✍️ Escreva de forma clara e correta para entendermos tudo direitinho — o Papai Noel falará do jeito que você escrever!
                </span>
                {errors.behaviorNote ? (
                  <span className="block font-body text-sm leading-5 text-destructive">{errors.behaviorNote}</span>
                ) : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="noteSender" className="block font-body text-sm font-semibold text-ink">
                    Quem Manda o Recado
                  </label>
                  <input
                    id="noteSender"
                    type="text"
                    maxLength={80}
                    value={form.noteSender}
                    onChange={(e) => {
                      updateField("noteSender", e.target.value);
                      updateField("relationship", e.target.value);
                    }}
                    className="letter-blank mt-1 block w-full"
                    placeholder="Ex.: Mamãe, Papai, Vovó Ana..."
                  />
                </div>
                <div>
                  <label htmlFor="note" className="block font-body text-sm font-semibold text-ink">
                    Recado (apenas a mensagem)
                  </label>
                  <input
                    id="note"
                    type="text"
                    maxLength={200}
                    value={form.note}
                    onChange={(e) => updateField("note", e.target.value)}
                    className="letter-blank mt-1 block w-full"
                    placeholder="Digite aqui a mensagem carinhosa..."
                  />
                </div>
                <p className="font-body text-xs font-semibold leading-snug text-brand sm:col-span-2">
                  ✍️ Confira se escreveu tudo certinho e sem erros — o Papai Noel falará o recado do jeito que estiver escrito!
                </p>
              </div>
            </div>

            <fieldset className="mt-8">
              <legend className="font-display text-lg font-extrabold">Escolha o selo da resposta</legend>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {TONES.map((t) => {
                  const checked = form.tone === t;
                  return (
                    <label key={t} className="cursor-pointer">
                      <input
                        type="radio"
                        name="tone"
                        value={t}
                        checked={checked}
                        onChange={() => updateField("tone", t)}
                        className="peer sr-only"
                      />
                      <span
                        className={`tactile-option flex-col py-3.5 text-center text-sm ${
                          checked ? "is-selected" : ""
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="grid size-11 place-items-center rounded-full bg-wax text-xl text-snow shadow-xs"
                        >
                          {TONE_ICONS[t]}
                        </span>
                        {t}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <label className="mt-6 block font-display text-lg" htmlFor="language">
              O Papai Noel deve responder em
            </label>
            <select
              id="language"
              className="field"
              value={form.language}
              onChange={(e) => updateField("language", e.target.value)}
            >
              <option value="pt-BR">Português (Brasil)</option>
            </select>

            <p className="mt-8 text-right font-display text-lg italic">
              Com carinho, a família de {trimmedName || "…"}
            </p>

            <div className="mt-6 space-y-5">
              {form.extraChildren.map((ex, idx) => (
                <fieldset key={idx} className="border-t border-ink/20 pt-5">
                  <legend className="font-display text-xl">Outra criança · {idx + 2}</legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm">
                      Nome
                      <input
                        type="text"
                        maxLength={80}
                        value={ex.childName}
                        className="field"
                        onChange={(e) =>
                          updateField(
                            "extraChildren",
                            form.extraChildren.map((c, i) => (i === idx ? { ...c, childName: e.target.value } : c))
                          )
                        }
                      />
                    </label>
                    <label className="text-sm">
                      Idade
                      <input
                        type="number"
                        min={1}
                        max={17}
                        value={ex.childAge}
                        className="field"
                        onChange={(e) =>
                          updateField(
                            "extraChildren",
                            form.extraChildren.map((c, i) =>
                              i === idx ? { ...c, childAge: Number(e.target.value) } : c
                            )
                          )
                        }
                      />
                    </label>
                    <label className="text-sm">
                      Presente
                      <input
                        type="text"
                        maxLength={200}
                        value={ex.giftWish}
                        className="field"
                        onChange={(e) =>
                          updateField(
                            "extraChildren",
                            form.extraChildren.map((c, i) => (i === idx ? { ...c, giftWish: e.target.value } : c))
                          )
                        }
                      />
                    </label>
                    <label className="text-sm">
                      Comportamento
                      <input
                        type="text"
                        maxLength={500}
                        value={ex.behaviorNote}
                        className="field"
                        onChange={(e) =>
                          updateField(
                            "extraChildren",
                            form.extraChildren.map((c, i) => (i === idx ? { ...c, behaviorNote: e.target.value } : c))
                          )
                        }
                      />
                    </label>
                    <label className="text-sm">
                      Tom
                      <select
                        className="field"
                        value={ex.tone}
                        onChange={(e) =>
                          updateField(
                            "extraChildren",
                            form.extraChildren.map((c, i) =>
                              i === idx ? { ...c, tone: e.target.value as ToneType } : c
                            )
                          )
                        }
                      >
                        {TONES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-3 min-h-11 text-ink"
                    onClick={() =>
                      updateField(
                        "extraChildren",
                        form.extraChildren.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    Remover criança {idx + 2}
                  </Button>
                </fieldset>
              ))}
              {errors.extraChildren ? (
                <p role="alert" className="text-destructive">
                  {errors.extraChildren}
                </p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={form.extraChildren.length >= 4}
                className="min-h-13 w-full text-base"
                onClick={() =>
                  updateField("extraChildren", [
                    ...form.extraChildren,
                    { childName: "", childAge: 6, giftWish: "", behaviorNote: "", tone: "Carinhoso" },
                  ])
                }
              >
                + Adicionar outra criança
              </Button>
              <p className="text-center text-sm">
                Cada criança extra: <b>{formatCurrencyBRL(cfg.prices.extraChild)}</b>
              </p>
            </div>

            <p className="mt-8 text-center text-sm font-bold">{FREE_LETTER_BADGE}</p>
            <button
              type="submit"
              className="tactile-cta mt-3"
            >
              Fechar a carta
              <ArrowRight className="size-5" />
            </button>
          </form>
        </main>
      ) : null}

      {step === "address" ? (
        <main className="relative z-10 mx-auto max-w-lg px-4 pt-6 pb-24 sm:px-6">
          <p className="text-center text-xs font-extrabold tracking-[0.2em] text-gold uppercase">
            Passo 2 de 2 · O endereço
          </p>
          <form onSubmit={handleSendOrder} noValidate className="mt-5 rounded-3xl border-[1.5px] border-[#e5dfd5] bg-cream p-6 text-ink shadow-frame sm:p-8">
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Para onde o Papai Noel vai responder?</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              O vídeo de {trimmedName || "sua criança"} chega neste WhatsApp e e-mail.
            </p>
            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="customerName" className="block text-sm font-semibold">
                  Seu nome
                </label>
                <input
                  id="customerName"
                  type="text"
                  autoComplete="name"
                  className="field"
                  placeholder="Digite aqui o seu nome..."
                  value={form.customerName}
                  onChange={(e) => updateField("customerName", e.target.value)}
                  maxLength={120}
                />
                {errors.customerName ? <p className="mt-1.5 text-sm text-destructive">{errors.customerName}</p> : null}
              </div>

              <div>
                <label htmlFor="relationship" className="block text-sm font-semibold">
                  Quem Manda o Recado (o que você é da criança?)
                </label>
                <input
                  id="relationship"
                  type="text"
                  className="field"
                  placeholder="Ex.: Mamãe, Papai, Vovó Ana..."
                  value={form.noteSender || form.relationship}
                  onChange={(e) => {
                    updateField("noteSender", e.target.value);
                    updateField("relationship", e.target.value);
                  }}
                  maxLength={80}
                />
                <p className="mt-1.5 text-xs font-semibold leading-snug text-brand">
                  ✍️ Escreva certinho (ex.: Mamãe, Papai, Vovó Ana) — o Papai Noel falará do jeito que você escrever!
                </p>
                {errors.relationship ? <p className="mt-1.5 text-sm text-destructive">{errors.relationship}</p> : null}
              </div>

              <div>
                <label htmlFor="customerEmail" className="block text-sm font-semibold">
                  E-mail
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="field"
                  placeholder="Digite aqui o seu melhor e-mail..."
                  value={form.customerEmail}
                  onChange={(e) => updateField("customerEmail", e.target.value)}
                  maxLength={255}
                />
                {errors.customerEmail ? (
                  <p className="mt-1.5 text-sm text-destructive">{errors.customerEmail}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="country" className="block text-sm font-semibold">
                  País
                </label>
                <select
                  id="country"
                  className="field"
                  value={form.country}
                  onChange={(e) => {
                    const name = e.target.value;
                    const dial = COUNTRIES.find((c) => c.name === name)?.dial ?? form.dialCode;
                    setForm((prev) => ({
                      ...prev,
                      country: name,
                      dialCode: dial,
                      phone: formatPhoneMask(prev.phone, dial),
                    }));
                  }}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-semibold">
                  WhatsApp
                </label>
                <div className="mt-2 flex gap-2">
                  <select
                    aria-label="Código do país"
                    className="field mt-0 w-28"
                    value={form.dialCode}
                    onChange={(e) => {
                      const dial = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        dialCode: dial,
                        phone: formatPhoneMask(prev.phone, dial),
                      }));
                    }}
                  >
                    {DIAL_CODES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel-national"
                    className="field mt-0"
                    placeholder="Digite aqui seu WhatsApp: (11) 91234-5678"
                    value={form.phone}
                    onChange={(e) => updateField("phone", formatPhoneMask(e.target.value, form.dialCode))}
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold leading-snug text-brand">
                  ⚠️ Digite o mesmo número do celular que você está usando agora.
                </p>
                {errors.phone ? <p className="mt-1.5 text-sm text-destructive">{errors.phone}</p> : null}
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="consent" className="flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-[#e5dfd5] bg-white p-3.5 text-sm leading-snug text-ink/90">
                <input
                  id="consent"
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
                  checked={form.consent}
                  onChange={(e) => updateField("consent", e.target.checked)}
                />
                <span>
                  Sou pai, mãe ou responsável pela criança (maior de 18) e concordo com os{" "}
                  <Link to="/termos" target="_blank" className="font-bold underline underline-offset-2">
                    Termos
                  </Link>{" "}
                  e a{" "}
                  <Link to="/privacidade" target="_blank" className="font-bold underline underline-offset-2">
                    Política de Privacidade
                  </Link>
                  .
                </span>
              </label>
              {errors.consent ? <p className="mt-1.5 text-sm font-semibold text-destructive">{errors.consent}</p> : null}
            </div>

            <p className="mt-5 rounded-2xl border-[1.5px] border-brand/25 bg-brand/5 p-3.5 text-center text-sm font-bold text-ink">
              {FREE_LETTER_BADGE}
            </p>
            {submitErr ? (
              <p role="alert" className="mt-5 rounded-2xl bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                {submitErr}
              </p>
            ) : null}

            <button
              type="submit"
              className="tactile-cta mt-6"
            >
              Enviar a carta ao Polo Norte
              <ArrowRight className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setStep("letter")}
              className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 text-sm font-bold text-muted-foreground underline underline-offset-4 hover:text-ink"
            >
              <ArrowLeft className="size-4" /> Reler a carta
            </button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Seus dados ficam só com a gente.{" "}
              <Link to="/" className="font-semibold underline underline-offset-2">
                Voltar ao início
              </Link>
            </p>
          </form>
        </main>
      ) : null}

      {step === "sending" ? (
        <main role="status" aria-live="polite" className="relative z-10 grid min-h-[70svh] place-items-center px-6 text-center">
          <div>
            <div className="relative mx-auto h-48 w-72">
              <div className="envelope-fold aged-paper absolute inset-x-6 -top-24 h-48 rounded-sm shadow-frame" aria-hidden="true">
                <p className="pt-6 font-script text-4xl text-gold">{trimmedName}</p>
              </div>
              <div className="envelope-fly absolute inset-0" aria-hidden="true">
                <div className="envelope-in absolute inset-0">
                  <div className="absolute inset-0 rounded-md bg-parchment shadow-frame" />
                  <div
                    className="absolute inset-x-0 top-0 h-28 bg-sand"
                    style={{ clipPath: "polygon(0 0,100% 0,50% 100%)" }}
                  />
                  <span
                    aria-hidden="true"
                    className="seal-stamp absolute top-20 left-1/2 grid size-16 -translate-x-1/2 place-items-center rounded-full bg-wax font-script text-3xl text-snow shadow-frame ring-4 ring-wax/40"
                  >
                    {waxInitial}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-12 font-display text-2xl">A carta está voando para o Polo Norte…</p>
            <LoaderCircle className="mx-auto mt-4 size-5 text-gold motion-safe:animate-spin" aria-hidden="true" />
          </div>
        </main>
      ) : null}

      {step !== "sending" ? <SiteFooter tone="night" /> : null}
    </div>
  );
}
