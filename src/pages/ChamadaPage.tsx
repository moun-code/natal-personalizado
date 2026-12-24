import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, LoaderCircle, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { NatalTimer } from "@/components/ChristmasCountdown";
import { Button } from "@/components/ui/Button";
import {
  ChamadaCaptionLine,
  formatCurrencyBRL,
  getSiteConfig,
  saveSiteConfig,
} from "@/config/siteConfig";
import { NorthPoleWaxSeal } from "@/components/ScrollLetter";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { ChamadaTestimonials } from "@/components/ChamadaTestimonials";
import { useMotionProfile } from "@/components/Snowfall";
import {
  generateSantaLetter,
  getGreetingPrefix,
  stripDuplicateGreeting,
} from "@/lib/letterGenerator";
import {
  ChildGender,
  computeOrderTotal,
  createOrder,
  formatPhoneMask,
  getOrderOrDefault,
  isValidWhatsappPhone,
  OrderRecord,
} from "@/lib/orderStore";
import { buildCaktoCheckoutUrl, syncOrderToCloud } from "@/lib/orderSync";
import { EscolhaTela, GradeOpcoes } from "@/components/EscolhaTela";
import {
  COMBINADOS,
  COMBINADOS_MAX,
  CONQUISTAS,
  CONQUISTAS_MAX,
  CONQUISTAS_VISIVEIS,
  GRUPOS_PRESENTE,
  IDADES,
  IDADE_MAIS_DE_12,
  PRESENTES,
  PRESENTE_SURPRESA,
  REMETENTES,
  listaEmTexto,
  minuscula,
  type Selecoes,
} from "@/config/opcoes";
import { trackChamadaStep, trackTela, trackFunnelEvent, trackInitiateCheckout, trackLead, trackViewContent } from "@/lib/tracking";
import { playQuizSound } from "@/lib/soundEffects";
import { MSG_VARIOS_NOMES, variosNomes } from "@/lib/nomes";

type StepId =
  | "c01"
  | "c01b"
  | "name"
  | "age"
  | "belief"
  | "gift"
  | "praise"
  | "sender"
  | "combos"
  | "contact"
  | "writing"
  | "seal"
  | "sleigh"
  | "envelope"
  | "letter";

// Passos que viram tela de escolha (só opções) depois que o vídeo do Papai Noel congela.
const ESCOLHA_STEPS: StepId[] = ["age", "gift", "praise", "sender", "combos"];
const TOTAL_PASSOS = 7; // nome, idade, acredita, presente, conquista, quem manda, combinados

const FALLBACK_CAPTIONS: Record<string, { text: string }> = {
  C01: {
    text: "Ho, ho, ho! Olha só quem veio me visitar! Que bom ter você aqui... Me conta uma coisa: você está preparando uma surpresa para alguém especial?",
  },
  C01B: {
    text: "Ho, ho, ho! Então vamos fazer assim: você me conta um pouquinho sobre essa criança... e eu gravo um vídeo chamando ela pelo nome, com uma mensagem cheia de carinho. Já imaginou a carinha dela?",
  },
  C02: {
    text: "Então vamos começar! Qual é o nome dessa criança tão especial?",
  },
  C03: {
    text: "Que nome lindo! E quantos aninhos ela tem?",
  },
  C04: {
    text: "E me conta um segredo... essa criança ainda acredita na magia do Natal?",
  },
  C04B: {
    text: "Ho, ho... então chegou a hora certa! Uma mensagem minha vai fazer essa magia voltar a brilhar.",
  },
  C05: {
    text: "Agora a parte mais importante... o que essa criança pediu de presente este ano?",
  },
  C06: {
    text: "E o que ela fez de bonito este ano? Pode me contar, eu adoro saber dessas coisas!",
  },
  C07: {
    text: "Quer que eu diga alguma coisa especial? Um recadinho seu, que eu entrego com todo carinho.",
  },
  C10: {
    text: "Pronto! Já sei tudo o que preciso... Então deixa eu escrever essa carta agora mesmo!",
  },
  C14: {
    text: "Gostou da carta? Agora falta a parte mais mágica: eu gravar o vídeo, chamando ela pelo nome e lendo essa carta, olhando nos olhos dela. Isso sim é magia de Natal!",
  },
};

function findActiveLine(lines: ChamadaCaptionLine[], t: number): ChamadaCaptionLine | null {
  return lines.find((l) => t >= l.a - 0.05 && t < l.b) ?? null;
}

function isWordActive(word: [number, number, string], t: number): boolean {
  return t >= word[0] - 0.03 && t < word[1] + 0.08;
}

function getRevealTime(lines?: ChamadaCaptionLine[], leadSec = 1.8): number | null {
  const last = lines?.[lines.length - 1];
  return last ? Math.max(0, last.b - leadSec) : null;
}

function pickProportionalChunk(chunks: string[], progress: number): string {
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  let acc = 0;
  for (const c of chunks) {
    acc += c.length;
    if (progress * totalLen < acc) return c;
  }
  return chunks[chunks.length - 1] ?? "";
}

function unlockVideos(els: Array<HTMLVideoElement | null | undefined>) {
  for (const v of els) {
    if (!v || v.ended || !v.paused) continue;
    v.muted = true;
    v.dataset.unlock = "1";
    try {
      const p = v.play();
      v.pause();
      p?.catch(() => {});
    } catch {
      v.pause();
    }
    setTimeout(() => {
      delete v.dataset.unlock;
    }, 500);
  }
}

interface NetConnectionInfo {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

function detectSlowNetwork(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: NetConnectionInfo }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (conn.effectiveType && ["slow-2g", "2g", "3g"].includes(conn.effectiveType)) return true;
  if (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 2.2) return true;
  return false;
}

function getBufferedLeadSeconds(v: HTMLVideoElement | null): number {
  if (!v || !v.buffered || v.buffered.length === 0) return 0;
  const t = v.currentTime || 0;
  for (let i = 0; i < v.buffered.length; i++) {
    const start = v.buffered.start(i);
    const end = v.buffered.end(i);
    if (t >= start - 0.25 && t <= end + 0.25) {
      return Math.max(0, end - t);
    }
  }
  return 0;
}

function waitForReady(v: HTMLVideoElement, timeoutMs = 3500): Promise<void> {
  try {
    v.currentTime = 0;
  } catch {}
  if (v.readyState >= 3) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    let timer: number;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      v.removeEventListener("canplay", done);
      v.removeEventListener("canplaythrough", done);
      v.removeEventListener("error", done);
      resolve();
    };
    timer = window.setTimeout(done, timeoutMs);
    v.addEventListener("canplay", done, { once: true });
    v.addEventListener("canplaythrough", done, { once: true });
    v.addEventListener("error", done, { once: true });
  });
}

function vibrate(ms: number) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

function EnvelopeScene({
  name,
  image,
  onOpen,
}: {
  name: string;
  image?: string;
  onOpen: () => void;
}) {
  const motion = useMotionProfile();
  const [opening, setOpening] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const openedRef = useRef(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShowHint(true), 4000);
    const t2 = setTimeout(() => vibrate(30), motion.reduced ? 0 : 1400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [motion.reduced]);

  useEffect(() => {
    if (!motion.ready || motion.reduced || motion.lowPower) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const goldColor = getComputedStyle(canvas).getPropertyValue("--caption-gold").trim() || "#ffd34d";
    const start = performance.now();
    let raf = 0;
    const particles = Array.from({ length: 50 }, (_, idx) => ({
      offset: idx * 22,
      x: Math.random() * 40 - 20,
      y: Math.random() * 40 - 20,
    }));

    const draw = () => {
      const elapsed = performance.now() - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        const age = elapsed - p.offset;
        if (age < 0 || age > 800) continue;
        const t = Math.min(1, p.offset / 1400);
        const angle = t * Math.PI * 3;
        const cx = canvas.width / 2 + Math.sin(angle) * 80 * (1 - t);
        const cy = canvas.height * (0.12 + 0.38 * t);
        ctx.globalAlpha = 1 - age / 800;
        ctx.fillStyle = goldColor;
        ctx.beginPath();
        ctx.arc(cx + p.x + age * 0.015, cy + p.y + age * 0.04, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (elapsed < 2200) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [motion.ready, motion.reduced, motion.lowPower]);

  const finishOpen = () => {
    if (!openedRef.current) {
      openedRef.current = true;
      onOpen();
    }
  };

  const handleClick = () => {
    if (opening) return;
    setOpening(true);
    playQuizSound("festa");
    vibrate(60);
    setTimeout(finishOpen, motion.reduced ? 150 : 1000);
    setTimeout(finishOpen, 2500);
  };

  return (
    <div className={`chamada-envelope-scene ${opening ? "is-opening" : ""} ${motion.reduced ? "is-reduced" : ""}`}>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
      <div className="chamada-envelope-arrival">
        <div className="chamada-envelope-float">
          <Button
            variant="ghost"
            aria-label={`Abrir a carta para ${name}`}
            onClick={handleClick}
            disabled={opening}
            className="chamada-envelope-photo"
          >
            <span aria-hidden="true" className="chamada-envelope-halo" />
            {image && !imgErr ? (
              <img
                src={image}
                onError={() => setImgErr(true)}
                alt="Envelope vintage do Polo Norte"
                className="chamada-envelope-image"
              />
            ) : (
              <span className="chamada-envelope-fallback" aria-hidden="true">
                <span className="chamada-envelope-star">★</span>
                <span className="chamada-envelope-stamp">🎄</span>
                <span className="chamada-envelope-wax">❄</span>
              </span>
            )}
            <span aria-hidden="true" className="chamada-envelope-hand">
              👆
            </span>
            {opening ? (
              <>
                <span className="chamada-envelope-flash" />
                {Array.from({ length: 8 }, (_, idx) => (
                  <span key={`spark-${idx}`} className={`chamada-opening-spark spark-${idx}`} />
                ))}
                {[0, 1, 2].map((idx) => (
                  <span key={idx} className={`chamada-wax-fragment fragment-${idx}`} />
                ))}
                <span className="chamada-emerging-letter" />
              </>
            ) : null}
          </Button>
        </div>
      </div>
      {showHint && !opening ? <p className="chamada-envelope-hint">Toque no lacre para abrir</p> : null}
    </div>
  );
}

function SoundButton({
  muted,
  needsTap,
  onClick,
}: {
  muted: boolean;
  needsTap: boolean;
  onClick: () => void;
}) {
  const label = needsTap ? "Toque para ouvir" : muted ? "Ligar o som" : "Desligar o som";
  return (
    <Button
      variant="ghost"
      size="icon"
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="fixed right-3 top-[max(env(safe-area-inset-top),0.5rem)] z-50 grid size-11 place-items-center rounded-full border border-white/20 bg-night-deep/80 text-snow shadow-md backdrop-blur-xs hover:bg-night-deep hover:text-snow"
    >
      {muted || needsTap ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
    </Button>
  );
}

function TapSoundHint({ muted }: { muted: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return null;
  return (
    <>
      <span
        aria-hidden="true"
        className="chamada-sound-ring pointer-events-none fixed right-3 top-[max(env(safe-area-inset-top),0.5rem)] z-40 size-12 rounded-full"
      />
      {muted ? null : (
        <p
          role="status"
          className="chamada-tap-hint pointer-events-none absolute inset-x-0 top-[38%] z-20 text-center"
        >
          Ouça o Papai Noel 🎅
        </p>
      )}
    </>
  );
}

function LiveCaptions({
  captions,
  vids,
  activeIdxRef,
  bubbleRef,
  panelRef,
}: {
  captions: Record<string, ChamadaCaptionLine[]>;
  vids: [React.RefObject<HTMLVideoElement | null>, React.RefObject<HTMLVideoElement | null>];
  activeIdxRef: React.MutableRefObject<number>;
  bubbleRef: React.RefObject<HTMLVideoElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [captionState, setCaptionState] = useState<{
    line: ChamadaCaptionLine | null;
    word: number;
    text: string | null;
    above: number | null;
  } | null>(null);

  useEffect(() => {
    let prevKey = "";
    const timer = window.setInterval(() => {
      const bubble = bubbleRef.current;
      const bubblePlaying = !!(bubble && !bubble.paused);
      const vid = bubblePlaying ? bubble : vids[activeIdxRef.current]?.current;
      const slot = bubblePlaying ? "C14" : vid?.dataset.slot;
      let next: typeof captionState = null;

      if (vid && slot && !vid.paused) {
        const panel = panelRef.current;
        const above = panel ? Math.round(window.innerHeight - panel.getBoundingClientRect().top + 12) : null;
        const curTime = vid.currentTime;
        const slotLines = captions[slot];
        if (slotLines) {
          const line = findActiveLine(slotLines, curTime);
          if (line) {
            next = {
              line,
              word: line.w.findIndex((w) => isWordActive(w, curTime)),
              text: null,
              above,
            };
          }
        } else {
          const fb = FALLBACK_CAPTIONS[slot];
          if (fb && vid.duration) {
            const chunks = fb.text.split(/\s+/).reduce<string[]>((arr, word, idx) => {
              if (idx % 4 === 0) arr.push(word);
              else arr[arr.length - 1] += ` ${word}`;
              return arr;
            }, []);
            next = {
              line: null,
              word: -1,
              text: pickProportionalChunk(chunks, curTime / vid.duration),
              above,
            };
          }
        }
      }

      const key = next ? `${slot}|${next.line?.a ?? next.text}|${next.word}|${next.above}` : "";
      if (key !== prevKey) {
        prevKey = key;
        setCaptionState(next);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [captions, vids, activeIdxRef, bubbleRef, panelRef]);

  if (!captionState) return null;

  return (
    <p
      aria-live="off"
      style={{
        bottom: 0,
        transform: `translateY(${captionState.above === null ? "-30dvh" : `-${captionState.above}px`})`,
      }}
      className="chamada-caption pointer-events-none fixed z-20 text-center"
    >
      <span key={captionState.line?.a ?? captionState.text} className="chamada-caption-line">
        {captionState.line
          ? captionState.line.w.map((w, idx) => (
              <span key={`${w[0]}-${idx}`} className={idx === captionState.word ? "is-on" : undefined}>
                {w[2]}
              </span>
            ))
          : captionState.text}
      </span>
    </p>
  );
}

export function ChamadaPage() {
  const navigate = useNavigate();
  const cfg = getSiteConfig();

  useEffect(() => {
    const url = new URL(window.location.href);
    const mode = url.searchParams.get("forcar_checkout");
    if (mode === "cakto" || mode === "mp") {
      saveSiteConfig({ checkoutVariant: mode === "cakto" ? "B_cakto" : "A_antigo" });
      url.searchParams.delete("forcar_checkout");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const [media, setMedia] = useState<{
    clips: Record<string, string>;
    lite: Record<string, string>;
    captions: Record<string, ChamadaCaptionLine[]>;
    poster: string;
  }>(() => ({
    clips: { ...cfg.media.clips, envelope: cfg.media.envelope, ambiente: cfg.media.ambienteAudio },
    lite: { ...cfg.media.lite },
    captions: {},
    poster: cfg.media.poster,
  }));

  const mediaRef = useRef(media);
  mediaRef.current = media;

  const [showPoster, setShowPoster] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadCaptionsAndMedia = async () => {
    setLoadFailed(false);
    try {
      const res = await fetch("/data/chamada-media-pt.json");
      if (res.ok) {
        const json = await res.json();
        const latestCfg = getSiteConfig();
        setMedia((prev) => ({
          clips: {
            ...json.clips,
            ...latestCfg.media.clips,
            envelope: latestCfg.media.envelope || json.clips?.envelope,
            ambiente: latestCfg.media.ambienteAudio || json.clips?.ambiente || "",
          },
          lite: { ...json.lite, ...latestCfg.media.lite },
          captions: json.captions || prev.captions,
          poster: latestCfg.media.poster || json.poster || prev.poster,
        }));
      }
    } catch {
      // Fallback captions will still work seamlessly
    }
  };

  useEffect(() => {
    void loadCaptionsAndMedia();
  }, []);

  const videoRefs: [React.RefObject<HTMLVideoElement | null>, React.RefObject<HTMLVideoElement | null>] = [
    useRef<HTMLVideoElement | null>(null),
    useRef<HTMLVideoElement | null>(null),
  ];
  const activeVideoIdxRef = useRef(0);
  const [visibleVideoIdx, setVisibleVideoIdx] = useState(0);

  const queryStep = (typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("step") as StepId | null) : null);

  const [step, setStep] = useState<StepId>(() => queryStep || "c01");
  const [panelVisible, setPanelVisible] = useState(() => !!(queryStep && queryStep !== "c01"));
  const [muted, setMuted] = useState(true);
  const mutedRef = useRef(true);
  const soundActivatedRef = useRef(false);
  const autoplayStartedRef = useRef(false);
  const [showInitialSoundPrompt, setShowInitialSoundPrompt] = useState(() => !queryStep);
  const [buffering, setBuffering] = useState(false);
  const [tapHintKey, setTapHintKey] = useState(0);
  const [needsTapToUnmute, setNeedsTapToUnmute] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const resumeBlockedRef = useRef<(() => void) | null>(null);

  const [form, setForm] = useState(() => ({
    name: queryStep ? "Helena" : "",
    childGender: (queryStep ? "Menina" : "") as ChildGender | "",
    age: queryStep ? "6" : "",
    idadeCod: queryStep ? "6" : "",
    presenteCod: queryStep ? "boneca" : "",
    conquistaCods: (queryStep ? ["ler"] : []) as string[],
    remetenteCod: queryStep ? "mamae" : "",
    combinadoCods: [] as string[],
    beliefIndex: 0,
    gift: queryStep ? "Boneca" : "",
    praise: queryStep ? "Aprendeu a ler e cuidou do irmãozinho" : "",
    childLetter: "",
    noteSender: queryStep ? "Mamãe" : "",
    note: "",
    customerName: queryStep ? "Camila Silva" : "",
    relationship: queryStep ? "Mamãe" : "",
    email: queryStep ? "camila@exemplo.com" : "",
    email2: "",
    phone: queryStep ? "(11) 99999-9999" : "",
    consent: true,
  }));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [abaPresente, setAbaPresente] = useState<string>(GRUPOS_PRESENTE[0]);
  const [maisConquistas, setMaisConquistas] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const [generatedLetter, setGeneratedLetter] = useState<string | null>(() =>
    queryStep === "letter"
      ? `Querida Helena,
Aqui do Polo Norte, separei um tempinho só para você...
As luzes da minha oficina brilharam mais forte hoje quando os duendes trouxeram o grande Livro Dourado até a minha mesa. Eu coloquei meus óculos, tomei um gole de chocolate quente e abri bem na página com o seu nome, Helena!
Meu coração ficou quentinho aqui no meio da neve quando descobri que neste ano você aprendeu a ler e cuidou com muito carinho do seu irmãozinho. Que coisa linda!
Eu já anotei o seu pedido especial: a sua tão sonhada Bicicleta rosa. Os duendes já estão separando as melhores peças para aprontar tudo a tempo do Natal!
Continue sendo essa menina doce, cheia de imaginação e amor no coração.
Com todo o meu carinho natalino,
Papai Noel 🎅`
      : null
  );
  const [earlyDraft, setEarlyDraft] = useState("");
  const [typedChars, setTypedChars] = useState(0);
  const [writingStatus, setWritingStatus] = useState<"waiting" | "timeout" | null>(null);
  const createdOrderRef = useRef<OrderRecord | null>(queryStep === "letter" ? getOrderOrDefault("demo-order", false) : null);
  const [orderTotal, setOrderTotal] = useState<number>(cfg.prices.video);
  const [submittingCta, setSubmittingCta] = useState(false);

  const [playC14Bubble, setPlayC14Bubble] = useState(false);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [letterTapHint, setLetterTapHint] = useState<"off" | "on" | "done">("off");

  const bubbleVideoRef = useRef<HTMLVideoElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const letterArticleRef = useRef<HTMLElement | null>(null);
  const offerCardRef = useRef<HTMLDivElement | null>(null);
  const writingBoxRef = useRef<HTMLDivElement | null>(null);
  const typingCursorRef = useRef<HTMLSpanElement | null>(null);
  const userScrolledWritingRef = useRef(false);
  const writingDoneAtRef = useRef<number | null>(null);
  const [writingFinished, setWritingFinished] = useState(false);
  const trackedStepsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (trackedStepsRef.current.has(step)) return;
    trackedStepsRef.current.add(step);
    trackChamadaStep(step);
    if (!queryStep) trackTela(step); // ?step= é teste de tela, não conta
    if (step === "letter") {
      trackViewContent({
        content_name: "Carta + Oferta Vídeo do Papai Noel",
        value: orderTotal,
        currency: "BRL",
        order_id: createdOrderRef.current?.orderId,
      });
    }
  }, [step, orderTotal]);

  const firstName = form.name.trim().split(/\s+/)[0] ?? "";

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setKeyboardOffset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
    return () => {
      vv.removeEventListener("resize", onResize);
      vv.removeEventListener("scroll", onResize);
    };
  }, []);

  // Preload blobs sequentially (concurrency = 1) yielding bandwidth to the currently playing video
  const blobMapRef = useRef<Map<string, string>>(new Map());
  const preloadQueueRef = useRef<string[]>([]);
  const preloadRunningRef = useRef(false);
  const preferLiteRef = useRef<boolean>(detectSlowNetwork());
  const playedSlotsRef = useRef<Set<string>>(new Set());
  const playSeqRef = useRef(0);
  const currentPlayingElRef = useRef<HTMLVideoElement | null>(null);

  const resolveRawSlotUrl = (slot: string): string | undefined => {
    if (preferLiteRef.current && mediaRef.current.lite[slot]) {
      return mediaRef.current.lite[slot];
    }
    return mediaRef.current.clips[slot];
  };

  const getClipUrl = (slot: string): string | undefined => {
    return blobMapRef.current.get(slot) ?? resolveRawSlotUrl(slot);
  };

  const pumpPreloadQueue = () => {
    if (preloadRunningRef.current) return;
    const nextSlot = preloadQueueRef.current.find(
      (s) => !blobMapRef.current.has(s) && !!resolveRawSlotUrl(s)
    );
    if (!nextSlot) {
      preloadQueueRef.current = [];
      return;
    }

    // Dá 100% da banda para o vídeo ativo se ele ainda não tiver >= 2.5s de folga no buffer
    const activeVid = videoRefs[activeVideoIdxRef.current]?.current ?? null;
    if (
      activeVid &&
      !activeVid.paused &&
      !activeVid.ended &&
      activeVid.readyState < 4 &&
      getBufferedLeadSeconds(activeVid) < 2.5
    ) {
      window.setTimeout(pumpPreloadQueue, 350);
      return;
    }

    preloadQueueRef.current = preloadQueueRef.current.filter((s) => s !== nextSlot);
    const url = resolveRawSlotUrl(nextSlot);
    if (!url) {
      pumpPreloadQueue();
      return;
    }

    preloadRunningRef.current = true;
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        blobMapRef.current.set(nextSlot, URL.createObjectURL(blob));
      })
      .catch(() => {})
      .finally(() => {
        preloadRunningRef.current = false;
        window.setTimeout(pumpPreloadQueue, 60);
      });
  };

  const preloadSlots = (slots: string[], highPriority = false) => {
    const incoming = slots.filter((s) => s && !blobMapRef.current.has(s));
    if (!incoming.length) return;
    if (highPriority) {
      const rest = preloadQueueRef.current.filter((s) => !incoming.includes(s));
      preloadQueueRef.current = [...incoming, ...rest];
    } else {
      for (const s of incoming) {
        if (!preloadQueueRef.current.includes(s)) preloadQueueRef.current.push(s);
      }
    }
    pumpPreloadQueue();
  };

  // Aproveita o tempo em que o usuário está lendo botões ou digitando para pré-carregar os próximos clipes
  useEffect(() => {
    if (!panelVisible) return;
    const upcomingByStep: Partial<Record<StepId, string[]>> = {
      c01: ["C01B", "C02", "C03"],
      c01b: ["C02", "C03", "C04"],
      name: ["C03", "C04", "C05"],
      age: ["C04", "C04B", "C05", "C06"],
      belief: ["C05", "C04B", "C06", "C07"],
      gift: ["C06", "C07", "C10"],
      praise: ["C07", "C10", "C11"],
      sender: ["C10", "C11", "C12"],
      combos: ["C10", "C11", "C12"],
      contact: ["C10", "C11", "C12", "C13", "C14"],
    };
    const nextList = upcomingByStep[step];
    if (nextList) preloadSlots(nextList, true);
  }, [panelVisible, step]);

  useEffect(
    () => () => {
      preloadQueueRef.current = [];
      for (const u of blobMapRef.current.values()) URL.revokeObjectURL(u);
    },
    []
  );

  const stageNextVideo = (slot: string) => {
    const blobUrl = getClipUrl(slot);
    const standby = videoRefs[1 - activeVideoIdxRef.current]?.current;
    if (blobUrl && standby) {
      standby.pause();
      if (standby.dataset.slot !== slot || standby.src !== blobUrl) {
        standby.dataset.slot = slot;
        standby.preload = "auto";
        standby.src = blobUrl;
        standby.load();
      }
    }
  };

  const captureFrameAsPoster = (from: HTMLVideoElement, to: HTMLVideoElement) => {
    try {
      if (!from.videoWidth) return;
      const c = document.createElement("canvas");
      c.width = from.videoWidth;
      c.height = from.videoHeight;
      c.getContext("2d")?.drawImage(from, 0, 0);
      to.poster = c.toDataURL("image/jpeg", 0.7);
    } catch {}
  };

  const playClip = (
    slot: string,
    opts: { silent?: boolean; next?: string[]; onReveal?: () => void; revealOnEnd?: boolean } = {}
  ): Promise<void> => {
    const src = getClipUrl(slot);
    if (!src || playedSlotsRef.current.has(slot)) {
      opts.onReveal?.();
      return Promise.resolve();
    }
    playedSlotsRef.current.add(slot);

    const seq = ++playSeqRef.current;
    const curVid = videoRefs[activeVideoIdxRef.current]?.current;
    if (!curVid) {
      opts.onReveal?.();
      return Promise.resolve();
    }
    curVid.pause();

    let targetVid = curVid;
    if (curVid.dataset.slot !== slot || !curVid.paused || curVid.ended) {
      const altVid = videoRefs[1 - activeVideoIdxRef.current]?.current;
      if (altVid) {
        targetVid = altVid;
        if (
          targetVid.dataset.slot !== slot ||
          (blobMapRef.current.has(slot) && !targetVid.src.startsWith("blob:"))
        ) {
          captureFrameAsPoster(curVid, targetVid);
          targetVid.dataset.slot = slot;
          targetVid.src = src;
          targetVid.load();
        }
      }
    }

    targetVid.loop = false;
    targetVid.muted = !!opts.silent || mutedRef.current;
    const targetIdx = targetVid === videoRefs[0].current ? 0 : 1;
    const revealAt = opts.onReveal && !opts.revealOnEnd ? getRevealTime(mediaRef.current.captions[slot]) : null;
    let revealed = false;
    const triggerReveal = () => {
      if (!revealed && seq === playSeqRef.current) {
        revealed = true;
        opts.onReveal?.();
      }
    };

    return new Promise((resolve) => {
      let finished = false;
      let switchedVisible = false;
      let watchInterval = 0;
      let stallTimer = 0;

      const markVisible = () => {
        if (switchedVisible || seq !== playSeqRef.current) return;
        switchedVisible = true;
        activeVideoIdxRef.current = targetIdx;
        setVisibleVideoIdx(targetIdx);
        setShowPoster(false);
        setBuffering(false);
        if (opts.next?.[0]) preloadSlots([opts.next[0]]);
        const other = videoRefs[1 - targetIdx]?.current;
        setTimeout(() => {
          if (activeVideoIdxRef.current === targetIdx) {
            other?.pause();
            if (opts.next?.[0]) stageNextVideo(opts.next[0]);
          }
        }, 250);

        let lastTime = targetVid.currentTime;
        let lastProgressAt = Date.now();
        watchInterval = window.setInterval(() => {
          if (finished || seq !== playSeqRef.current) {
            window.clearInterval(watchInterval);
            return;
          }
          const curT = targetVid.currentTime;
          if (Math.abs(curT - lastTime) > 0.02) {
            lastTime = curT;
            lastProgressAt = Date.now();
          }
          const dur = Number.isFinite(targetVid.duration) && targetVid.duration > 0 ? targetVid.duration : 0;
          if (targetVid.ended || (dur > 0 && curT >= dur - 0.04)) {
            targetVid.pause();
            finish();
            return;
          }
          // Escape de segurança apenas se o vídeo ficar completamente travado sem avançar por >12s
          if (Date.now() - lastProgressAt >= 12000) {
            preferLiteRef.current = true;
            targetVid.pause();
            finish();
          }
        }, 400);
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        if (watchInterval) window.clearInterval(watchInterval);
        if (stallTimer) window.clearTimeout(stallTimer);
        if (resumeBlockedRef.current) {
          resumeBlockedRef.current = null;
          setAutoplayBlocked(false);
        }
        if (currentPlayingElRef.current === targetVid) currentPlayingElRef.current = null;
        targetVid.onplaying = null;
        targetVid.ontimeupdate = null;
        targetVid.onended = null;
        targetVid.onerror = null;
        targetVid.onwaiting = null;
        setBuffering(false);
        if (opts.next) preloadSlots(opts.next, true);
        triggerReveal();
        resolve();
      };

      targetVid.onwaiting = () => {
        if (!finished && switchedVisible && !stallTimer) {
          stallTimer = window.setTimeout(() => {
            if (!finished && seq === playSeqRef.current) {
              preferLiteRef.current = true;
              setBuffering(true);
            }
          }, 900);
        }
      };

      targetVid.onplaying = () => {
        if (stallTimer) {
          window.clearTimeout(stallTimer);
          stallTimer = 0;
        }
        setBuffering(false);
        markVisible();
      };

      targetVid.ontimeupdate = () => {
        if (targetVid.currentTime > 0.05) {
          markVisible();
          if (stallTimer) {
            window.clearTimeout(stallTimer);
            stallTimer = 0;
            setBuffering(false);
          }
        }
        if (revealAt !== null && targetVid.currentTime >= revealAt) {
          triggerReveal();
        }
        if (targetVid.ended || (targetVid.duration > 0 && targetVid.currentTime >= targetVid.duration - 0.04)) {
          targetVid.pause();
          finish();
        }
      };

      targetVid.onended = () => {
        targetVid.pause();
        finish();
      };

      targetVid.onerror = () => {
        targetVid.pause();
        finish();
      };

      const attemptPlay = (forceMuted: boolean) => {
        if (finished || seq !== playSeqRef.current) return;
        const wasUnmuted = !targetVid.muted;
        if (forceMuted) targetVid.muted = true;
        currentPlayingElRef.current = targetVid;
        let p: Promise<void>;
        try {
          p = targetVid.play();
        } catch {
          p = Promise.reject(new Error("Playback rejected"));
        }
        p.catch((err) => {
          if (finished || seq !== playSeqRef.current) return;
          if (!forceMuted) {
            if (wasUnmuted) setNeedsTapToUnmute(true);
            attemptPlay(true);
          } else if (err?.name === "NotAllowedError" || targetVid.readyState >= 2) {
            resumeBlockedRef.current = () => {
              resumeBlockedRef.current = null;
              setAutoplayBlocked(false);
              targetVid.play().catch(() => finish());
            };
            setAutoplayBlocked(true);
          } else {
            finish();
          }
        });
      };

      waitForReady(targetVid).then(() => attemptPlay(false));
    });
  };

  // Start C01 automatically on mount
  useEffect(() => {
    if (autoplayStartedRef.current || !media.clips.C01) return;
    autoplayStartedRef.current = true;
    const v0 = videoRefs[0].current;
    if (v0) {
      v0.preload = "auto";
      v0.dataset.slot = "C01";
      if (v0.getAttribute("src") !== media.clips.C01) {
        v0.src = media.clips.C01;
      }
    }
    void playClip("C01", {
      silent: !soundActivatedRef.current,
      next: ["C01B", "C02"],
      onReveal: () => setPanelVisible(true),
    });
  }, [media.clips.C01]);

  const activateInitialSound = () => {
    if (soundActivatedRef.current) return;
    unlockVideos([videoRefs[1 - activeVideoIdxRef.current]?.current]);
    soundActivatedRef.current = true;
    mutedRef.current = false;
    setMuted(false);
    setShowInitialSoundPrompt(false);
    setNeedsTapToUnmute(false);
    const cur = videoRefs[activeVideoIdxRef.current]?.current;
    if (cur) cur.muted = false;
    resumeBlockedRef.current?.();
  };

  const handleUnmuteTap = () => {
    unlockVideos([videoRefs[1 - activeVideoIdxRef.current]?.current]);
    setNeedsTapToUnmute(false);
    mutedRef.current = false;
    setMuted(false);
    resumeBlockedRef.current?.();
    const b = bubbleVideoRef.current;
    if (b) {
      b.muted = false;
      if (b.paused && !b.ended) b.play().catch(() => setNeedsTapToUnmute(true));
    }
    const cur = currentPlayingElRef.current ?? videoRefs[activeVideoIdxRef.current]?.current;
    if (cur) {
      cur.muted = false;
      if (cur.paused && !cur.ended) cur.play().catch(() => setNeedsTapToUnmute(true));
    }
  };

  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    const cur = videoRefs[activeVideoIdxRef.current]?.current;
    if (cur) cur.muted = next;
    if (bubbleVideoRef.current) bubbleVideoRef.current.muted = next;
  };

  const advanceWithClip = async (slot: string, nextStep: StepId, preloadNext: string[] = [], revealOnEnd = false) => {
    setPanelVisible(false);
    setStep(nextStep);
    await playClip(slot, {
      next: preloadNext,
      onReveal: () => setPanelVisible(true),
      revealOnEnd,
    });
  };

  // Interactive step handlers
  const handleStepC01 = async () => {
    setPanelVisible(false);
    setStep("c01b");
    await playClip("C01B", {
      next: ["C02"],
      onReveal: () => setPanelVisible(true),
    });
  };

  const handleStepName = async () => {
    if (form.name.trim().length < 2) {
      setErrorMsg("Escreva o nome da criança.");
      return;
    }
    if (variosNomes(form.name)) {
      setErrorMsg(MSG_VARIOS_NOMES);
      return;
    }
    if (!form.childGender) {
      setErrorMsg("Selecione o gênero da criança (Menino ou Menina).");
      return;
    }
    setErrorMsg(null);
    await advanceWithClip("C03", "age", ["C04"], true);
  };

  const handleStepAge = async () => {
    if (!form.idadeCod) return;
    setErrorMsg(null);
    await advanceWithClip("C04", "belief", ["C04B", "C05"]);
  };

  const handleStepBelief = async (idx: number) => {
    setForm((prev) => ({ ...prev, beliefIndex: idx }));
    setPanelVisible(false);
    if (idx === 2) {
      await playClip("C04B", { next: ["C05"] });
    }
    await advanceWithClip("C05", "gift", ["C06"], true);
  };

  const handleStepGift = async () => {
    if (!form.presenteCod) return;
    setErrorMsg(null);
    await advanceWithClip("C06", "praise", ["C07"], true);
  };

  const startEarlyLetterDraft = (praiseVal: string) => {
    void generateSantaLetter({
      childName: form.name.trim(),
      childAge: parseInt(form.age, 10) || 6,
      childGender: form.childGender,
      childLetter: form.childLetter.trim(),
      giftWish: form.gift.trim(),
      behaviorNote: praiseVal.trim(),
      beliefIndex: form.beliefIndex,
    }).then((txt) => setEarlyDraft(txt));
  };

  const handleStepPraise = async () => {
    if (!form.conquistaCods.length) return;
    setErrorMsg(null);
    startEarlyLetterDraft(form.praise);
    await advanceWithClip("C07", "sender", ["C10", "C11"], true);
  };

  // "Quem manda" -> combinados (ainda sem vídeo próprio do Papai Noel: a tela entra direto, sobre o quadro congelado)
  const handleStepSender = () => {
    if (!form.remetenteCod) return;
    setErrorMsg(null);
    setForm((prev) => ({ ...prev, note: "" }));
    setStep("combos");
    setPanelVisible(true);
  };

  const handleStepCombos = (skip: boolean) => {
    if (skip) setForm((prev) => ({ ...prev, combinadoCods: [] }));
    setPanelVisible(false);
    setStep("contact");
    videoRefs[activeVideoIdxRef.current]?.current?.pause();
    setPanelVisible(true);
  };

  // Escolhas -> textos que a carta e o pedido já usavam (presente, conquista, quem manda) + códigos para a montagem.
  const escolherIdade = (cod: string) => {
    setForm((prev) => ({ ...prev, idadeCod: cod, age: cod === "mais12" ? IDADE_MAIS_DE_12 : cod }));
  };
  const escolherPresente = (cod: string) => {
    const op = cod === PRESENTE_SURPRESA.codigo ? PRESENTE_SURPRESA : PRESENTES.find((o) => o.codigo === cod);
    setForm((prev) => ({
      ...prev,
      presenteCod: cod,
      gift: cod === PRESENTE_SURPRESA.codigo ? "Um presente surpresa" : (op?.rotulo ?? ""),
    }));
  };
  const escolherConquista = (cod: string) => {
    setForm((prev) => {
      let cods = prev.conquistaCods.includes(cod) ? prev.conquistaCods.filter((c) => c !== cod) : [...prev.conquistaCods, cod];
      if (cods.length > CONQUISTAS_MAX) cods = cods.slice(cods.length - CONQUISTAS_MAX);
      const rotulos = cods.map((c) => CONQUISTAS.find((o) => o.codigo === c)?.rotulo ?? "");
      return { ...prev, conquistaCods: cods, praise: listaEmTexto(rotulos.map((r, i) => (i ? minuscula(r) : r))) };
    });
  };
  const escolherRemetente = (cod: string) => {
    const rotulo = REMETENTES.find((o) => o.codigo === cod)?.rotulo ?? "";
    setForm((prev) => ({ ...prev, remetenteCod: cod, noteSender: rotulo, relationship: rotulo }));
  };
  const escolherCombinado = (cod: string) => {
    setForm((prev) => {
      let cods = prev.combinadoCods.includes(cod) ? prev.combinadoCods.filter((c) => c !== cod) : [...prev.combinadoCods, cod];
      if (cods.length > COMBINADOS_MAX) cods = cods.slice(cods.length - COMBINADOS_MAX);
      return { ...prev, combinadoCods: cods };
    });
  };
  const selecoes: Selecoes = {
    idade_cod: form.idadeCod,
    presente_cod: form.presenteCod,
    conquista_cod: form.conquistaCods,
    remetente_cod: form.remetenteCod,
    combinado_cod: form.combinadoCods,
  };
  const resumoEscolhas = (ate: StepId): string[] => {
    const r: string[] = [];
    if (firstName) r.push(`Para ${firstName}`);
    if (ate !== "age" && form.idadeCod) r.push(IDADES.find((o) => o.codigo === form.idadeCod)?.rotulo ?? "");
    if ((ate === "praise" || ate === "sender" || ate === "combos") && form.gift) r.push(`Pediu: ${form.gift}`);
    if ((ate === "sender" || ate === "combos") && form.praise) r.push(form.praise);
    if (ate === "combos" && form.noteSender) r.push(`Carta: ${form.noteSender}`);
    return r.filter(Boolean);
  };

  const c11StateRef = useRef({ done: false, deadline: null as number | null, at: 0 });
  const sealStartedRef = useRef(false);
  const skippedToLetterRef = useRef(false);

  const runSealAndSleigh = async () => {
    stageNextVideo("C12");
    setStep("seal");
    setTimeout(() => vibrate(60), 1500);
    await playClip("C12", { next: ["C13"] });
    if (!skippedToLetterRef.current) {
      setStep("sleigh");
      await playClip("C13");
      if (!skippedToLetterRef.current) {
        setStep("envelope");
      }
    }
  };

  const beginLetterGeneration = () => {
    setWritingStatus("waiting");
    void (async () => {
      try {
        const sender = (form.noteSender || form.relationship).trim();
        const letter = await generateSantaLetter({
          childName: form.name.trim(),
          childAge: parseInt(form.age, 10) || 6,
          childGender: form.childGender,
          childLetter: form.childLetter.trim(),
          giftWish: form.gift.trim(),
          behaviorNote: form.praise.trim(),
          noteSender: sender,
          note: form.note.trim(),
          beliefIndex: form.beliefIndex,
        });
        const order = await createOrder({
          childName: form.name.trim(),
          childAge: parseInt(form.age, 10) || 6,
          childGender: form.childGender,
          childLetter: form.childLetter.trim(),
          giftWish: form.gift.trim(),
          behaviorNote: form.praise.trim(),
          noteSender: sender,
          note: form.note.trim(),
          selecoes,
          beliefIndex: form.beliefIndex,
          customerName: form.customerName.trim(),
          relationship: sender,
          customerEmail: form.email.trim(),
          customerEmail2: form.email2.trim(),
          phone: form.phone,
          consent: true,
          preGeneratedLetter: letter,
          autoApprove: true,
        });
        createdOrderRef.current = order;
        setOrderTotal(computeOrderTotal(order));
        setGeneratedLetter(letter);
        setWritingStatus(null);
        void syncOrderToCloud(order);
      } catch {
        setWritingStatus("timeout");
      }
    })();
  };

  const handleStepContact = async () => {
    if (!form.childGender) {
      setErrorMsg("Selecione o gênero da criança (Menino ou Menina).");
      return;
    }
    if (form.customerName.trim().length < 2) {
      setErrorMsg("Informe seu nome.");
      return;
    }
    const sender = (form.noteSender || form.relationship).trim();
    if (sender.length < 2) {
      setErrorMsg("Informe quem manda o recado (ex.: Mamãe, Papai, Vovó Ana).");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setErrorMsg("Confira o e-mail.");
      return;
    }
    if (form.email2.trim() && !/^\S+@\S+\.\S+$/.test(form.email2.trim())) {
      setErrorMsg("Confira o e-mail alternativo ou deixe em branco.");
      return;
    }
    if (!isValidWhatsappPhone(form.phone, "+55")) {
      setErrorMsg("Informe um WhatsApp válido com DDD (ex: 11 91234-5678).");
      return;
    }
    if (!form.consent) {
      setErrorMsg("Marque a confirmação para continuar.");
      return;
    }

    setErrorMsg(null);
    setPanelVisible(false);
    trackFunnelEvent("formulario_enviado", "chamada");
    trackLead({
      content_name: "Chamada Papai Noel — Contato",
      value: orderTotal,
      currency: "BRL",
      email: form.email.trim(),
      phone: form.phone,
      name: form.customerName.trim(),
    });
    beginLetterGeneration();

    await playClip("C10", { next: ["C11"] });
    c11StateRef.current = { done: false, deadline: null, at: Date.now() };
    sealStartedRef.current = false;
    skippedToLetterRef.current = false;
    setStep("writing");
  };

  const greetingPrefix = getGreetingPrefix(form.name, form.childGender);
  const fullWritingText = generatedLetter
    ? greetingPrefix + stripDuplicateGreeting(generatedLetter)
    : greetingPrefix + (earlyDraft ? stripDuplicateGreeting(earlyDraft) : "");
  const fullWritingRef = useRef(fullWritingText);
  fullWritingRef.current = fullWritingText;
  const letterReadyRef = useRef(false);
  letterReadyRef.current = generatedLetter !== null;

  // Typewriter effect during step === "writing" + seamless dual-video crossfade loop (0s..5s) until almost finished
  useEffect(() => {
    if (step !== "writing") return;
    playSeqRef.current += 1;
    userScrolledWritingRef.current = false;
    writingDoneAtRef.current = null;
    setWritingFinished(false);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prefixLen = greetingPrefix.length;
    let pos = 0;
    let lastTick = Date.now();
    let loopReleasedAt: number | null = null;
    let crossfading = false;
    let cancelled = false;
    let resetTimer: number | null = null;

    const c11Src = getClipUrl("C11");

    const clearHandlers = (v: HTMLVideoElement | null) => {
      if (!v) return;
      v.onplaying = null;
      v.ontimeupdate = null;
      v.onended = null;
      v.onerror = null;
      v.onwaiting = null;
    };

    const prepareC11 = (v: HTMLVideoElement | null, autoPlay: boolean) => {
      if (!v || !c11Src) return;
      clearHandlers(v);
      if (v.dataset.slot !== "C11") {
        v.pause();
        v.dataset.slot = "C11";
        v.preload = "auto";
        v.src = c11Src;
        v.load();
      } else {
        try {
          if (Math.abs(v.currentTime) > 0.05) v.currentTime = 0;
        } catch {}
      }
      if (autoPlay) {
        v.muted = mutedRef.current;
        currentPlayingElRef.current = v;
        v.play()
          .then(() => {
            if (!cancelled) {
              setShowPoster(false);
              setBuffering(false);
            }
          })
          .catch(() => {
            v.muted = true;
            void v.play().catch(() => {});
          });
      } else {
        v.pause();
        v.muted = true;
      }
    };

    const initActiveIdx = activeVideoIdxRef.current;
    const initStandbyIdx = 1 - initActiveIdx;
    // Se o vídeo standby já estiver pré-carregado com C11, troca direto para ele; senão inicia no ativo
    const standbyPreloaded = videoRefs[initStandbyIdx]?.current?.dataset.slot === "C11";
    const startIdx = standbyPreloaded ? initStandbyIdx : initActiveIdx;
    const otherIdx = 1 - startIdx;

    activeVideoIdxRef.current = startIdx;
    setVisibleVideoIdx(startIdx);
    prepareC11(videoRefs[startIdx]?.current ?? null, true);
    prepareC11(videoRefs[otherIdx]?.current ?? null, false);

    const tick = () => {
      if (cancelled) return;
      const now = Date.now();
      const targetStr = fullWritingRef.current;
      const isDone = letterReadyRef.current;

      pos = reducedMotion
        ? targetStr.length
        : Math.min(targetStr.length, pos + ((now - lastTick) / 1000) * (pos < prefixLen ? 75 : 115));
      lastTick = now;
      setTypedChars(Math.floor(pos));

      const activeIdx = activeVideoIdxRef.current;
      const standbyIdx = 1 - activeIdx;
      const c11Vid = videoRefs[activeIdx]?.current ?? null;
      const standbyVid = videoRefs[standbyIdx]?.current ?? null;

      const vidDuration = c11Vid && Number.isFinite(c11Vid.duration) && c11Vid.duration > 0 ? c11Vid.duration : 10.08;
      const tailDuration = Math.max(3, vidDuration - 5);
      const remainingChars = Math.max(0, targetStr.length - pos);
      const remainingWriteSec = remainingChars / 115;

      // Libera o vídeo para ir até o fim quando a escrita da carta estiver quase acabando
      if (loopReleasedAt === null && isDone && remainingWriteSec <= tailDuration) {
        loopReleasedAt = now;
        if (!crossfading) {
          stageNextVideo("C12");
        }
      }

      // Enquanto não estiver quase acabando, faz crossfade suave de volta para 0s antes de chegar aos 5s
      if (loopReleasedAt === null) {
        if (!crossfading && standbyVid && standbyVid.dataset.slot !== "C11") {
          prepareC11(standbyVid, false);
        }
        if (c11Vid && !c11Vid.paused && c11Vid.currentTime >= 4.45 && !crossfading && standbyVid) {
          crossfading = true;
          const prevVid = c11Vid;
          try {
            if (Math.abs(standbyVid.currentTime) > 0.05) {
              standbyVid.currentTime = 0;
            }
          } catch {}
          standbyVid.muted = mutedRef.current;
          currentPlayingElRef.current = standbyVid;
          void standbyVid
            .play()
            .then(() => {
              if (cancelled) return;
              activeVideoIdxRef.current = standbyIdx;
              setVisibleVideoIdx(standbyIdx);
              resetTimer = window.setTimeout(() => {
                if (cancelled) return;
                prevVid.pause();
                try {
                  prevVid.currentTime = 0;
                } catch {}
                crossfading = false;
                if (loopReleasedAt !== null) {
                  stageNextVideo("C12");
                }
              }, 520);
            })
            .catch(() => {
              crossfading = false;
            });
        }
      }

      const typedOut = pos >= targetStr.length;
      const releaseDeadline =
        loopReleasedAt !== null ? loopReleasedAt + (vidDuration + 2) * 1000 : Number.POSITIVE_INFINITY;
      const activeEnded = !!(c11Vid && (c11Vid.ended || (vidDuration > 0 && c11Vid.currentTime >= vidDuration - 0.05)));
      if (loopReleasedAt !== null && activeEnded) {
        c11StateRef.current.done = true;
      }
      const c11Finished =
        c11StateRef.current.done || !c11Src || now >= releaseDeadline;

      if (isDone && typedOut && c11Finished && !sealStartedRef.current) {
        setTypedChars(targetStr.length);
        if (writingDoneAtRef.current === null) {
          writingDoneAtRef.current = now;
          setWritingFinished(true);
        }
        if (now - writingDoneAtRef.current >= 2000) {
          sealStartedRef.current = true;
          window.clearInterval(interval);
          void runSealAndSleigh();
        }
      }
    };

    const interval = window.setInterval(tick, 50);
    tick();
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
    };
  }, [step, greetingPrefix.length]);

  // Auto-scroll letter box to follow typing unless user scrolled manually
  useEffect(() => {
    if (step !== "writing" || userScrolledWritingRef.current) return;
    const box = writingBoxRef.current;
    const cursor = typingCursorRef.current;
    if (!box || !cursor) return;
    const targetTop = Math.max(0, cursor.offsetTop - box.clientHeight * 0.62);
    if (targetTop > box.scrollTop + 2) {
      box.scrollTop = targetTop;
    }
  }, [step, typedChars]);

  const openLetterView = () => {
    setStep("letter");
    videoRefs[activeVideoIdxRef.current]?.current?.pause();
    window.scrollTo({ top: 0 });
    if (mediaRef.current.clips.C14) {
      setPlayC14Bubble(true);
    }
  };

  const handleSkipScene = () => {
    playQuizSound("seguir");
    skippedToLetterRef.current = true;
    sealStartedRef.current = true;
    if (!generatedLetter) {
      const candidate = earlyDraft
        ? greetingPrefix + stripDuplicateGreeting(earlyDraft)
        : fullWritingText;
      if (candidate.trim().length > greetingPrefix.trim().length) {
        setGeneratedLetter(candidate);
      } else {
        beginLetterGeneration();
      }
    }
    openLetterView();
  };

  // Play floating C14 circular video bubble on letter screen
  useEffect(() => {
    const b = bubbleVideoRef.current;
    if (!playC14Bubble || !b || !media.clips.C14 || playedSlotsRef.current.has("C14")) return;
    playedSlotsRef.current.add("C14");
    b.loop = false;
    b.muted = mutedRef.current;
    b.dataset.slot = "C14";
    b.src = getClipUrl("C14") || media.clips.C14;
    b.onplaying = () => setShowStickyCta(true);
    b.onended = () => b.pause();
    waitForReady(b)
      .then(() => b.play())
      .catch(() => {
        b.muted = true;
        setNeedsTapToUnmute(true);
        b.play().catch(() => setNeedsTapToUnmute(true));
      });
  }, [playC14Bubble, media.clips.C14]);

  useEffect(() => {
    if (step !== "letter") return;
    const t = setTimeout(() => setShowStickyCta(true), 2500);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (step !== "letter") return;
    const el = offerCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackFunnelEvent("rolou_oferta", "chamada");
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [step]);

  const handleBuyCta = async () => {
    const latestCfg = getSiteConfig();
    let order = createdOrderRef.current;
    setSubmittingCta(true);
    setErrorMsg(null);
    trackFunnelEvent("checkout", "chamada");

    try {
      if (!order) {
        const sender = (form.noteSender || form.relationship).trim() || "Família";
        order = await createOrder({
          childName: form.name.trim() || "Criança",
          childAge: parseInt(form.age, 10) || 6,
          childGender: form.childGender || "Menina",
          childLetter: form.childLetter.trim(),
          giftWish: form.gift.trim() || "Presente especial",
          behaviorNote: form.praise.trim() || "Espalhou alegria o ano inteiro",
          noteSender: sender,
          note: form.note.trim(),
          selecoes,
          customerName: form.customerName.trim() || "Responsável",
          relationship: sender,
          customerEmail: form.email.trim() || "contato@exemplo.com",
          customerEmail2: form.email2.trim(),
          phone: form.phone,
          consent: true,
          preGeneratedLetter: generatedLetter || fullWritingText,
          autoApprove: true,
        });
        createdOrderRef.current = order;
      }

      if (latestCfg.checkoutVariant === "B_cakto" && latestCfg.externalCheckoutUrl) {
        trackInitiateCheckout({
          order_id: order.orderId,
          value: computeOrderTotal(order),
          currency: "BRL",
          content_name: "Vídeo + Carta Personalizada do Papai Noel",
        });
        // A planilha (Apps Script) pode levar vários segundos ou travar: o cliente não espera por ela.
        // O envio usa keepalive e segue em segundo plano mesmo depois que a página muda.
        await Promise.race([
          syncOrderToCloud(order).catch(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 600)),
        ]);
        window.location.assign(buildCaktoCheckoutUrl(latestCfg.externalCheckoutUrl, order));
        return;
      }

      navigate(`/pagamento/${order.orderId}`);
    } catch {
      setErrorMsg("Não foi possível continuar. Tente de novo.");
      setSubmittingCta(false);
    }
  };

  const scrollFieldIntoView = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const el = e.target;
    setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 300);
  };

  const latestCfg = getSiteConfig();
  const isLean = latestCfg.checkoutVariant === "A_enxuto";
  const isExternal = latestCfg.checkoutVariant === "B_cakto" && !!latestCfg.externalCheckoutUrl;
  const ctaText =
    submittingCta && isExternal
      ? "Abrindo pagamento seguro…"
      : isLean || latestCfg.showPriceInChamadaCta
        ? `Quero o vídeo por ${formatCurrencyBRL(orderTotal)} 🎅`
        : `Quero o vídeo para ${firstName} 🎅`;

  const primaryBtnCls = "chamada-response chamada-primary";
  const secondaryBtnCls = "chamada-response chamada-response--white";
  const chipCls = (selected: boolean) => `chamada-chip ${selected ? "is-selected" : ""}`;
  const fieldCls = "chamada-field";

  if (step === "letter") {
    return (
      <div className="scene-night min-h-[100dvh] pb-24 text-snow">
        <div className="border-b border-gold/35 bg-night-deep/95 px-3 py-2 text-center text-[11px] font-semibold leading-snug text-gold shadow-sm sm:text-xs">
          🧝 Vídeos feitos um por um · Produção por ordem de chegada · A Oficina fecha antes do Natal
        </div>
        <NatalTimer />
        <SoundButton
          muted={muted}
          needsTap={needsTapToUnmute}
          onClick={needsTapToUnmute ? handleUnmuteTap : toggleMute}
        />
        <main
          className={`mx-auto max-w-xl px-4 pt-8 sm:pt-10 ${
            showStickyCta ? "pb-[calc(130px+env(safe-area-inset-bottom))]" : ""
          }`}
        >
          <article
            ref={letterArticleRef}
            onClick={() => {
              if (letterTapHint === "off") {
                setLetterTapHint("on");
                setTimeout(() => setLetterTapHint("done"), 2600);
              }
            }}
            data-clarity-mask="true"
            className="letter-sheet chamada-letter-sheet chamada-letter-reveal relative px-5 py-6 sm:px-7 sm:py-7"
          >
            <p className="font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-[26px]">
              Para {firstName} — Polo Norte
            </p>
            <div className="chamada-letter-body mt-5 whitespace-pre-line leading-[1.65]">
              {generatedLetter || fullWritingText}
            </div>
            <div className="mt-6 flex items-end justify-between gap-4 border-t border-[color:var(--letter-ink)]/20 pt-4">
              <NorthPoleWaxSeal />
              <div className="text-right">
                <span className="whitespace-nowrap font-script text-4xl sm:text-5xl">Papai Noel</span>
                <span className="mt-1 block text-sm font-medium">Oficina do Polo Norte</span>
              </div>
            </div>
          </article>

          <p
            aria-hidden="true"
            className="mt-4 text-center text-sm leading-4 text-snow/70 motion-safe:animate-bounce"
          >
            ↓
          </p>

          {letterTapHint === "on" ? (
            <p
              role="status"
              className="chamada-tap-hint pointer-events-none fixed inset-x-0 top-1/3 z-40 text-center"
            >
              Role para ver o presente 🎁
            </p>
          ) : null}

          <section className="chamada-example mt-10 sm:mt-12">
            <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              🎬 Exemplo de como fica o vídeo
            </h2>
            <div className="chamada-example-content">
              <p className="mt-2.5 text-[15px] leading-relaxed text-snow/85">
                Este é apenas um <strong>exemplo curto</strong> com nome fictício. O vídeo completo de{" "}
                <span data-clarity-mask="true" className="font-bold text-gold">
                  {firstName}
                </span>{" "}
                tem <strong>mais duração</strong>, com o nome e toda a carta que você acabou de ler.
              </p>
              <div className="chamada-example-video mt-4 overflow-hidden rounded-2xl border border-gold/35 shadow-frame">
                <SampleVideoPlayer country="BR" />
              </div>
            </div>
          </section>

          <div
            ref={offerCardRef}
            className="chamada-ticket mt-14 rounded-3xl border-2 border-dashed border-gold/80 bg-night-deep/90 p-5 shadow-frame sm:mt-16 sm:p-7"
          >
            <p className="text-xs font-extrabold tracking-[0.22em] text-gold uppercase">✨ Ingresso do Polo Norte ✨</p>
            <h2 className="mt-2.5 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              🎟️ Mensagem em vídeo do Papai Noel para{" "}
              <span data-clarity-mask="true" className="text-gold">
                {firstName}
              </span>{" "}
              🎄
            </h2>
            <ul className="mt-5 space-y-3.5 text-[15.5px] leading-relaxed">
              <li className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs"
                >
                  <Check className="size-3.5 stroke-[3]" />
                </span>
                <span>
                  🎅 Ele fala o nome, a idade, o presente (<span data-clarity-mask="true">{form.gift}</span>) e a
                  conquista dela — além de uma <strong>mensagem própria do bom velhinho</strong> do Natal e da leitura
                  da carta escrita
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs"
                >
                  <Check className="size-3.5 stroke-[3]" />
                </span>
                <span>📲 Entrega direta no WhatsApp!</span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs"
                >
                  <Check className="size-3.5 stroke-[3]" />
                </span>
                <span>🛡️ Garantia mágica: se não amar, devolvemos o dinheiro</span>
              </li>
            </ul>
            <div className="mt-5 overflow-hidden rounded-2xl border border-gold/30 shadow-frame">
              <img
                src="/images/entregavel%20mockup%20natal%20carta%20video.webp"
                alt="Mockup do vídeo personalizado e carta impressa do Papai Noel"
                className="block h-auto w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="mt-5 rounded-2xl border border-gold/45 bg-gold/10 p-4 text-sm">
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-gold uppercase">
                <span>🎁</span> Bônus Especial Incluso
              </p>
              <p className="mt-1.5 leading-relaxed text-snow/95">
                📜 Você também recebe a <strong>carta totalmente personalizada e estilizada</strong> como uma carta de
                verdade do Polo Norte, <strong>pronta para imprimir em casa!</strong> 🖨️✨
              </p>
            </div>
            <div className="mt-6 flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-night/90 px-4 py-1.5 text-xs font-extrabold tracking-wide text-snow shadow-xs">
                <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>OFERTA DE NATAL · 55% de desconto liberado</span>
              </span>

              <p className="mt-3 text-sm text-snow/80">
                De <span className="line-through">R$ 55,90</span> por:
              </p>

              <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-gold sm:text-5xl">
                {formatCurrencyBRL(orderTotal)}
              </p>

              <p className="mt-1 text-base font-bold text-emerald-300">
                à vista ou em até 5x no cartão
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-snow/20 bg-snow/10 px-3 py-1.5 text-xs font-semibold text-snow">
                  <span aria-hidden="true">🔒</span> Pagamento único
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-snow/20 bg-snow/10 px-3 py-1.5 text-xs font-semibold text-snow">
                  <span aria-hidden="true">📲</span> Entrega direta no WhatsApp!
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-snow/20 bg-snow/10 px-3 py-1.5 text-xs font-semibold text-snow">
                  <span aria-hidden="true">♾️</span> Acesso vitalício
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-2xl border border-gold/45 bg-gold/15 px-3.5 py-1.5 text-xs font-bold leading-snug text-gold">
                  <span aria-hidden="true">✨</span> 100% personalizado para sua criança - do começo ao fim do vídeo, tudinho!
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-gold/60 bg-gold/15 px-4 py-3.5 text-center">
              <p className="font-display text-lg font-extrabold leading-snug text-gold sm:text-xl">
                📧 Você recebe no seu e-mail até o fim do dia de hoje
              </p>
              <p className="mt-1 text-[13.5px] leading-snug text-snow/90">
                Vídeo feito um por um, com o nome da sua criança, com tempo de sobra para o Natal.
                Ao receber, confira <b>todas as abas</b> do e-mail (Principal, Promoções, Social e Spam).
              </p>
            </div>

            <div className="tactile-card mt-6 p-5 text-left text-[14.5px] leading-relaxed">
              <h3 className="font-display text-base font-extrabold text-brand sm:text-lg">
                🎅 Cada vídeo é feito um por um
              </h3>
              <p className="mt-2 text-ink/85">
                Aqui na Oficina do Polo Norte, nenhum vídeo é igual ao outro. O Papai Noel lê cada cartinha com carinho
                e prepara o recado de cada criança, um por vez.
              </p>
              <p className="mt-2 text-ink/85">
                Por isso, os pedidos são produzidos por ordem de chegada, e a produção fecha antes do Natal, para que
                todos os vídeos cheguem a tempo da noite mais mágica do ano. ✨
              </p>
              <p className="mt-4 font-display text-[15.5px] font-extrabold leading-snug text-brand sm:text-base">
                ⏳ Por que não chega em minutos?
              </p>
              <p className="mt-1.5 text-ink/85">
                Porque o seu vídeo não é um modelo pronto: a nossa equipe grava as cenas uma por uma, com o nome e os
                detalhes da sua criança. Depois, o vídeo é editado e revisado, e só então entra na fila de envio. É esse
                cuidado que faz o recado parecer feito só para ela. 🎬
              </p>
              <p className="mt-3 text-[15.5px] font-extrabold leading-snug text-brand sm:text-base">
                Garanta o recado do Papai Noel para a sua criança enquanto a Oficina ainda está aceitando pedidos. 🎄
              </p>
            </div>

            <div className="mt-6">
              <Button
                variant="ghost"
                type="button"
                className={`${primaryBtnCls} text-lg`}
                disabled={submittingCta}
                onClick={() => void handleBuyCta()}
              >
                {submittingCta ? <LoaderCircle className="mr-2 inline size-5 motion-safe:animate-spin" /> : null}
                {ctaText}
              </Button>
              <p className="mt-2.5 text-center text-xs leading-relaxed text-snow/90">
                ⏳ Estamos perto do Natal. A oficina fecha antes do Natal! Garanta agora para sua criança não ficar de fora desse Natal! 🎄
              </p>
              {isLean ? (
                <p className="mt-1.5 text-center text-xs text-snow/85">Pix ou cartão · 🔒 Garantia de 7 dias</p>
              ) : null}
              {errorMsg ? (
                <p
                  role="alert"
                  className="mt-3 rounded-xl bg-background/90 p-2.5 text-center text-sm font-bold text-brand"
                >
                  {errorMsg}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-950/45 p-3.5 text-left text-xs sm:text-sm">
              <span
                aria-hidden="true"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
              >
                <ShieldCheck className="size-5" />
              </span>
              <p className="leading-relaxed text-snow/90">
                <strong className="text-snow">7 dias de garantia.</strong> Se não gostar, devolvemos 100% do seu
                dinheiro. Sem perguntas.
              </p>
            </div>
            {createdOrderRef.current ? (
              <Link
                to={`/revisar/${createdOrderRef.current.orderId}`}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center text-center text-sm font-semibold text-snow/80 underline underline-offset-4 hover:text-snow"
              >
                Editar a carta
              </Link>
            ) : null}
          </div>

          <ChamadaTestimonials />

          <section className="mt-10 rounded-3xl border border-gold/40 bg-night-deep/85 p-5 text-left shadow-frame sm:p-6">
            <p className="text-sm leading-relaxed text-snow/95 sm:text-base">
              Nada de vídeo genérico: o Papai Noel lê cada cartinha e grava um recado só para aquela criança. 🎅
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-snow/90 sm:text-base">
              Como tudo é feito com esse cuidado, o número de pedidos que conseguimos produzir até o Natal é limitado.
              Quando a produção fechar, só no próximo ano. 🎄
            </p>
            <p className="mt-3 text-sm font-bold leading-relaxed text-gold sm:text-base">
              Não deixe a cartinha do seu filho ficar de fora deste Natal. ✉️
            </p>
            <div className="mt-5">
              <Button
                variant="ghost"
                type="button"
                className={`${primaryBtnCls} text-lg`}
                disabled={submittingCta}
                onClick={() => void handleBuyCta()}
              >
                {submittingCta ? <LoaderCircle className="mr-2 inline size-5 motion-safe:animate-spin" /> : null}
                {ctaText}
              </Button>
              <p className="mt-2 text-center text-xs leading-snug text-snow/85">
                ⏳Estamos perto do natal. A oficina fecha antes do natal! Garanta agora para sua criança não ficar de fora desse natal!🎄
              </p>
            </div>
          </section>
        </main>

        {showStickyCta ? (
          <div className="chamada-sticky-cta fixed inset-x-0 bottom-0 z-30 px-4 pt-3">
            {errorMsg ? (
              <p
                role="alert"
                className="mb-2 rounded-md bg-background/90 p-2 text-center text-sm font-semibold text-gold"
              >
                {errorMsg}
              </p>
            ) : null}
            <Button
              variant="ghost"
              type="button"
              className={`${primaryBtnCls} flex-col gap-0 text-lg`}
              disabled={submittingCta}
              onClick={() => void handleBuyCta()}
            >
              <span>
                {submittingCta ? <LoaderCircle className="mr-2 inline size-5 motion-safe:animate-spin" /> : null}
                {ctaText}
              </span>
              {isLean ? (
                <span className="text-[11px] font-normal opacity-80">Pix ou cartão · 🔒 Garantia de 7 dias</span>
              ) : null}
            </Button>
            <p className="mt-1.5 text-center text-[11px] leading-tight text-snow/85">
              ⏳Estamos perto do natal. A oficina fecha antes do natal! Garanta agora para sua criança não ficar de fora desse natal!🎄
            </p>
          </div>
        ) : null}

        {playC14Bubble && media.clips.C14 ? (
          <video
            ref={bubbleVideoRef}
            loop={false}
            muted
            playsInline
            className="fixed right-3 top-[calc(max(env(safe-area-inset-top),0.5rem)+3.5rem)] z-30 size-24 rounded-full border-4 border-gold object-cover shadow-frame"
          />
        ) : null}

        <LiveCaptions
          captions={media.captions}
          vids={videoRefs}
          activeIdxRef={activeVideoIdxRef}
          bubbleRef={bubbleVideoRef}
          panelRef={panelRef}
        />
      </div>
    );
  }

  return (
    <div
      onClickCapture={() => {
        if (!soundActivatedRef.current) activateInitialSound();
      }}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button,input,textarea,label,a,[data-call-answer]")) {
          setTapHintKey(Date.now());
        }
      }}
      className="fixed inset-0 overflow-hidden bg-night-deep text-snow"
    >
      {[0, 1].map((idx) => (
        <video
          key={idx}
          ref={videoRefs[idx]}
          loop={false}
          muted
          playsInline
          preload={idx === 0 && media.clips.C01 ? "auto" : "none"}
          src={idx === 0 ? media.clips.C01 : undefined}
          data-slot={idx === 0 && media.clips.C01 ? "C01" : undefined}
          poster={idx === 0 ? media.poster : undefined}
          onPlaying={() => setShowPoster(false)}
          className={`absolute inset-0 size-full object-cover transition-opacity ${
            step === "writing" ? "duration-500" : "duration-200"
          } ${visibleVideoIdx === idx ? "opacity-100" : "opacity-0"}`}
        />
      ))}

      <img
        data-call-poster="true"
        aria-hidden={!showPoster}
        src={media.poster}
        alt="Papai Noel no Polo Norte"
        fetchPriority="high"
        loading="eager"
        width={480}
        height={854}
        className={`pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-150 ${
          showPoster ? "opacity-100" : "opacity-0"
        }`}
      />

      {autoplayBlocked ? (
        <Button
          variant="festive"
          type="button"
          onClick={() => {
            if (soundActivatedRef.current) handleUnmuteTap();
            else activateInitialSound();
          }}
          className="absolute left-1/2 top-1/2 z-50 h-auto min-h-16 -translate-x-1/2 -translate-y-1/2 gap-2 rounded-full px-7 py-4 text-lg font-bold shadow-lg"
        >
          <span aria-hidden="true">▶</span>
          Toque para o Papai Noel falar
        </Button>
      ) : null}

      {loadFailed ? (
        <Button
          variant="festive"
          className="absolute inset-x-6 top-6 z-50"
          onClick={() => void loadCaptionsAndMedia()}
        >
          Tentar carregar a chamada novamente
        </Button>
      ) : null}

      {showInitialSoundPrompt ? (
        <Button
          variant="ghost"
          type="button"
          aria-label="Toque para ouvir"
          onClick={activateInitialSound}
          className="chamada-sound-prompt absolute bottom-[20dvh] left-1/2 z-40 h-auto -translate-x-1/2 flex-col gap-1 rounded-full px-4 py-3 text-snow hover:bg-transparent"
        >
          <VolumeX className="size-14 motion-safe:animate-pulse" />
          <span className="text-sm font-semibold">Toque para ouvir</span>
        </Button>
      ) : (
        <SoundButton
          muted={muted}
          needsTap={needsTapToUnmute}
          onClick={needsTapToUnmute ? handleUnmuteTap : toggleMute}
        />
      )}

      {tapHintKey ? <TapSoundHint key={tapHintKey} muted={muted || needsTapToUnmute} /> : null}

      {buffering ? (
        <div
          role="status"
          aria-label="Carregando"
          className="chamada-buffering pointer-events-none absolute inset-x-0 top-1/3 z-20 grid place-items-center"
        >
          <LoaderCircle className="size-10 motion-safe:animate-spin" />
        </div>
      ) : null}

      <LiveCaptions
        captions={media.captions}
        vids={videoRefs}
        activeIdxRef={activeVideoIdxRef}
        bubbleRef={bubbleVideoRef}
        panelRef={panelRef}
      />

      {step === "writing" ? (
        <div
          data-clarity-mask="true"
          className="aged-paper chamada-fade absolute inset-x-3 bottom-3 z-20 flex h-[50dvh] flex-col overflow-hidden rounded-sm text-ink shadow-frame"
        >
          <div
            ref={writingBoxRef}
            onWheel={() => {
              userScrolledWritingRef.current = true;
            }}
            onTouchMove={() => {
              userScrolledWritingRef.current = true;
            }}
            className="relative flex-1 overflow-y-auto p-5 pb-3"
          >
            <p className="whitespace-pre-line font-script text-2xl leading-9">
              <span className="border-r-2 border-current pr-0.5">{fullWritingText.slice(0, typedChars)}</span>
              <span ref={typingCursorRef} aria-hidden="true" className="inline-block h-0 w-0" />
              <span aria-hidden="true" className="opacity-0">
                {fullWritingText.slice(typedChars)}
              </span>
            </p>
            {!generatedLetter && writingStatus === "timeout" ? (
              <div className="mt-3 text-center">
                <p className="font-display text-lg">
                  A neve atrasou o correio do Polo Norte. {errorMsg ?? "Vamos tentar de novo?"}
                </p>
                <Button variant="ghost" type="button" className={`${primaryBtnCls} mt-3`} onClick={beginLetterGeneration}>
                  Tentar de novo
                </Button>
              </div>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-ink/15 bg-[var(--parchment)]/95 px-3.5 py-2.5 backdrop-blur-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/80">
              <span aria-hidden="true" className="motion-safe:animate-bounce">
                ↕️
              </span>
              {writingFinished ? "Carta pronta! Role para ler tudo…" : "Deslize para acompanhar a carta"}
            </span>
            <button
              type="button"
              onClick={handleSkipScene}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-snow shadow-sm transition hover:brightness-110 active:scale-95"
            >
              <span>Pular cena</span>
              <span aria-hidden="true">⏭️</span>
            </button>
          </div>
        </div>
      ) : null}

      {step === "seal" || step === "sleigh" ? (
        <div className=" absolute right-4 bottom-6 z-30">
          <button
            type="button"
            onClick={handleSkipScene}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold/50 bg-night-deep/85 px-4 py-2 text-xs font-bold text-snow shadow-lg backdrop-blur-xs transition hover:bg-night-deep active:scale-95"
          >
            <span>Pular cena</span>
            <span aria-hidden="true">⏭️</span>
          </button>
        </div>
      ) : null}

      {step === "envelope" ? (
        <EnvelopeScene name={firstName} image={media.clips.envelope} onOpen={openLetterView} />
      ) : null}

      {panelVisible && step === "age" ? (
        <EscolhaTela
          passo={2}
          total={TOTAL_PASSOS}
          resumo={resumoEscolhas("age")}
          titulo={`Quantos anos ${firstName || "a criança"} tem?`}
          subtitulo="O Papai Noel conta isso no vídeo."
          continuarDesligado={!form.idadeCod}
          onContinuar={() => void handleStepAge()}
        >
          <GradeOpcoes
            opcoes={IDADES}
            selecionados={[form.idadeCod]}
            onEscolher={escolherIdade}
            colunas={4}
            className="escolha-idades"
          />
        </EscolhaTela>
      ) : null}

      {panelVisible && step === "gift" ? (
        <EscolhaTela
          passo={4}
          total={TOTAL_PASSOS}
          resumo={resumoEscolhas("gift")}
          titulo={`O que ${firstName || "a criança"} pediu de presente?`}
          subtitulo="Escolha o que mais combina. O Papai Noel fala do presente no vídeo."
          continuarDesligado={!form.presenteCod}
          onContinuar={() => void handleStepGift()}
        >
          <div className="escolha-abas" role="tablist" aria-label="Tipos de presente">
            {GRUPOS_PRESENTE.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={abaPresente === g}
                className={`escolha-aba ${abaPresente === g ? "is-selected" : ""}`}
                onClick={() => setAbaPresente(g)}
              >
                {g}
              </button>
            ))}
          </div>
          <GradeOpcoes
            opcoes={PRESENTES.filter((p) => p.grupo === abaPresente)}
            selecionados={[form.presenteCod]}
            onEscolher={escolherPresente}
            variante="cartao"
            colunas={3}
          />
          <GradeOpcoes
            opcoes={[{ ...PRESENTE_SURPRESA, rotulo: "🎁 É surpresa! Deixa com o Papai Noel" }]}
            selecionados={[form.presenteCod]}
            onEscolher={escolherPresente}
            variante="linha"
          />
        </EscolhaTela>
      ) : null}

      {panelVisible && step === "praise" ? (
        <EscolhaTela
          passo={5}
          total={TOTAL_PASSOS}
          resumo={resumoEscolhas("praise")}
          titulo={`O que ${firstName || "a criança"} fez de especial este ano?`}
          subtitulo={
            CONQUISTAS_MAX === 1
              ? "O Papai Noel vai falar com orgulho no vídeo."
              : `O Papai Noel vai falar com orgulho no vídeo. Escolha até ${CONQUISTAS_MAX}.`
          }
          continuarDesligado={!form.conquistaCods.length}
          onContinuar={() => void handleStepPraise()}
        >
          <GradeOpcoes
            opcoes={maisConquistas ? CONQUISTAS : CONQUISTAS.filter((c, i) => i < CONQUISTAS_VISIVEIS || form.conquistaCods.includes(c.codigo))}
            selecionados={form.conquistaCods}
            onEscolher={escolherConquista}
          />
          {!maisConquistas && CONQUISTAS.length > CONQUISTAS_VISIVEIS ? (
            <button type="button" className="escolha-mais" onClick={() => setMaisConquistas(true)}>
              Ver mais conquistas ({CONQUISTAS.length - CONQUISTAS_VISIVEIS})
            </button>
          ) : null}
        </EscolhaTela>
      ) : null}

      {panelVisible && step === "sender" ? (
        <EscolhaTela
          passo={6}
          total={TOTAL_PASSOS}
          resumo={resumoEscolhas("sender")}
          titulo="Em nome de quem o vídeo vai ser enviado?"
          subtitulo="O Papai Noel conta quem escreveu para ele e manda um abraço."
          continuarDesligado={!form.remetenteCod}
          onContinuar={handleStepSender}
        >
          <GradeOpcoes opcoes={REMETENTES} selecionados={[form.remetenteCod]} onEscolher={escolherRemetente} />
        </EscolhaTela>
      ) : null}

      {panelVisible && step === "combos" ? (
        <EscolhaTela
          passo={7}
          total={TOTAL_PASSOS}
          resumo={resumoEscolhas("combos")}
          titulo={
            COMBINADOS_MAX === 1
              ? `Qual combinado o Papai Noel faz com ${firstName || "a criança"} para o ano que vem?`
              : `Que combinados o Papai Noel faz com ${firstName || "a criança"} para o ano que vem?`
          }
          subtitulo={
            COMBINADOS_MAX === 1
              ? "Ele pede com carinho e fecha com um “Combinado?”."
              : `Ele pede com carinho e fecha cada um com um “Combinado?”. Escolha até ${COMBINADOS_MAX}.`
          }
          continuarDesligado={!form.combinadoCods.length}
          onContinuar={() => handleStepCombos(false)}
          onPular={() => handleStepCombos(true)}
        >
          <GradeOpcoes opcoes={COMBINADOS} selecionados={form.combinadoCods} onEscolher={escolherCombinado} variante="linha" />
        </EscolhaTela>
      ) : null}

      {panelVisible && !ESCOLHA_STEPS.includes(step) ? (
        <div
          data-call-answer="true"
          onClickCapture={(e) => {
            const btn = (e.target as HTMLElement).closest("button");
            if (!btn || btn.disabled) return;
            if (btn.classList.contains("chamada-chip")) {
              vibrate(15);
              return;
            }
            vibrate(15);
            btn.classList.add("is-selected");
            if (!btn.dataset.confirmed) {
              e.preventDefault();
              e.stopPropagation();
              btn.dataset.confirmed = "1";
              setTimeout(() => {
                btn.click();
                delete btn.dataset.confirmed;
              }, 250);
            }
            setTimeout(() => btn.classList.remove("is-selected"), 300);
          }}
          ref={panelRef}
          style={{ bottom: keyboardOffset }}
          className="chamada-panel absolute inset-x-0 z-30 max-h-[70dvh] overflow-y-auto p-5"
        >
          <div className="mx-auto max-w-[420px] space-y-5">
            {step === "c01" ? (
              <div className="flex flex-col gap-3.5 sm:gap-4">
                <Button variant="ghost" type="button" className={primaryBtnCls} onClick={() => void handleStepC01()}>
                  Sim! Estou preparando uma surpresa!
                </Button>
                <Button variant="ghost" type="button" className={secondaryBtnCls} onClick={() => void handleStepC01()}>
                  Quero fazer este Natal especial!
                </Button>
              </div>
            ) : null}

            {step === "c01b" ? (
              <Button
                variant="ghost"
                type="button"
                className={primaryBtnCls}
                onClick={() => void advanceWithClip("C02", "name", ["C03"])}
              >
                Vamos começar! 🎅
              </Button>
            ) : null}

            {step === "name" ? (
              <form
                className="flex flex-col gap-3.5 sm:gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleStepName();
                }}
              >
                <div>
                  <input
                    id="ch-name"
                    aria-label="Nome da criança"
                    placeholder="Digite aqui o nome da criança..."
                    data-clarity-mask="true"
                    autoComplete="off"
                    maxLength={80}
                    value={form.name}
                    onFocus={scrollFieldIntoView}
                    onChange={(e) => {
                      if (e.target.value.trim().length > 0) {
                        trackFunnelEvent("inicio_formulario", "chamada");
                      }
                      setForm((prev) => ({ ...prev, name: e.target.value }));
                    }}
                    className={fieldCls}
                  />
                  <p className="mt-1.5 text-xs font-semibold leading-snug text-gold">
                    ✍️ Confira se escreveu certinho: o Papai Noel vai falar o nome exatamente como você digitar!
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-center text-xs font-bold tracking-wider text-snow/90 uppercase">
                    Gênero da Criança *
                  </p>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Gênero da Criança">
                    {(["Menino", "Menina"] as const).map((g) => {
                      const selected = form.childGender === g;
                      return (
                        <Button
                          key={g}
                          variant="ghost"
                          type="button"
                          aria-pressed={selected}
                          className={`chamada-chip ${selected ? "is-selected" : ""} min-h-13 text-base`}
                          onClick={() => {
                            setForm((prev) => ({ ...prev, childGender: g }));
                            setErrorMsg(null);
                          }}
                        >
                          <span>{g === "Menino" ? "👦 Menino" : "👧 Menina"}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
                <Button variant="ghost" type="submit" className={primaryBtnCls}>
                  Contar para o Papai Noel
                </Button>
              </form>
            ) : null}

            {step === "belief" ? (
              <div className="flex flex-col gap-3.5 sm:gap-4">
                {[
                  "Sim! Acredita muito!",
                  "Sim, e ama o Papai Noel!",
                  "Está começando a desconfiar… 😏",
                ].map((label, idx) => (
                  <Button
                    key={label}
                    variant="ghost"
                    type="button"
                    className={idx ? secondaryBtnCls : primaryBtnCls}
                    onClick={() => void handleStepBelief(idx)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            ) : null}

            {step === "contact" ? (
              <form
                className="flex flex-col gap-3.5 sm:gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleStepContact();
                }}
              >
                <p className="text-center text-base font-bold leading-snug text-snow">
                  Preencha os dados abaixo para sabermos onde enviar:
                </p>
                {!form.childGender ? (
                  <div>
                    <p className="mb-1.5 text-center text-xs font-bold tracking-wider text-snow/90 uppercase">
                      Gênero da Criança *
                    </p>
                    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Gênero da Criança">
                      {(["Menino", "Menina"] as const).map((g) => {
                        const selected = form.childGender === g;
                        return (
                          <Button
                            key={g}
                            variant="ghost"
                            type="button"
                            aria-pressed={selected}
                            className={`chamada-chip ${selected ? "is-selected" : ""} min-h-12 text-sm`}
                            onClick={() => {
                              setForm((prev) => ({ ...prev, childGender: g }));
                              setErrorMsg(null);
                            }}
                          >
                            <span>{g === "Menino" ? "👦 Menino" : "👧 Menina"}</span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
                <input
                  id="ch-cname"
                  aria-label="Seu nome"
                  placeholder="Digite aqui o seu nome..."
                  data-clarity-mask="true"
                  autoComplete="name"
                  maxLength={120}
                  value={form.customerName}
                  onFocus={scrollFieldIntoView}
                  onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
                  className={fieldCls}
                />
                <input
                  id="ch-email"
                  aria-label="E-mail"
                  placeholder="Digite aqui o seu melhor e-mail..."
                  data-clarity-mask="true"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={255}
                  value={form.email}
                  onFocus={scrollFieldIntoView}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  className={fieldCls}
                />
                <p className="-my-1 text-xs font-semibold leading-snug text-gold">
                  ⚠️ Preencha um segundo e-mail: é comum errar a digitação ou o envio ser recusado (caixa cheia, por exemplo).
                </p>
                <input
                  id="ch-email2"
                  aria-label="E-mail alternativo"
                  placeholder="Outro e-mail, caso o primeiro dê erro"
                  data-clarity-mask="true"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  maxLength={255}
                  value={form.email2}
                  onFocus={scrollFieldIntoView}
                  onChange={(e) => setForm((prev) => ({ ...prev, email2: e.target.value }))}
                  className={fieldCls}
                />
                <div>
                  <input
                    id="ch-phone"
                    aria-label="WhatsApp com DDD"
                    data-clarity-mask="true"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    value={form.phone}
                    onFocus={scrollFieldIntoView}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: formatPhoneMask(e.target.value, "+55") }))}
                    placeholder="Digite seu WhatsApp com DDD: (11) 91234-5678"
                    className={fieldCls}
                  />
                  <p className="mt-1.5 text-xs font-semibold leading-snug text-gold">
                    ⚠️ Digite o mesmo número do celular que você está usando agora.
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-snow/85">
                  Usaremos seu WhatsApp só para avisos sobre este pedido, como lembrete de pagamento. Para parar, é só
                  responder SAIR.
                </p>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/15 bg-white/8 p-3 text-sm leading-snug text-snow">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
                    checked={form.consent}
                    onChange={(e) => setForm((prev) => ({ ...prev, consent: e.target.checked }))}
                  />
                  <span>
                    Sou pai, mãe ou responsável pela criança (maior de 18) e concordo com os{" "}
                    <Link to="/termos" target="_blank" className="font-semibold underline underline-offset-2">
                      Termos
                    </Link>{" "}
                    e a{" "}
                    <Link to="/privacidade" target="_blank" className="font-semibold underline underline-offset-2">
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>
                <Button variant="ghost" type="submit" className={primaryBtnCls}>
                  Ver a carta do Papai Noel ✉️
                </Button>
              </form>
            ) : null}

            {errorMsg && step !== "writing" ? (
              <p role="alert" className="text-center text-sm font-semibold text-gold">
                {errorMsg}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
