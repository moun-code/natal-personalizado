interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

/**
 * Proxy na Vercel para receber webhooks da Cakto (produto principal + Order Bumps)
 * e repassar com segurança para o Google Apps Script (GOOGLE_SCRIPT_WEBHOOK_URL),
 * evitando falhas de redirecionamento 302 no cliente HTTP da Cakto.
 */
export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === "GET") {
    res.status(200).json({ ok: true, endpoint: "cakto-webhook" });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "method_not_allowed" });
    return;
  }

  const baseWebhookUrl = (process.env.GOOGLE_SCRIPT_WEBHOOK_URL || "").trim();
  if (!baseWebhookUrl || !baseWebhookUrl.startsWith("https://script.google.com/")) {
    res.status(500).json({ ok: false, error: "missing_google_script_webhook_url" });
    return;
  }

  try {
    const rawStr =
      typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body || {});

    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawStr) as Record<string, unknown>;
    } catch {
      res.status(400).json({ ok: false, error: "invalid_json" });
      return;
    }

    // Nunca permite que um webhook externo finja ser "site_order"
    if (parsed.source === "site_order") {
      delete parsed.source;
    }

    // Repassa ?key=... da URL da Cakto para o Google Apps Script, se existir
    const keyParamRaw = req.query?.key;
    const keyParam = Array.isArray(keyParamRaw) ? keyParamRaw[0] : keyParamRaw;
    let targetUrl = baseWebhookUrl;
    if (keyParam) {
      const sep = targetUrl.includes("?") ? "&" : "?";
      targetUrl = `${targetUrl}${sep}key=${encodeURIComponent(String(keyParam))}`;
    }

    const upRes = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(parsed),
      redirect: "follow",
    });

    const upText = await upRes.text();
    if (upText.includes("ppConfig") || upText.includes("ServiceLogin") || upText.trim().startsWith("<!DOCTYPE")) {
      res.status(502).json({
        ok: false,
        error: "google_script_auth_required",
        message:
          "A implantação do Google Apps Script ainda está exigindo login do Google. Crie uma Nova Implantação como 'Qualquer pessoa' e atualize GOOGLE_SCRIPT_WEBHOOK_URL na Vercel.",
      });
      return;
    }

    let upJson: unknown = { ok: upRes.ok };
    try {
      upJson = JSON.parse(upText);
    } catch {
      // Se não for JSON válido mas retornou 200, considera ok
    }

    res.status(upRes.ok ? 200 : 502).json(upJson);
  } catch {
    res.status(500).json({ ok: false, error: "internal_error" });
  }
}
