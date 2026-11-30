declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const UTM_STORAGE_KEY = "mpn:utms-v1";
const USER_TRACKING_KEY = "mpn:tracking-user-v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "src", "sck"] as const;

export interface TrackingUserData {
  email?: string;
  phone?: string;
  name?: string;
}

export function setTrackingUserData(data: TrackingUserData): void {
  if (typeof window === "undefined") return;
  try {
    const prevRaw = sessionStorage.getItem(USER_TRACKING_KEY);
    const prev: TrackingUserData = prevRaw ? JSON.parse(prevRaw) : {};
    sessionStorage.setItem(
      USER_TRACKING_KEY,
      JSON.stringify({
        email: data.email || prev.email,
        phone: data.phone || prev.phone,
        name: data.name || prev.name,
      })
    );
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
