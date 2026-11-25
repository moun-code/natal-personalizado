import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { LoaderCircle, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getSiteConfig } from "@/config/siteConfig";

export interface SampleVideoPlayerHandle {
  play: () => void;
}

function isSaveDataEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!conn?.saveData;
}

export const SampleVideoPlayer = forwardRef<
  SampleVideoPlayerHandle,
  { facade?: boolean; country?: string }
>(function SampleVideoPlayer(_props, ref) {
  const cfg = getSiteConfig();
  const [started, setStarted] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Pré-aquece o vídeo assim que o usuário se aproxima na rolagem (antes mesmo de clicar em Play)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || nearViewport) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNearViewport(true);
          obs.disconnect();
        }
      },
      { rootMargin: "700px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [nearViewport]);

  const startPlayback = () => {
    setNearViewport(true);
    setStarted(true);
    requestAnimationFrame(() => {
      const v = videoRef.current;
      if (!v) return;
      v.muted = false;
      v.play().catch(() => {
        v.muted = true;
        v.play().catch(() => {});
      });
    });
  };

  useImperativeHandle(ref, () => ({ play: startPlayback }));

  return (
    <div
      ref={containerRef}
      className="vturb-frame relative w-full overflow-hidden rounded-lg bg-player-black"
    >
      {nearViewport || started ? (
        <video
          ref={videoRef}
          src={cfg.media.sampleVideo}
          poster={cfg.media.samplePoster}
          preload={started ? "auto" : isSaveDataEnabled() ? "metadata" : "auto"}
          controls={started}
          playsInline
          onWaiting={() => {
            if (started) setBuffering(true);
          }}
          onPlaying={() => setBuffering(false)}
          onCanPlay={() => setBuffering(false)}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-150 ${
            started ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      ) : null}

      {started && buffering ? (
        <div
          role="status"
          aria-label="Carregando vídeo"
          className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-night-deep/35"
        >
          <LoaderCircle className="size-10 text-gold motion-safe:animate-spin" />
        </div>
      ) : null}

      {!started ? (
        <div className="absolute inset-0 z-10 bg-pine-deep">
          <img
            src={cfg.media.sampleFacadeImage}
            alt="Vídeo de exemplo do Papai Noel"
            width={854}
            height={480}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <Button
            variant="ghost"
            type="button"
            onClick={startPlayback}
            aria-label="Assistir ao vídeo de exemplo"
            className="absolute inset-0 grid h-full min-h-11 w-full place-items-center bg-night-deep/15 p-5 text-center text-snow transition-colors hover:bg-night-deep/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-gold"
          >
            <span className="flex flex-col items-center gap-3">
              <span className="grid size-16 place-items-center rounded-full border-2 border-gold bg-night-deep/85 text-gold shadow-frame">
                <Play className="ml-1 size-8" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-night-deep/85 px-4 py-2 text-base font-semibold">
                Assistir ao vídeo de exemplo
              </span>
            </span>
          </Button>
        </div>
      ) : null}
    </div>
  );
});
