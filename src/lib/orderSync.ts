import { getSiteConfig } from "@/config/siteConfig";
import { computeOrderTotal, OrderRecord } from "@/lib/orderStore";
import { getOrCreateVisitorId, getSavedUtmParams } from "@/lib/tracking";

const FALLBACK_CAKTO_URL = "https://pay.cakto.com.br/352cat3_1368528";

export function buildCaktoCheckoutUrl(baseUrl: string, order: OrderRecord): string {
  // Garante apenas URLs HTTPS válidas (impede javascript: ou redirecionamento malicioso)
  let safeBase = (baseUrl || "").trim();
  if (!/^https:\/\//i.test(safeBase)) {
    safeBase = FALLBACK_CAKTO_URL;
  }

  const sep = safeBase.includes("?") ? "&" : "?";
  const phoneDigits = (order.phone || "").replace(/\D/g, "");
  const normalizedPhone =
    phoneDigits && !phoneDigits.startsWith("55") && (phoneDigits.length === 10 || phoneDigits.length === 11)
      ? `55${phoneDigits}`
      : phoneDigits;
  const params = new URLSearchParams();
  if (order.customerName) params.set("name", order.customerName.trim());
  if (order.customerEmail) {
    const cleanEmail = order.customerEmail.trim();
    params.set("email", cleanEmail);
    params.set("confirmEmail", cleanEmail);
  }
  if (normalizedPhone) params.set("phone", normalizedPhone);
  params.set("sck", order.orderId);
  params.set("src", order.orderId);
  params.set("ref", order.orderId);

  const utms = getSavedUtmParams();
  for (const [k, v] of Object.entries(utms)) {
    if (v && !params.has(k)) {
      params.set(k, v);
    }
  }
  return `${safeBase}${sep}${params.toString()}`;
}

export async function syncOrderToCloud(order: OrderRecord): Promise<void> {
  const firstChild = order.children[0];
  const noteSender = (firstChild?.noteSender || order.relationship || "").trim();
  const utms = getSavedUtmParams();
  const payload = {
    source: "site_order",
    orderId: order.orderId,
    createdAt: new Date(order.createdAt).toISOString(),
    customerName: order.customerName,
    relationship: noteSender,
    noteSender,
    customerEmail: order.customerEmail,
    customerEmail2: order.customerEmail2 || "",
    phone: order.phone,
    package: order.package,
    total: computeOrderTotal(order),
    childName: firstChild?.childName ?? "",
    childAge: firstChild?.childAge ?? "",
    childGender: firstChild?.childGender ?? "",
    childLetter: firstChild?.childLetter ?? "",
    giftWish: firstChild?.giftWish ?? "",
    behaviorNote: firstChild?.behaviorNote ?? "",
    note: firstChild?.note ?? "",
    selecoes: firstChild?.selecoes ? JSON.stringify(firstChild.selecoes) : "",
    tone: firstChild?.tone ?? "Carinhoso",
    letterText: firstChild?.scriptText ?? "",
    childrenCount: order.children.length,
    visitorId: getOrCreateVisitorId(),
    utm_source: utms.utm_source || "",
    utm_campaign: utms.utm_campaign || "",
    utm_term: utms.utm_term || "",
    utm_content: utms.utm_content || "",
  };

  // Em produção na Vercel: usa o proxy serverless /api/order-sync (não expõe URL do Google Script no frontend!)
  try {
    const res = await fetch("/api/order-sync", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as { skipped?: boolean } | null;
      if (!json?.skipped) return;
    }
  } catch {
    // Em ambiente local (vite dev sem Vercel CLI), cai para o fallback abaixo apenas se configurado localmente
  }

  // Fallback exclusivo para testes em localhost caso orderSyncWebhookUrl tenha sido preenchido no /admin local
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  if (!isLocalhost) return;

  const localWebhook = (getSiteConfig().orderSyncWebhookUrl || "").trim();
  if (!localWebhook.startsWith("https://script.google.com/")) return;

  try {
    await fetch(localWebhook, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
  } catch {}
}
