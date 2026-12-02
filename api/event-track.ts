interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

function capStr(val: unknown, max = 200): string {
  return typeof val === "string" ? val.trim().slice(0, max) : "";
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

const ALLOWED_EVENTS = new Set([
  "visita",
  "rolou_oferta",
  "inicio_formulario",
  "formulario_enviado",
  "checkout",
]);

/**
 * Proxy leve na Vercel para registrar o funil de eventos dos visitantes na aba "Eventos" do Google Sheets.
 */
export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false });
    return;
  }

  if (!isOriginAllowed(req.headers)) {
    res.status(403).json({ ok: false });
    return;
  }

  const webhookUrl = (process.env.GOOGLE_SCRIPT_WEBHOOK_URL || "").trim();
  if (!webhookUrl || !webhookUrl.startsWith("https://script.google.com/")) {
    res.status(200).json({ ok: true, skipped: true });
    return;
  }

  try {
    const rawBody =
      typeof req.body === "string"
        ? req.body.length <= 8192
          ? JSON.parse(req.body)
          : {}
        : req.body || {};

    const b = rawBody as Record<string, unknown>;
    const visitorId = capStr(b.visitorId, 80);
    const event = capStr(b.event, 40);
    if (!visitorId || !ALLOWED_EVENTS.has(event)) {
      res.status(400).json({ ok: false });
      return;
    }

    const safePayload = {
      source: "site_event",
      visitorId,
      event,
      detail: capStr(b.detail, 160),
      utm_source: capStr(b.utm_source, 120),
      utm_medium: capStr(b.utm_medium, 120),
      utm_campaign: capStr(b.utm_campaign, 160),
      utm_term: capStr(b.utm_term, 160),
      utm_content: capStr(b.utm_content, 160),
    };

    const upRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(safePayload),
    });

    res.status(upRes.ok ? 200 : 502).json({ ok: upRes.ok });
  } catch {
    res.status(500).json({ ok: false });
  }
}
