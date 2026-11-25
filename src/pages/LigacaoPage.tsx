import React, { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Download, Phone, PhoneOff, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ChamadaCaptionLine, getSiteConfig } from "@/config/siteConfig";
import { getOrderByCallToken, getOrderOrDefault } from "@/lib/orderStore";

export function LigacaoPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const simulate = searchParams.get("simulate") !== "false";
  const cfg = getSiteConfig();

  const order = (token ? getOrderByCallToken(token) : null) || getOrderOrDefault(token, true);
  const childName = order?.children[0]?.childName || "sua criança";
  const scheduledDay = order?.callSchedule.day || "24";
  const scheduledTime = order?.callSchedule.time || "23:30";

  const [callState, setCallState] = useState<"ringing" | "playing" | "ended">("ringing");
  const [curTime, setCurTime] = useState(0);
  const [captions, setCaptions] = useState<ChamadaCaptionLine[]>([]);
  const [notice, setNotice] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const videoSrc = cfg.media.clips.C01B || cfg.media.sampleVideo;

  useEffect(() => {
    fetch("/data/chamada-media-pt.json")
      .then((r) => r.json())
      .then((d) => {
        if (d?.captions?.C01B) setCaptions(d.captions.C01B);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => () => void audioCtxRef.current?.close(), []);

  const playSoftRingtone = async () => {
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      await ctx.resume();
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = i % 2 ? 480 : 440;
        g.gain.value = 0.035;
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.45);
        osc.stop(ctx.currentTime + i * 0.45 + 0.3);
      }
    } catch {
      setNotice("Seu navegador bloqueou o toque. Você pode atender normalmente.");
    }
  };

  const handleAnswer = async () => {
    setNotice("");
    await audioCtxRef.current?.close().catch(() => {});
    setCallState("playing");
    requestAnimationFrame(() => {
      videoRef.current?.play().catch(() => setNotice("Toque em continuar para ouvir."));
      mainRef.current?.requestFullscreen?.().catch(() => {});
    });
  };

  const handleHangUp = () => {
    videoRef.current?.pause();
    setCallState("ended");
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const targetDate = new Date(`2026-12-${scheduledDay}T${scheduledTime}:00-03:00`).getTime();
  const isAvailable = simulate || nowMs >= targetDate;
  const diffSec = Math.max(0, Math.ceil((targetDate - nowMs) / 1000));
  const countdownStr = `${Math.floor(diffSec / 86400)}d ${String(Math.floor(diffSec / 3600) % 24).padStart(
    2,
    "0"
  )}h ${String(Math.floor(diffSec / 60) % 60).padStart(2, "0")}min ${String(diffSec % 60).padStart(2, "0")}s`;

  const activeLine = captions.find((l) => curTime >= l.a - 0.05 && curTime < l.b) ?? null;

  return (
    <main
      ref={mainRef}
      className="scene-night relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-10 text-center text-snow"
    >
      {callState === "playing" ? (
        <>
          <video
            ref={videoRef}
            src={videoSrc}
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full bg-night-deep object-contain"
            onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
            onEnded={handleHangUp}
          />
          <div className="absolute inset-x-0 top-0 flex justify-between bg-night-deep/60 p-5">
            <span>Papai Noel · Polo Norte</span>
            <span className="tabular-nums">
              {Math.floor(curTime / 60)}:{String(Math.floor(curTime % 60)).padStart(2, "0")}
            </span>
          </div>
          {activeLine ? (
            <p className="absolute inset-x-4 bottom-32 text-xl font-semibold drop-shadow-lg">
              {activeLine.w.map((w, idx) => (
                <span
                  key={idx}
                  className={curTime >= w[0] - 0.03 && curTime < w[1] + 0.08 ? "text-gold" : "text-snow"}
                >
                  {w[2]}{" "}
                </span>
              ))}
            </p>
          ) : null}
          <Button
            aria-label="Encerrar ligação"
            variant="destructive"
            size="icon"
            className="absolute bottom-8 size-16 rounded-full"
            onClick={handleHangUp}
          >
            <PhoneOff className="size-7" />
          </Button>
          {notice ? (
            <Button className="absolute top-24" onClick={() => void videoRef.current?.play()}>
              Continuar
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <img
            src="/assets/santa-bust-fOjNma-6.webp"
            alt="Papai Noel"
            width={208}
            height={208}
            className={`size-44 rounded-full border-2 border-gold object-cover sm:size-52 ${
              isAvailable && callState === "ringing" ? "motion-safe:animate-pulse" : ""
            }`}
          />
          {isAvailable ? (
            callState === "ended" ? (
              <>
                <h1 className="mt-8 max-w-lg font-display text-3xl">
                  O Papai Noel desligou… mas deixou um beijo para {childName} 🎅
                </h1>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Button
                    onClick={() => {
                      setCurTime(0);
                      void handleAnswer();
                    }}
                  >
                    <RotateCcw className="size-4" />
                    Ver de novo
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="border-gold/60 bg-transparent text-snow hover:bg-snow/10 hover:text-snow"
                  >
                    <a href={videoSrc} download="Ligacao-Papai-Noel.mp4">
                      <Download className="size-4" />
                      Salvar vídeo
                    </a>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-8 text-gold">Ligação recebida · Polo Norte</p>
                <h1 className="mt-3 font-display text-3xl">Papai Noel está ligando…</h1>
                <p className="mt-3 text-xl">Para {childName}</p>
                <Button
                  className="mt-8 min-h-16 rounded-full bg-pine px-8 text-lg text-snow hover:bg-pine/80"
                  onClick={() => void handleAnswer()}
                >
                  <Phone className="size-5" />
                  Atender
                </Button>
                <Button variant="ghost" className="mt-4 text-snow" onClick={() => void playSoftRingtone()}>
                  <Volume2 className="size-4" />
                  Ligar toque suave
                </Button>
              </>
            )
          ) : (
            <>
              <Phone className="mt-7 size-8 text-gold" />
              <h1 className="mt-4 max-w-lg font-display text-3xl leading-snug">
                O Papai Noel vai ligar para {childName}
              </h1>
              <p className="mt-4 text-xl">
                {scheduledDay}/12 às {scheduledTime} · horário de Brasília
              </p>
              <p className="mt-6 text-lg tabular-nums text-gold">{countdownStr}</p>
            </>
          )}
          {notice ? <p role="alert" className="mt-5 max-w-md text-snow">{notice}</p> : null}
        </>
      )}
    </main>
  );
}
