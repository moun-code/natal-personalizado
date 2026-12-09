import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { getSiteConfig } from "@/config/siteConfig";

export function buildWhatsAppSupportUrl(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const text = encodeURIComponent("Olá, tenho uma dúvida sobre a Mensagem do Papai Noel");
  return `https://wa.me/${digits}?text=${text}`;
}

export function WhatsAppSupportButton({ className = "" }: { className?: string }) {
  const cfg = getSiteConfig();
  const url = buildWhatsAppSupportUrl(cfg.supportWhatsapp);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-current/35 px-4 py-2 text-sm font-bold tracking-[-0.01em] transition-colors hover:border-current hover:bg-current/5 ${className}`}
    >
      <MessageCircle className="size-4" aria-hidden="true" />
      Dúvidas? Fale no WhatsApp
    </a>
  );
}

export function SiteHeader({ tone = "light" }: { tone?: "light" | "night" }) {
  const isNight = tone === "night";
  const cfg = getSiteConfig();
  return (
    <header className={isNight ? "relative z-20 text-snow" : "border-b border-border bg-cream/95 backdrop-blur-xs"}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="text-xl" aria-hidden="true">
            🎅
          </span>
          <span className="truncate font-display text-lg font-extrabold tracking-[-0.02em] sm:text-xl">
            {cfg.brandName}
          </span>
        </Link>
        <Link
          to="/pedido"
          className={`hidden shrink-0 rounded-full px-5 py-2.5 text-sm font-bold tracking-[-0.01em] transition-all sm:inline-flex sm:min-h-11 sm:items-center ${
            isNight
              ? "border-[1.5px] border-gold/60 bg-night-deep/50 text-gold hover:bg-gold hover:text-night-deep"
              : "bg-brand text-white shadow-[0_3px_0_var(--brand-deep)] hover:brightness-105 active:translate-y-[1.5px]"
          }`}
        >
          Escrever para o Papai Noel
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter({ tone = "light" }: { tone?: "light" | "night" }) {
  const cfg = getSiteConfig();
  const [optedOut, setOptedOut] = useState(() => {
    try {
      return localStorage.getItem("marketing:BR") === "no";
    } catch {
      return false;
    }
  });

  const togglePrivacy = () => {
    const next = !optedOut;
    setOptedOut(next);
    try {
      if (next) localStorage.setItem("marketing:BR", "no");
      else localStorage.removeItem("marketing:BR");
    } catch {}
  };

  return (
    <footer
      className={`mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-6 pt-10 pb-20 text-sm sm:flex-row ${
        tone === "night" ? "text-snow/80" : "text-muted-foreground"
      }`}
    >
      <span className={`font-display text-lg font-extrabold tracking-[-0.02em] ${tone === "night" ? "text-snow" : "text-foreground"}`}>
        {cfg.brandName}
      </span>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center">
        <span>Feito com carinho na Oficina do Polo Norte</span>
        <Link to="/privacidade" className="inline-flex min-h-9 items-center font-semibold underline underline-offset-4">
          Privacidade
        </Link>
        <Link to="/termos" className="inline-flex min-h-9 items-center font-semibold underline underline-offset-4">
          Termos
        </Link>
        <Link to="/exclusao-de-dados" className="inline-flex min-h-9 items-center font-semibold underline underline-offset-4">
          Exclusão de dados
        </Link>
        <WhatsAppSupportButton />
        <button
          type="button"
          className="inline-flex min-h-9 cursor-pointer items-center font-semibold underline underline-offset-4"
          onClick={togglePrivacy}
          aria-pressed={optedOut}
        >
          Preferências de privacidade{optedOut ? " (medição desligada — religar)" : ""}
        </button>
        <Link to="/" lang="pt-BR" className="inline-flex min-h-9 items-center font-semibold">
          🇧🇷 Brasil
        </Link>
      </div>
    </footer>
  );
}
