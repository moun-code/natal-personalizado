interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

function capStr(val: unknown, max = 300): string {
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

/**
 * Proxy seguro na Vercel para salvar pedidos no Google Sheets sem expor a URL do Google Apps Script
 * no JavaScript público e bloqueando qualquer tentativa de falsificar eventos de pagamento aprovado.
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
        ? req.body.length <= 32768
          ? JSON.parse(req.body)
          : {}
        : req.body || {};

    const b = rawBody as Record<string, unknown>;
    const orderId = capStr(b.orderId, 80);
    if (!orderId) {
      res.status(400).json({ ok: false });
      return;
    }

    // Força source: "site_order" no servidor — impossibilita enviar status "paid" pelo navegador!
    const noteSenderVal = capStr(b.noteSender || b.relationship, 80);
    const safePayload = {
      source: "site_order",
      orderId,
      createdAt: capStr(b.createdAt, 64),
      customerName: capStr(b.customerName, 120),
      relationship: noteSenderVal,
      noteSender: noteSenderVal,
      customerEmail: capStr(b.customerEmail, 255),
      customerEmail2: capStr(b.customerEmail2, 255),
      phone: capStr(b.phone, 40),
      package: capStr(b.package, 30),
      total: typeof b.total === "number" && Number.isFinite(b.total) ? b.total : 24.9,
      childName: capStr(b.childName, 80),
      childAge: typeof b.childAge === "number" ? b.childAge : capStr(b.childAge, 10),
      childGender: capStr(b.childGender, 20),
      childLetter: capStr(b.childLetter, 2500),
      giftWish: capStr(b.giftWish, 200),
      behaviorNote: capStr(b.behaviorNote, 500),
      note: capStr(b.note, 200),
      selecoes: capStr(b.selecoes, 600),
      tone: capStr(b.tone, 30),
      letterText: capStr(b.letterText, 4000),
      visitorId: capStr(b.visitorId, 80),
      utm_source: capStr(b.utm_source, 120),
      utm_campaign: capStr(b.utm_campaign, 160),
      utm_term: capStr(b.utm_term, 160),
      utm_content: capStr(b.utm_content, 160),
    };

    // Cópia direta para o painel: se a planilha estiver lotada e perder o pedido, os dados da criança não somem.
    const painelUrl = process.env.PAINEL_URL || "https://operacao.crazymanpromos.tech";
    const copia = fetch(`${painelUrl}/api/pedido-site`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(safePayload),
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.ok, () => false);

    const planilha = fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(safePayload),
    })
      // o Apps Script responde 200 até quando falha: só vale o {"ok":true} do corpo
      .then(async (r) => r.ok && ((await r.json()) as { ok?: boolean }).ok === true)
      .catch(() => false);

    const [noPainel, naPlanilha] = await Promise.all([copia, planilha]);
    if (!noPainel || !naPlanilha) console.error("order-sync falhou", { orderId, noPainel, naPlanilha });
    const ok = noPainel || naPlanilha;
    res.status(ok ? 200 : 502).json({ ok });
  } catch {
    res.status(500).json({ ok: false });
  }
}
