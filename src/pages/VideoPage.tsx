import React, { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Download,
  Maximize,
  MessageCircle,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getSiteConfig } from "@/config/siteConfig";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getOrderOrDefault } from "@/lib/orderStore";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec)) return "0:00";
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

const COUNTDOWN_THEMES = [
  { day: 20, theme: "Os duendes estão terminando o presente" },
  { day: 21, theme: "O Rodolfo e as renas estão treinando para a grande noite" },
  { day: 22, theme: "O Papai Noel conferiu a lista: NOME está nela!" },
  { day: 23, theme: "O trenó está pronto, falta só um dia" },
  { day: 24, theme: "Hoje é a noite! Hora de dormir cedo para eu passar aí" },
];

function DeliveredVideoPlayer({
  src,
  playTriggerRef,
}: {
  src: string;
  playTriggerRef: React.MutableRefObject<() => void>;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  playTriggerRef.current = () => {
    frameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    videoRef.current?.play().catch(() => {});
  };

  const toggleFullscreen = async () => {
    const el = frameRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {}
  };

  const seek = (ratio: number) => {
    const v = videoRef.current;
    if (v && duration) {
      v.currentTime = Math.min(1, Math.max(0, ratio)) * duration;
      setCurTime(v.currentTime);
    }
  };

  const pct = duration ? (curTime / duration) * 100 : 0;

  return (
    <div className="mx-auto mt-7 w-full max-w-3xl">
      <div
        ref={frameRef}
        className="relative aspect-video overflow-hidden rounded-3xl border-[3px] border-[#e5dfd5] bg-black shadow-[0_6px_0_#dfd8cc,0_20px_40px_rgba(19,34,53,0.14)] [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
      >
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="metadata"
          className="size-full bg-black object-contain"
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        />
        {playing ? null : (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Assistir ao vídeo"
            className="absolute inset-0 grid cursor-pointer place-items-center bg-black/20 focus-visible:outline-2 focus-visible:outline-pk-red"
          >
            <span className="grid size-20 place-items-center rounded-full bg-pk-red text-pk-white shadow-[0_4px_0_var(--brand-deep),0_12px_24px_rgba(0,0,0,0.3)] transition-transform hover:scale-105">
              <Play className="ml-1 size-9" fill="currentColor" />
            </span>
          </button>
        )}
      </div>

      <div className="tactile-card mt-4 flex items-center gap-3 px-3.5 py-2.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pausar" : "Assistir"}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-pk-red text-pk-white shadow-[0_3px_0_var(--brand-deep)] active:translate-y-[1.5px]"
        >
          {playing ? <Pause className="size-5" fill="currentColor" /> : <Play className="ml-0.5 size-5" fill="currentColor" />}
        </button>

        <div className="min-w-0 flex-1 text-left">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Posição do vídeo"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(curTime)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seek((e.clientX - rect.left) / rect.width);
            }}
            onKeyDown={(e) => {
              if (!duration) return;
              if (e.key === "ArrowRight") {
                e.preventDefault();
                seek((curTime + 5) / duration);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                seek((curTime - 5) / duration);
              }
            }}
            className="relative flex h-6 cursor-pointer items-center rounded"
          >
            <div className="h-2 w-full rounded-full bg-[#eae4d9]">
              <div className="h-full rounded-full bg-pk-red" style={{ width: `${pct}%` }} />
            </div>
            <span className="absolute size-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-pk-red shadow-xs" style={{ left: `${pct}%` }} />
          </div>
          <p className="text-xs font-semibold tabular-nums text-muted-foreground">
            {formatTime(curTime)} / {formatTime(duration)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const v = videoRef.current;
            if (v) {
              v.muted = !v.muted;
              setMuted(v.muted);
            }
          }}
          aria-label={muted ? "Ligar o som" : "Silenciar"}
          className="grid size-11 cursor-pointer place-items-center rounded-full text-ink hover:bg-sand"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label="Tela cheia"
          className="grid size-11 cursor-pointer place-items-center rounded-full text-ink hover:bg-sand"
        >
          <Maximize className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function VideoPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const cfg = getSiteConfig();
  const order = getOrderOrDefault(orderId, true);
  const [copiedLink, setCopiedLink] = useState(false);
  const playTriggerRef = useRef<() => void>(() => {});

  const childName = order?.children[0]?.childName || "sua criança";
  const videoSrc = cfg.media.sampleVideo;
  const pageUrl = order ? `${window.location.origin}/video/${order.orderId}?k=${order.accessToken}` : window.location.href;
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Uma mensagem do Papai Noel para ${childName} 🎅 ${pageUrl}`
  )}`;

  const handleCopyOrShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Uma mensagem do Papai Noel para ${childName}`, url: pageUrl });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(pageUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const hasCertificate =
    order?.bumps.certificate || order?.package === "magico" || order?.package === "completo";
  const hasCall =
    order?.bumps.christmas_call || order?.upsellCallPaid || order?.package === "completo";

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream text-ink">
      <SiteHeader />

      <main className="relative z-10 mx-auto max-w-xl px-4 pt-6 pb-20 text-center sm:px-6">
        <p className="inline-block rounded-full border border-brand/20 bg-brand/8 px-3.5 py-1 text-xs font-extrabold tracking-[0.16em] text-pk-red uppercase">
          Entregue pelo trenó
        </p>
        <h1 className="mt-3.5 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
          Uma mensagem do Papai Noel para{" "}
          <span className="block text-pk-red">{childName}</span>
        </h1>

        <DeliveredVideoPlayer src={videoSrc} playTriggerRef={playTriggerRef} />

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            onClick={() => playTriggerRef.current()}
          >
            <Play className="size-4" />
            Assistir
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
          >
            <a href={videoSrc} download={`Papai-Noel-${childName}.mp4`}>
              <Download className="size-4" />
              Baixar vídeo
            </a>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
          >
            <a href={waShareUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4 text-pine" />
              Compartilhar no WhatsApp
            </a>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => void handleCopyOrShare()}
          >
            <Share2 className="size-4" />
            {copiedLink ? "Link copiado!" : "Copiar link"}
          </Button>
        </div>

        <p className="mt-5 text-sm font-medium text-muted-foreground">
          Guarde o link desta página para assistir de novo quando quiser.
        </p>

        {hasCertificate ? (
          <div className="mt-6">
            <Button asChild size="lg">
              <a href="/images/checkout/extra-certificado.png" download={`Certificado-${childName}.png`}>
                <Download className="size-4" />
                Baixar certificado de {childName}
              </a>
            </Button>
          </div>
        ) : null}

        {hasCall && order ? (
          <section className="tactile-card mt-8 p-6 text-ink">
            <h2 className="font-display text-2xl font-extrabold text-pk-red">Ligação do Papai Noel</h2>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {order.callSchedule.day}/12 às {order.callSchedule.time} · horário de Brasília
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link to={`/ligacao/${order.callSchedule.linkToken}?simulate=true`}>Abrir ligação</Link>
            </Button>
          </section>
        ) : null}

        {order?.upsellCountdownPaid ? (
          <section id="contagem" className="mt-10 text-left text-ink">
            <h2 className="font-display text-2xl font-extrabold text-pk-red">🎄 Contagem Regressiva do Papai Noel</h2>
            <ul className="mt-4 space-y-3">
              {COUNTDOWN_THEMES.map((item) => (
                <li key={item.day} className="tactile-card p-4">
                  <p className="font-bold">
                    📅 {item.day}/12 — {item.theme.replace("NOME", childName)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">Disponível em {item.day}/12, às 8h.</p>
                </li>
              ))}
            </ul>
          </section>
        ) : order ? (
          <div className="mt-8">
            <Link
              to={`/obrigado/${order.orderId}`}
              className="tactile-card flex min-h-14 w-full items-center justify-between gap-3 p-4.5 text-left transition hover:border-[#cfc7b8]"
            >
              <span>
                <b className="font-extrabold text-pk-red">Ainda dá tempo: Contagem Regressiva 🎄</b>
                <br />
                <span className="text-sm text-muted-foreground">Veja a surpresa para {childName}</span>
              </span>
              <span aria-hidden="true" className="text-xl font-bold text-pk-red">
                →
              </span>
            </Link>
          </div>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
