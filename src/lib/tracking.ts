declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const META_PIXEL_ID = "1853811205791953";
const UTM_STORAGE_KEY = "mpn:utms-v1";
const UTM_PERSIST_KEY = "mpn:utms-persist-v1";
const VISITOR_ID_KEY = "mpn:visitor-id-v1";
const FUNNEL_EVENT_PREFIX = "mpn:ev-once-";
const USER_TRACKING_KEY = "mpn:tracking-user-v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "src", "sck"] as const;

export type FunnelEventName =
  | "visita"
  | "rolou_oferta"
  | "inicio_formulario"
  | "formulario_enviado"
  | "checkout";

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `vis_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`
        : `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `vis_${Date.now().toString(36)}`;
  }
}

export interface TrackingUserData {
  email?: string;
  phone?: string;
  name?: string;
}

function normalizePhoneForMeta(raw?: string): string | undefined {
  let digits = (raw || "").replace(/\D/g, "");
  if (!digits) return undefined;
  if (!digits.startsWith("55") && (digits.length === 10 || digits.length === 11)) {
    digits = `55${digits}`;
  }
  return digits;
}

function buildAdvancedMatchingPayload(data: TrackingUserData): Record<string, string> {
  const payload: Record<string, string> = {};
  const email = (data.email || "").trim().toLowerCase();
  if (email) payload.em = email;

  const phone = normalizePhoneForMeta(data.phone);
  if (phone) payload.ph = phone;

  const parts = (data.name || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (parts.length > 0) {
    payload.fn = parts[0];
    if (parts.length > 1) {
      payload.ln = parts.slice(1).join(" ");
    }
  }
  if (Object.keys(payload).length > 0) {
    payload.country = "br";
  }
  return payload;
}

function applyPixelAdvancedMatching(data: TrackingUserData): void {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  const payload = buildAdvancedMatchingPayload(data);
  if (Object.keys(payload).length === 0) return;
  try {
    window.fbq("init", META_PIXEL_ID, payload);
  } catch {}
}

export function setTrackingUserData(data: TrackingUserData): void {
  if (typeof window === "undefined") return;
  try {
    const prevRaw = sessionStorage.getItem(USER_TRACKING_KEY);
    const prev: TrackingUserData = prevRaw ? JSON.parse(prevRaw) : {};
    const merged: TrackingUserData = {
      email: data.email || prev.email,
      phone: data.phone || prev.phone,
      name: data.name || prev.name,
    };
    sessionStorage.setItem(USER_TRACKING_KEY, JSON.stringify(merged));
    applyPixelAdvancedMatching(merged);
  } catch {}
}

function getTrackingUserData(): TrackingUserData {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(USER_TRACKING_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function captureUtmParams(): void {
  if (typeof window === "undefined") return;
  try {
    const search = new URLSearchParams(window.location.search);
    const existingSessionRaw = sessionStorage.getItem(UTM_STORAGE_KEY);
    const sessionUtms: Record<string, string> = existingSessionRaw ? JSON.parse(existingSessionRaw) : {};
    const existingPersistRaw = localStorage.getItem(UTM_PERSIST_KEY);
    const persistUtms: Record<string, string> = existingPersistRaw ? JSON.parse(existingPersistRaw) : {};

    let changed = false;
    for (const key of UTM_KEYS) {
      const val = search.get(key);
      if (val) {
        sessionUtms[key] = val;
        persistUtms[key] = val;
        changed = true;
      }
    }
    if (changed) {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(sessionUtms));
      localStorage.setItem(UTM_PERSIST_KEY, JSON.stringify(persistUtms));
    }
  } catch {}
}

export function getSavedUtmParams(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const persistRaw = localStorage.getItem(UTM_PERSIST_KEY);
    const sessionRaw = sessionStorage.getItem(UTM_STORAGE_KEY);
    return {
      ...(persistRaw ? JSON.parse(persistRaw) : {}),
      ...(sessionRaw ? JSON.parse(sessionRaw) : {}),
    };
  } catch {
    return {};
  }
}

export function trackFunnelEvent(evento: FunnelEventName, detalhe = ""): void {
  if (typeof window === "undefined") return;
  try {
    captureUtmParams();
    const visitorId = getOrCreateVisitorId();
    if (!visitorId) return;

    const storageKey = `${FUNNEL_EVENT_PREFIX}${evento}`;
    if (evento === "visita") {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem(storageKey) === today) return;
      localStorage.setItem(storageKey, today);
    } else {
      if (localStorage.getItem(storageKey) === "1") return;
      localStorage.setItem(storageKey, "1");
    }

    const utms = getSavedUtmParams();
    const payload = JSON.stringify({
      visitorId,
      event: evento,
      detail: detalhe || window.location.pathname,
      utm_source: utms.utm_source || "",
      utm_medium: utms.utm_medium || "",
      utm_campaign: utms.utm_campaign || "",
      utm_term: utms.utm_term || "",
      utm_content: utms.utm_content || "",
    });

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/event-track", blob)) return;
    }

    void fetch("/api/event-track", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: payload,
    }).catch(() => {});
  } catch {}
}

function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function getMetaBrowserIds(): { fbp?: string; fbc?: string } {
  const fbp = getCookie("_fbp");
  let fbc = getCookie("_fbc");
  if (!fbc) {
    const utms = getSavedUtmParams();
    if (utms.fbclid) {
      fbc = `fb.1.${Date.now()}.${utms.fbclid}`;
    }
  }
  return { fbp, fbc };
}

function createEventId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function sendToServerCapi(
  eventName: string,
  eventId: string,
  customData?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  try {
    const { fbp, fbc } = getMetaBrowserIds();
    const user = getTrackingUserData();
    void fetch("/api/meta-capi", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_name: eventName,
        event_id: eventId,
        event_source_url: window.location.href,
        fbp,
        fbc,
        email: user.email,
        phone: user.phone,
        name: user.name,
        custom_data: customData,
      }),
    }).catch(() => {});
  } catch {}
}

function safeFbq(
  command: "track" | "trackCustom",
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string
) {
  const eid = eventId || createEventId(eventName.toLowerCase());
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    try {
      window.fbq(command, eventName, params || {}, { eventID: eid });
    } catch {}
  }
  sendToServerCapi(eventName, eid, params);
}

export function trackPageView(path?: string): void {
  captureUtmParams();
  const savedUser = getTrackingUserData();
  if (savedUser.email || savedUser.phone || savedUser.name) {
    applyPixelAdvancedMatching(savedUser);
  }
  safeFbq("track", "PageView", path ? { page_path: path } : undefined);
}

export function trackViewContent(params: {
  content_name: string;
  value?: number;
  currency?: string;
  order_id?: string;
}): void {
  safeFbq(
    "track",
    "ViewContent",
    {
      content_name: params.content_name,
      content_type: "product",
      value: params.value ?? 24.9,
      currency: params.currency ?? "BRL",
      ...(params.order_id ? { order_id: params.order_id } : {}),
    },
    params.order_id ? `vc_${params.order_id}` : undefined
  );
}

export function trackLead(params?: {
  content_name?: string;
  value?: number;
  currency?: string;
  email?: string;
  phone?: string;
  name?: string;
}): void {
  if (params?.email || params?.phone || params?.name) {
    setTrackingUserData({ email: params.email, phone: params.phone, name: params.name });
  }
  safeFbq("track", "Lead", {
    content_name: params?.content_name ?? "Cartinha do Papai Noel",
    value: params?.value ?? 24.9,
    currency: params?.currency ?? "BRL",
  });
}

export function trackInitiateCheckout(params: {
  order_id?: string;
  value?: number;
  currency?: string;
  content_name?: string;
}): void {
  safeFbq(
    "track",
    "InitiateCheckout",
    {
      content_name: params.content_name ?? "Vídeo + Carta Personalizada do Papai Noel",
      content_type: "product",
      num_items: 1,
      value: params.value ?? 24.9,
      currency: params.currency ?? "BRL",
      ...(params.order_id ? { order_id: params.order_id } : {}),
    },
    params.order_id ? `ic_${params.order_id}` : undefined
  );
}

// Tela do /chamada direto no painel (fora da planilha). text/plain vai sem preflight entre domínios.
export function trackTela(tela: string): void {
  if (typeof window === "undefined") return;
  try {
    const url = `${(import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PAINEL_URL || "https://operacao.crazymanpromos.tech"}/api/tela`;
    const body = JSON.stringify({ visitante: getOrCreateVisitorId(), tela });
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }))) return;
    void fetch(url, { method: "POST", mode: "no-cors", keepalive: true, body }).catch(() => {});
  } catch {}
}

export function trackChamadaStep(step: string, extra?: Record<string, unknown>): void {
  safeFbq("trackCustom", "ChamadaStep", { step, ...extra });
}
