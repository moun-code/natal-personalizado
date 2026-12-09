export type QuizSoundType = "toque" | "seguir" | "festa";

let audioCtx: AudioContext | null = null;
let listenerBound = false;
let lastPlayedAt = 0;
let lastPlayedType: QuizSoundType | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Reproduz os efeitos sonoros sintéticos (Web Audio, sem arquivo externo)
 * idênticos aos do quiz de referência:
 * - `toque`: clique curto ao selecionar opções/chips/abas
 * - `seguir`: dois tons ao avançar de etapa
 * - `festa`: arpejo comemorativo ao abrir a carta / concluir compra
 */
export function playQuizSound(tipo: QuizSoundType): void {
  try {
    const now = performance.now();
    if (lastPlayedType === tipo && now - lastPlayedAt < 90) return;
    lastPlayedAt = now;
    lastPlayedType = tipo;

    const ctx = getAudioContext();
    if (!ctx) return;

    const notas: Array<[number, number]> =
      tipo === "festa"
        ? [
            [784, 0],
            [988, 0.09],
            [1175, 0.18],
            [1568, 0.3],
          ]
        : tipo === "seguir"
          ? [
              [880, 0],
              [1320, 0.07],
            ]
          : [[1046, 0]];

    const peakGain = tipo === "toque" ? 0.07 : 0.09;
    const decayEnd = tipo === "festa" ? 0.5 : 0.22;

    for (const [freq, delay] of notas) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + delay;

      osc.type = "sine";
      osc.frequency.value = freq;

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + decayEnd);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    }
  } catch {
    // Ignora silenciosamente se o navegador bloquear Web Audio
  }
}

/**
 * Registra um listener global único em fase de captura para tocar `toque` ou `seguir`
 * automaticamente ao clicar em opções, abas, chips e botões de avanço do funil.
 */
export function bindQuizSoundListeners(): () => void {
  if (typeof document === "undefined" || listenerBound) return () => {};
  listenerBound = true;

  const onClickCapture = (e: MouseEvent) => {
    if (!e.isTrusted) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest) return;

    const disabledEl = target.closest("button:disabled, [aria-disabled='true']");
    if (disabledEl) return;

    if (target.closest(".escolha-cta, .tactile-cta, .chamada-primary")) {
      playQuizSound("seguir");
      return;
    }

    if (
      target.closest(
        ".escolha-opcao, .escolha-aba, .chamada-chip, .tactile-option, .chamada-response--white, [data-sound='toque']"
      )
    ) {
      playQuizSound("toque");
    }
  };

  document.addEventListener("click", onClickCapture, true);
  return () => {
    document.removeEventListener("click", onClickCapture, true);
    listenerBound = false;
  };
}
