import crypto from "node:crypto";

interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

// Eventos permitidos pelo frontend (bloqueia falsificação de Purchase via navegador)
const ALLOWED_EVENTS = new Set([
  "PageView",
  "ViewContent",
  "Lead",
  "InitiateCheckout",
  "ChamadaStep",
]);

function capStr(val: unknown, max = 256): string {
  return typeof val === "string" ? val.trim().slice(0, max) : "";
}

function sha256(val?: string): string | undefined {
  const clean = (val || "").trim().toLowerCase();
  if (!clean) return undefined;
  return crypto.createHash("sha256").update(clean).digest("hex");
}

function normalizePhone(phone?: string): string | undefined {
  const digits = (phone || "").replace(/\D/g, "").slice(0, 15);
  if (digits.length < 8) return undefined;
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  return `55${digits}`;
}

function isOriginAllowed(headers: Record<string, string | string[] | undefined>): boolean {
  const hostRaw = headers["host"];
  const host = (Array.isArray(hostRaw) ? hostRaw[0] : hostRaw || "").toLowerCase();
  if (!host || host.startsWith("localhost") || host.startsWith("127.0.0.1")) return true;

  const originRaw = headers["origin"] || headers["referer"];
  const origin = (Array.isArray(originRaw) ? originRaw[0] : originRaw || "").toLowerCase();
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false });
    return;
  }

  if (!isOriginAllowed(req.headers)) {
    res.status(403).json({ ok: false });
    return;
  }

  const token = (process.env.META_CAPI_TOKEN || "").trim();
  if (!token) {
    res.status(200).json({ ok: true, skipped: true });
    return;
  }

  const pixelId = (process.env.META_PIXEL_ID || "1853811205791953").trim();
  const testEventCode = (process.env.META_TEST_EVENT_CODE || "").trim();

  try {
    const rawBody =
      typeof req.body === "string"
        ? req.body.length <= 16384
          ? JSON.parse(req.body)
          : {}
        : req.body || {};

    const body = rawBody as Record<string, unknown>;
    const eventName = capStr(body.event_name, 64);

    if (!ALLOWED_EVENTS.has(eventName)) {
      res.status(400).json({ ok: false });
      return;
    }

    const fwd = req.headers["x-forwarded-for"];
    const clientIp = Array.isArray(fwd)
      ? fwd[0]
      : typeof fwd === "string"
        ? fwd.split(",")[0]?.trim()
        : undefined;
    const ua = req.headers["user-agent"];
    const userAgent = Array.isArray(ua) ? ua[0] : ua;

    const fullName = capStr(body.name, 120);
    const nameParts = fullName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : undefined;

    const fbp = capStr(body.fbp, 128);
    const fbc = capStr(body.fbc, 256);
    const eventId = capStr(body.event_id, 128);
    const eventSourceUrl = capStr(body.event_source_url, 512);

    const userData: Record<string, unknown> = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      ...(userAgent ? { client_user_agent: String(userAgent).slice(0, 512) } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      country: [sha256("br")],
    };

    const emHash = sha256(capStr(body.email, 255));
    const phHash = sha256(normalizePhone(capStr(body.phone, 32)));
    const fnHash = sha256(firstName);
    const lnHash = sha256(lastName);

    if (emHash) userData.em = [emHash];
    if (phHash) userData.ph = [phHash];
    if (fnHash) userData.fn = [fnHash];
    if (lnHash) userData.ln = [lnHash];

    const rawCustom =
      body.custom_data && typeof body.custom_data === "object" && !Array.isArray(body.custom_data)
        ? (body.custom_data as Record<string, unknown>)
        : undefined;

    const safeCustom: Record<string, unknown> | undefined = rawCustom
      ? {
          ...(typeof rawCustom.content_name === "string"
            ? { content_name: rawCustom.content_name.slice(0, 120) }
            : {}),
          ...(typeof rawCustom.content_type === "string"
            ? { content_type: rawCustom.content_type.slice(0, 40) }
            : {}),
          ...(typeof rawCustom.currency === "string" ? { currency: rawCustom.currency.slice(0, 8) } : {}),
          ...(typeof rawCustom.value === "number" && Number.isFinite(rawCustom.value)
            ? { value: rawCustom.value }
            : {}),
          ...(typeof rawCustom.num_items === "number" && Number.isFinite(rawCustom.num_items)
            ? { num_items: rawCustom.num_items }
            : {}),
          ...(typeof rawCustom.step === "string" ? { step: rawCustom.step.slice(0, 40) } : {}),
          ...(typeof rawCustom.order_id === "string" ? { order_id: rawCustom.order_id.slice(0, 80) } : {}),
        }
      : undefined;

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          ...(eventId ? { event_id: eventId } : {}),
          ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
          action_source: "website",
          user_data: userData,
          ...(safeCustom && Object.keys(safeCustom).length > 0 ? { custom_data: safeCustom } : {}),
        },
      ],
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    const fbRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    res.status(fbRes.ok ? 200 : 502).json({ ok: fbRes.ok });
  } catch {
    res.status(500).json({ ok: false });
  }
}
