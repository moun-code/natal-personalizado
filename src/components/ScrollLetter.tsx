import React, { useEffect, useMemo, useState } from "react";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightChildName(text: string, childName?: string): React.ReactNode {
  const first = childName?.trim().split(/\s+/)[0];
  if (!first) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(first)})`, "gi"));
  return parts.map((part, idx) =>
    idx % 2 ? (
      <span key={idx} className="letter-name">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function ScrollLetter({
  text,
  childName,
  onDone,
}: {
  text: string;
  childName?: string;
  onDone?: () => void;
}) {
  const paragraphs = useMemo(() => text.trim().split(/\n+/).filter(Boolean), [text]);
  const greeting = paragraphs.length > 1 && (paragraphs[0] ?? "").length < 70 ? paragraphs[0] ?? null : null;
  const bodyParagraphs = greeting ? paragraphs.slice(1) : paragraphs;
  const total = bodyParagraphs.length;
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleCount(total);
      return;
    }
    setVisibleCount(0);
    const delay = Math.min(450, 1800 / Math.max(total, 1));
    const timer = setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= total) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, delay);
    return () => clearInterval(timer);
  }, [text, total]);

  useEffect(() => {
    if (visibleCount >= total) onDone?.();
  }, [visibleCount, total, onDone]);

  return (
    <div data-clarity-mask="true">
      <span className="sr-only">{text}</span>
      <div aria-hidden="true" className="space-y-4 break-words font-display text-[1.15rem] leading-[1.7] sm:text-xl">
        {greeting ? (
          <p className="write-in font-script text-4xl leading-tight sm:text-5xl">
            {highlightChildName(greeting, childName)}
          </p>
        ) : null}
        {bodyParagraphs.map((para, idx) => (
          <p key={idx} className={idx < visibleCount ? "write-in" : "opacity-0"}>
            {highlightChildName(para, childName)}
          </p>
        ))}
      </div>
      {visibleCount < total ? (
        <button
          type="button"
          onClick={() => setVisibleCount(total)}
          className="mt-4 min-h-11 text-sm font-semibold underline"
        >
          Mostrar tudo
        </button>
      ) : null}
    </div>
  );
}

export function NorthPoleWaxSeal() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="size-20 shrink-0 drop-shadow-md"
      role="img"
      aria-label="Lacre de cera da Oficina do Polo Norte"
    >
      <path
        d="M50 3c8 0 10 5 17 7s13 1 17 8 0 12 3 18 8 9 8 14-5 8-8 14 1 12-3 18-11 6-17 8-9 7-17 7-10-5-17-7-13-1-17-8 0-12-3-18-8-9-8-14 5-8 8-14-1-12 3-18 11-6 17-8 9-7 17-7z"
        style={{ fill: "var(--wax)" }}
      />
      <circle
        cx="50"
        cy="50"
        r="36"
        fill="none"
        style={{ stroke: "var(--gold)" }}
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <path id="sealArc" d="M20 50 A30 30 0 0 1 80 50" fill="none" />
      <text fontSize="8" letterSpacing="1.5" style={{ fill: "var(--snow)" }}>
        <textPath href="#sealArc" startOffset="50%" textAnchor="middle">
          POLO NORTE
        </textPath>
      </text>
      <path
        d="M50 42l4 9 9.5.7-7.3 6 2.3 9.3L50 62l-8.5 5 2.3-9.3-7.3-6 9.5-.7z"
        style={{ fill: "var(--gold)" }}
      />
    </svg>
  );
}
