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
        className="relative aspect-video overflow-hidden rounded-2xl border-4 border-pk-red bg-pk-ink shadow-xl [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
      >
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="metadata"
          className="size-full bg-pk-ink object-contain"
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
            className="absolute inset-0 grid place-items-center bg-pk-ink/20 focus-visible:outline-2 focus-visible:outline-pk-red"
          >
            <span className="grid size-20 place-items-center rounded-full bg-pk-red text-pk-white shadow-frame">
              <Play className="ml-1 size-9" fill="currentColor" />
            </span>
          </button>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pausar" : "Assistir"}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-pk-red text-pk-white"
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
            className="relative flex h-6 cursor-pointer items-center rounded"
          >
            <div className="h-1 w-full rounded-full bg-pk-line">
              <div className="h-full rounded-full bg-pk-red" style={{ width: `${pct}%` }} />
            </div>
            <span className="absolute size-3 -translate-x-1/2 rounded-full bg-pk-red" style={{ left: `${pct}%` }} />
          </div>
          <p className="text-xs tabular-nums text-pk-muted">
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
          className="grid size-10 place-items-center rounded-full text-pk-red hover:bg-pk-soft"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label="Tela cheia"
          className="grid size-10 place-items-center rounded-full text-pk-red hover:bg-pk-soft"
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
    <div className="relative min-h-screen overflow-hidden bg-pk-white text-pk-ink">
      <SiteHeader />

      <main className="relative z-10 mx-auto max-w-xl px-4 pt-6 pb-20 text-center sm:px-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-pk-red uppercase">Entregue pelo trenó</p>
        <h1 className="mt-3 font-display text-3xl leading-tight text-pk-ink sm:text-4xl">
          Uma mensagem do Papai Noel para
          <span className="block text-pk-red">{childName}</span>
        </h1>

        <DeliveredVideoPlayer src={videoSrc} playTriggerRef={playTriggerRef} />

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            className="h-12 rounded-full bg-pk-red px-6 text-pk-white hover:bg-pk-red-dark"
            onClick={() => playTriggerRef.current()}
          >
            <Play className="size-4" />
            Assistir
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-full border-pk-red bg-pk-white px-6 text-pk-red hover:bg-pk-soft hover:text-pk-red"
          >
            <a href={videoSrc} download={`Papai-Noel-${childName}.mp4`}>
              <Download className="size-4" />
              Baixar vídeo
            </a>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-12 rounded-full border-pk-red bg-pk-white px-6 text-pk-red hover:bg-pk-soft hover:text-pk-red"
            asChild
          >
            <a href={waShareUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" />
              Compartilhar no WhatsApp
            </a>
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="h-12 rounded-full px-4 text-pk-muted hover:bg-pk-soft hover:text-pk-ink"
            onClick={() => void handleCopyOrShare()}
          >
            <Share2 className="size-4" />
            {copiedLink ? "Link copiado!" : "Copiar link"}
          </Button>
        </div>

        <p className="mt-5 text-sm text-pk-muted">
          Guarde o link desta página para assistir de novo quando quiser.
        </p>

        {hasCertificate ? (
          <div className="mt-6">
            <Button asChild className="min-h-12 bg-pk-red text-pk-white hover:bg-pk-red-dark">
              <a href="/images/checkout/extra-certificado.png" download={`Certificado-${childName}.png`}>
                <Download className="size-4" />
                Baixar certificado de {childName}
              </a>
            </Button>
          </div>
        ) : null}

        {hasCall && order ? (
          <section className="mt-8 border-t border-pk-red pt-5 text-pk-ink">
            <h2 className="font-display text-2xl text-pk-red">Ligação do Papai Noel</h2>
            <p className="mt-2">
              {order.callSchedule.day}/12 às {order.callSchedule.time} · horário de Brasília
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link to={`/ligacao/${order.callSchedule.linkToken}?simulate=true`}>Abrir ligação</Link>
            </Button>
          </section>
        ) : null}

        {order?.upsellCountdownPaid ? (
          <section id="contagem" className="mt-10 text-left text-pk-ink">
            <h2 className="font-display text-2xl text-pk-red">🎄 Contagem Regressiva do Papai Noel</h2>
            <ul className="mt-4 space-y-4">
              {COUNTDOWN_THEMES.map((item) => (
                <li key={item.day} className="rounded-xl border border-pk-red bg-pk-white p-4">
                  <p className="font-semibold">
                    📅 {item.day}/12 — {item.theme.replace("NOME", childName)}
                  </p>
                  <p className="mt-1 text-sm text-pk-muted">Disponível em {item.day}/12, às 8h.</p>
                </li>
              ))}
            </ul>
          </section>
        ) : order ? (
          <div className="mt-8">
            <Link
              to={`/obrigado/${order.orderId}`}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border-2 border-pk-red bg-pk-white p-4 text-left text-pk-ink"
            >
              <span>
                <b className="text-pk-red">Ainda dá tempo: Contagem Regressiva 🎄</b>
                <br />
                <span className="text-sm text-pk-muted">Veja a surpresa para {childName}</span>
              </span>
              <span aria-hidden="true" className="text-xl text-pk-red">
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
