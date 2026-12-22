import React, { useEffect, useState } from "react";

function getNextChristmasTarget(nowMs: number): number {
  const now = new Date(nowMs);
  const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(`${year}-12-25T00:00:00-03:00`).getTime();
}

export function ChristmasCountdown({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = getNextChristmasTarget(now);
  const diffSec = Math.max(0, Math.floor((target - now) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);

  if (diffSec === 0) {
    return <span>🎄 Feliz Natal!</span>;
  }

  return (
    <span>
      🎄 Faltam{" "}
      <b className="tabular-nums">
        {days} dias{compact ? "" : ` e ${hours} horas`}
      </b>{" "}
      para o Natal{compact ? " — entrega por link e e-mail" : ""}
    </span>
  );
}

/** Faixa discreta com contagem regressiva até o Natal (dias, horas, minutos e segundos). Some depois do Natal. */
export function NatalTimer() {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = new Date(`${new Date(now).getFullYear()}-12-25T00:00:00-03:00`).getTime();
  const diff = Math.floor((target - now) / 1000);
  if (diff <= 0) return null;

  const partes: [string, string][] = [
    [String(Math.floor(diff / 86400)), "dias"],
    [String(Math.floor((diff % 86400) / 3600)).padStart(2, "0"), "horas"],
    [String(Math.floor((diff % 3600) / 60)).padStart(2, "0"), "min"],
    [String(diff % 60).padStart(2, "0"), "seg"],
  ];

  return (
    <div
      role="timer"
      aria-label="Tempo até o Natal"
      className="sticky top-0 z-30 flex items-center justify-center gap-3 border-b border-gold/40 bg-night-deep/95 px-3 py-1.5 shadow-md backdrop-blur"
    >
      <span className="text-xs font-bold leading-tight text-snow sm:text-sm">
        🎄 O Natal
        <br />
        chega em
      </span>
      <div className="flex items-center gap-1.5">
        {partes.map(([valor, unidade]) => (
          <div
            key={unidade}
            className="flex min-w-[46px] flex-col items-center rounded-lg border border-gold/50 bg-white/10 px-1.5 py-0.5 leading-none"
          >
            <span className="text-xl font-extrabold tabular-nums text-gold sm:text-2xl">{valor}</span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-snow/75">{unidade}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
