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
