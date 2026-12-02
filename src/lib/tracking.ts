declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const META_PIXEL_ID = "1853811205791953";
const UTM_STORAGE_KEY = "mpn:utms-v1";
const USER_TRACKING_KEY = "mpn:tracking-user-v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "src", "sck"] as const;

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
    const existingRaw = sessionStorage.getItem(UTM_STORAGE_KEY);
    const utms: Record<string, string> = existingRaw ? JSON.parse(existingRaw) : {};
    let changed = false;
    for (const key of UTM_KEYS) {
      const val = search.get(key);
      if (val) {
        utms[key] = val;
        changed = true;
      }
    }
    if (changed) {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utms));
    }
  } catch {}
}

export function getSavedUtmParams(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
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

export function trackChamadaStep(step: string, extra?: Record<string, unknown>): void {
  safeFbq("trackCustom", "ChamadaStep", { step, ...extra });
}
