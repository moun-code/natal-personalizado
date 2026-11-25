import React, { useEffect, useRef, useState } from "react";
import { Sparkles, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useMotionProfile } from "@/components/Snowfall";

const MAGIC_KEY = "mpn:magic";

function startFireplaceChimes() {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);
  master.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5);

  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0008 ? 1 : 0.12);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.05;
  noise.connect(filter).connect(noiseGain).connect(master);
  noise.start();

  const notes = [784, 988, 1175, 1319, 1568];
  let timer = 0;
  const chime = () => {
    const now = ctx.currentTime;
    const freq = notes[Math.floor(Math.random() * notes.length)] ?? 784;
    [1, 2.76].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = freq * mult;
      osc.type = "sine";
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(idx ? 0.006 : 0.02, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 2.5);
    });
    timer = window.setTimeout(chime, 2500 + Math.random() * 6000);
  };
  chime();

  return {
    stop() {
      clearTimeout(timer);
      master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      setTimeout(() => void ctx.close(), 500);
    },
  };
}

export function MagicLayer() {
  const [on, setOn] = useState(false);
  const soundRef = useRef<{ stop: () => void } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reduced, lowPower, ready } = useMotionProfile();

  const start = () => {
    if (!soundRef.current) {
      try {
        soundRef.current = startFireplaceChimes();
      } catch {}
    }
  };
  const stop = () => {
    soundRef.current?.stop();
    soundRef.current = null;
  };

  useEffect(() => () => stop(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !ready || reduced || lowPower) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.03;
        p.life -= 0.025;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(240,200,110,${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8 * p.life + 0.4, 0, 6.3);
        ctx.fill();
      }
      raf = particles.length ? requestAnimationFrame(tick) : 0;
    };

    const spawn = (x: number, y: number, count: number) => {
      if (particles.length > 80) return;
      for (let i = 0; i < count; i++) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.8) * 1.2,
          life: 1,
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    let last = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - last < 40) return;
      last = now;
      spawn(e.clientX, e.clientY, 2);
    };
    const onDown = (e: PointerEvent) => spawn(e.clientX, e.clientY, 8);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", resize);
    };
  }, [ready, reduced, lowPower]);

  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(MAGIC_KEY, next ? "on" : "off");
    } catch {}
    if (next) start();
    else stop();
  };

  return (
    <>
      <Button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className="journey-focus fixed bottom-4 left-4 z-30 hidden min-h-11 items-center gap-2 rounded-full border border-gold/40 bg-night-deep/85 px-4 py-2 text-xs font-semibold text-snow shadow-frame backdrop-blur sm:inline-flex"
      >
        {on ? <VolumeX className="size-4 text-gold" /> : <Sparkles className="size-4 text-gold" />}
        {on ? "Desligar a magia" : "Ligar a magia"}
      </Button>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50" />
    </>
  );
}
