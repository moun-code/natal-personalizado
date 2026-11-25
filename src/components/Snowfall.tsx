import React, { useEffect, useRef, useState } from "react";

export function useMotionProfile() {
  const [state, setState] = useState({ reduced: false, lowPower: false, ready: false });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower =
      (nav.deviceMemory !== undefined && nav.deviceMemory < 3) ||
      (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency < 4) ||
      !!nav.connection?.saveData;
    const update = () => setState({ reduced: mq.matches, lowPower, ready: true });
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return state;
}

export function Snowfall({ density = 1 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reduced, lowPower, ready } = useMotionProfile();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !ready || reduced || lowPower) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 700;
    const count = Math.round((isMobile ? 28 : 90) * density);
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 2.2,
      s: 0.25 + Math.random() * 0.7,
      d: Math.random() * Math.PI * 2,
    }));

    let skipFrame = false;
    const draw = () => {
      if (isMobile && (skipFrame = !skipFrame)) {
        raf = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.s;
        f.d += 0.01;
        f.x += Math.sin(f.d) * 0.3;
        if (f.y > height + 4) {
          f.y = -4;
          f.x = Math.random() * width;
        }
        ctx.moveTo(f.x, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [ready, reduced, lowPower, density]);

  if (!ready || reduced || lowPower) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
