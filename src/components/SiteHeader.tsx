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
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-current px-4 py-2 text-sm font-medium underline-offset-2 hover:underline ${className}`}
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
    <header className={isNight ? "relative z-20 text-snow" : "border-b border-border"}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="truncate font-display text-lg font-semibold tracking-tight sm:text-xl">
            {cfg.brandName}
          </span>
        </Link>
        <Link
          to="/pedido"
          className={`hidden shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors sm:inline-block ${
            isNight
              ? "border border-gold/50 text-gold hover:bg-gold hover:text-night-deep"
              : "bg-ink text-cream hover:bg-brand-deep"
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
      className={`mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 pt-10 pb-20 text-sm sm:flex-row ${
        tone === "night" ? "text-snow/70" : "text-muted-foreground"
      }`}
    >
      <span className={`font-display text-lg ${tone === "night" ? "text-snow" : "text-foreground"}`}>
        {cfg.brandName}
      </span>
      <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>Feito com carinho na Oficina do Polo Norte</span>
        <Link to="/privacidade" className="underline">
          Privacidade
        </Link>
        <Link to="/termos" className="underline">
          Termos
        </Link>
        <Link to="/exclusao-de-dados" className="underline">
          Exclusão de dados
        </Link>
        <WhatsAppSupportButton />
        <button type="button" className="underline" onClick={togglePrivacy} aria-pressed={optedOut}>
          Preferências de privacidade{optedOut ? " (medição desligada — religar)" : ""}
        </button>
        <Link to="/" lang="pt-BR">
          🇧🇷 Brasil
        </Link>
      </span>
    </footer>
  );
}
