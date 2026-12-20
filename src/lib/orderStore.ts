import QRCode from "qrcode";
import { getSiteConfig } from "@/config/siteConfig";
import { generateSantaLetter } from "@/lib/letterGenerator";
import type { Selecoes } from "@/config/opcoes";

export type ToneType = "Carinhoso" | "Engraçado" | "Motivacional";
export type PackageType = "video" | "magico" | "completo";
export type BumpKey = "certificate" | "christmas_call" | "audio" | "extra_child" | "print_kit";

export type ChildGender = "Menino" | "Menina";

export interface ChildOrderProfile {
  id: string;
  childName: string;
  childAge: number;
  childGender?: ChildGender | "";
  childLetter?: string;
  giftWish: string;
  behaviorNote: string;
  noteSender?: string;
  note?: string;
  /** Códigos das opções escolhidas (o painel monta o vídeo por eles). */
  selecoes?: Selecoes;
  tone: ToneType;
  scriptText: string;
  approved: boolean;
  regenerationCount: number;
}

export interface OrderRecord {
  orderId: string;
  accessToken: string;
  createdAt: number;
  status: "draft" | "awaiting_payment" | "paid" | "delivered";
  language: string;
  country: string;
  dialCode: string;
  customerName: string;
  relationship?: string;
  customerEmail: string;
  /** E-mail alternativo (opcional): o painel tenta nele se o principal falhar. */
  customerEmail2?: string;
  phone: string;
  whatsappOptIn: boolean;
  consent: boolean;
  package: PackageType;
  bumps: Record<BumpKey, boolean>;
  callSchedule: { day: "24" | "25"; time: string; linkToken: string };
  exitOfferAccepted: boolean;
  upsellCountdownPaid: boolean;
  upsellCallPaid: boolean;
  upsellStage: "countdown" | "call" | "done";
  children: ChildOrderProfile[];
  pixCharge?: {
    payload: string;
    imageBase64: string;
    amount: number;
    expiresAt: string;
  } | null;
  review?: {
    rating: number;
    comment: string;
    firstName: string;
    consent: boolean;
  } | null;
}

const ORDERS_STORAGE_KEY = "mpn:orders-v1";
export const LAST_ORDER_KEY = "mpn:last-order";
export const SESSION_SUMMARY_KEY = "mpn:session-order-summary";

function uuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadAllOrders(): Record<string, OrderRecord> {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAllOrders(map: Record<string, OrderRecord>): void {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function getOrder(orderId?: string | null): OrderRecord | null {
  const id = orderId || localStorage.getItem(LAST_ORDER_KEY);
  if (!id) return null;
  const all = loadAllOrders();
  return all[id] || null;
}

export function createMockOrder(orderId = "demo-order", paid = false): OrderRecord {
  const letter = `Querida Helena,
Aqui do Polo Norte, separei um tempinho só para você...
As luzes da minha oficina brilharam mais forte hoje quando os duendes trouxeram o grande Livro Dourado até a minha mesa. Eu coloquei meus óculos, tomei um gole de chocolate quente e abri bem na página com o seu nome, Helena!
Meu coração ficou quentinho aqui no meio da neve quando descobri que neste ano você aprendeu a ler e cuidou com muito carinho do seu irmãozinho. Que coisa linda! Os duendes ficaram tão felizes que até deram pulinhos de alegria pela oficina!
Eu já anotei o seu pedido especial: a sua tão sonhada Bicicleta rosa. Os duendes já estão separando as melhores peças para aprontar tudo a tempo do Natal!
Continue sendo essa menina doce, cheia de imaginação e amor no coração.
Com todo o meu carinho natalino,
Papai Noel 🎅`;

  const order: OrderRecord = {
    orderId,
    accessToken: "demo-token",
    createdAt: Date.now(),
    status: paid ? "paid" : "awaiting_payment",
    language: "pt",
    country: "Brasil",
    dialCode: "+55",
    customerName: "Camila Silva",
    customerEmail: "camila@exemplo.com",
    phone: "(11) 99999-9999",
    whatsappOptIn: true,
    consent: true,
    package: "video",
    bumps: {
      certificate: true,
      christmas_call: true,
      audio: false,
      extra_child: false,
      print_kit: true,
    },
    callSchedule: {
      day: "24",
      time: "20:00",
      linkToken: "demo-call-token",
    },
    exitOfferAccepted: false,
    upsellCountdownPaid: false,
    upsellCallPaid: false,
    upsellStage: "countdown",
    children: [
      {
        id: "child-1",
        childName: "Helena",
        childAge: 6,
        giftWish: "Bicicleta rosa",
        behaviorNote: "Aprendeu a ler e cuidou com muito carinho do irmãozinho",
        note: "Mamãe e papai têm muito orgulho de você!",
        tone: "Carinhoso",
        scriptText: letter,
        approved: true,
        regenerationCount: 0,
      },
    ],
  };

  const all = loadAllOrders();
  all[orderId] = order;
  saveAllOrders(all);
  try {
    localStorage.setItem(LAST_ORDER_KEY, orderId);
  } catch {}

  return order;
}

export function getOrderOrDefault(orderId?: string | null, forcePaid = false): OrderRecord {
  const existing = getOrder(orderId);
  if (existing) {
    if (forcePaid && existing.status !== "paid") {
      existing.status = "paid";
    }
    return existing;
  }
  return createMockOrder(orderId || "demo-order", forcePaid);
}

export function getAllOrdersList(): OrderRecord[] {
  return Object.values(loadAllOrders()).sort((a, b) => b.createdAt - a.createdAt);
}

export function getOrderByCallToken(token: string): OrderRecord | null {
  const all = Object.values(loadAllOrders());
  return all.find((o) => o.callSchedule.linkToken === token || o.orderId === token) || null;
}

export function computeOrderTotal(order: OrderRecord): number {
  const cfg = getSiteConfig();
  let base = order.exitOfferAccepted ? cfg.prices.exitOfferPix : cfg.prices[order.package];
  if (order.children.length > 1) {
    base += (order.children.length - 1) * cfg.prices.extraChild;
  }
  if (order.package === "video") {
    if (order.bumps.certificate) base += cfg.prices.certificate * order.children.length;
    if (order.bumps.christmas_call) base += cfg.prices.christmasCall;
    if (order.bumps.audio) base += cfg.prices.audio;
    if (order.bumps.print_kit) base += cfg.prices.printKit;
  } else if (order.package === "magico") {
    if (order.bumps.christmas_call) base += cfg.prices.christmasCall;
    if (order.bumps.print_kit) base += cfg.prices.printKit;
  }
  return Math.round(base * 100) / 100;
}

export async function createOrder(input: {
  childName: string;
  childAge: number;
  childGender?: ChildGender | "";
  childLetter?: string;
  giftWish: string;
  behaviorNote: string;
  noteSender?: string;
  note?: string;
  selecoes?: Selecoes;
  tone?: ToneType;
  beliefIndex?: number;
  extraChildren?: Array<{
    childName: string;
    childAge: number;
    giftWish: string;
    behaviorNote: string;
    tone: ToneType;
  }>;
  language?: string;
  country?: string;
  dialCode?: string;
  customerName: string;
  relationship?: string;
  customerEmail: string;
  customerEmail2?: string;
  phone: string;
  consent: boolean;
  preGeneratedLetter?: string;
  autoApprove?: boolean;
}): Promise<OrderRecord> {
  const orderId = uuid();
  const accessToken = uuid();
  const resolvedNoteSender = (input.noteSender ?? input.relationship ?? "").trim();
  const mainLetter =
    input.preGeneratedLetter ||
    (await generateSantaLetter({
      childName: input.childName,
      childAge: input.childAge,
      childGender: input.childGender,
      childLetter: input.childLetter,
      giftWish: input.giftWish,
      behaviorNote: input.behaviorNote,
      noteSender: resolvedNoteSender,
      note: input.note,
      tone: input.tone || "Carinhoso",
      beliefIndex: input.beliefIndex,
      variantIndex: 0,
    }));

  const children: ChildOrderProfile[] = [
    {
      id: uuid(),
      childName: input.childName.trim(),
      childAge: input.childAge,
      childGender: input.childGender || "",
      childLetter: input.childLetter?.trim() || "",
      giftWish: input.giftWish.trim(),
      behaviorNote: input.behaviorNote.trim(),
      noteSender: resolvedNoteSender,
      note: input.note?.trim(),
      selecoes: input.selecoes,
      tone: input.tone || "Carinhoso",
      scriptText: mainLetter,
      approved: !!input.autoApprove,
      regenerationCount: 0,
    },
  ];

  for (const ex of input.extraChildren || []) {
    const exLetter = await generateSantaLetter({
      childName: ex.childName,
      childAge: ex.childAge,
      giftWish: ex.giftWish,
      behaviorNote: ex.behaviorNote,
      tone: ex.tone,
      variantIndex: 1,
    });
    children.push({
      id: uuid(),
      childName: ex.childName.trim(),
      childAge: ex.childAge,
      giftWish: ex.giftWish.trim(),
      behaviorNote: ex.behaviorNote.trim(),
      tone: ex.tone,
      scriptText: exLetter,
      approved: !!input.autoApprove,
      regenerationCount: 0,
    });
  }

  let savedPkg: PackageType = "video";
  try {
    const p = localStorage.getItem("mpn:br-package");
    if (p === "video" || p === "magico" || p === "completo") savedPkg = p;
  } catch {}

  const record: OrderRecord = {
    orderId,
    accessToken,
    createdAt: Date.now(),
    status: input.autoApprove ? "awaiting_payment" : "draft",
    language: input.language || "pt-BR",
    country: input.country || "Brasil",
    dialCode: input.dialCode || "+55",
    customerName: input.customerName.trim(),
    relationship: input.relationship?.trim() || "",
    customerEmail: input.customerEmail.trim(),
    customerEmail2: input.customerEmail2?.trim() || "",
    phone: input.phone.trim(),
    whatsappOptIn: !!input.phone.replace(/\D/g, ""),
    consent: input.consent,
    package: savedPkg,
    bumps: {
      certificate: false,
      christmas_call: false,
      audio: false,
      extra_child: false,
      print_kit: false,
    },
    callSchedule: {
      day: "24",
      time: "23:30",
      linkToken: uuid().slice(0, 12),
    },
    exitOfferAccepted: false,
    upsellCountdownPaid: false,
    upsellCallPaid: false,
    upsellStage: "countdown",
    children,
    pixCharge: null,
    review: null,
  };

  const all = loadAllOrders();
  all[orderId] = record;
  saveAllOrders(all);

  try {
    localStorage.setItem(`mpn:access:${orderId}`, accessToken);
    localStorage.setItem(LAST_ORDER_KEY, orderId);
    sessionStorage.setItem(
      SESSION_SUMMARY_KEY,
      JSON.stringify({
        orderId,
        childName: record.children[0].childName,
        childAge: record.children[0].childAge,
        giftWish: record.children[0].giftWish,
        behaviorNote: record.children[0].behaviorNote,
        tone: record.children[0].tone,
        language: record.language,
        customerName: record.customerName,
        customerEmail: record.customerEmail,
        phone: record.phone,
        country: record.country,
        status: record.status,
      })
    );
    sessionStorage.setItem(`chamada-letter:${orderId}`, mainLetter.slice(0, 2000));
  } catch {}

  return record;
}

export function updateOrder(orderId: string, updater: (prev: OrderRecord) => OrderRecord): OrderRecord | null {
  const all = loadAllOrders();
  const existing = all[orderId];
  if (!existing) return null;
  const updated = updater(existing);
  all[orderId] = updated;
  saveAllOrders(all);
  return updated;
}

export async function regenerateChildLetter(orderId: string, childId?: string): Promise<OrderRecord | null> {
  const order = getOrder(orderId);
  if (!order) return null;
  const target = order.children.find((c) => c.id === childId) || order.children[0];
  if (!target || target.regenerationCount >= 3) return order;

  const nextCount = target.regenerationCount + 1;
  const nextScript = await generateSantaLetter({
    childName: target.childName,
    childAge: target.childAge,
    giftWish: target.giftWish,
    behaviorNote: target.behaviorNote,
    note: target.note,
    tone: target.tone,
    variantIndex: nextCount,
  });

  return updateOrder(orderId, (prev) => ({
    ...prev,
    children: prev.children.map((c) =>
      c.id === target.id ? { ...c, scriptText: nextScript, regenerationCount: nextCount } : c
    ),
  }));
}

export async function addExtraChildToOrder(
  orderId: string,
  child: { childName: string; childAge?: number; giftWish?: string; behaviorNote: string; tone?: ToneType }
): Promise<OrderRecord | null> {
  const scriptText = await generateSantaLetter({
    childName: child.childName,
    childAge: child.childAge || 6,
    giftWish: child.giftWish || "um presente especial de Natal",
    behaviorNote: child.behaviorNote,
    tone: child.tone || "Carinhoso",
    variantIndex: 1,
  });
  return updateOrder(orderId, (prev) => ({
    ...prev,
    status: "draft",
    pixCharge: null,
    children: [
      ...prev.children,
      {
        id: uuid(),
        childName: child.childName.trim(),
        childAge: child.childAge || 6,
        giftWish: (child.giftWish || "um presente surpresa").trim(),
        behaviorNote: child.behaviorNote.trim(),
        tone: child.tone || "Carinhoso",
        scriptText,
        approved: false,
        regenerationCount: 0,
      },
    ],
  }));
}

function crc16Ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

export function buildPixPayload(amount: number, txid = "NOELMAGICO"): string {
  const cfg = getSiteConfig();
  const key = cfg.pixKey || "contato@papainoelmagico.com.br";
  const name = (cfg.pixMerchantName || "PAPAI NOEL MAGICO").slice(0, 25).toUpperCase();
  const city = (cfg.pixMerchantCity || "SAO PAULO").slice(0, 15).toUpperCase();
  const merchantAccount = emvField("00", "br.gov.bcb.pix") + emvField("01", key);
  const cleanTx = txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "NOEL";
  const body =
    emvField("00", "01") +
    emvField("26", merchantAccount) +
    emvField("52", "0000") +
    emvField("53", "986") +
    emvField("54", amount.toFixed(2)) +
    emvField("58", "BR") +
    emvField("59", name) +
    emvField("60", city) +
    emvField("62", emvField("05", cleanTx)) +
    "6304";
  return body + crc16Ccitt(body);
}

export async function createPixChargeForOrder(orderId: string, customAmount?: number) {
  const order = getOrder(orderId);
  if (!order) throw new Error("Pedido não encontrado.");
  const amount = customAmount ?? computeOrderTotal(order);
  const payload = buildPixPayload(amount, order.orderId.slice(0, 12));
  const dataUrl = await QRCode.toDataURL(payload, { width: 320, margin: 1 });
  const imageBase64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const charge = { payload, imageBase64, amount, expiresAt };
  updateOrder(orderId, (prev) => ({ ...prev, pixCharge: charge }));
  return charge;
}

export function formatPhoneMask(raw: string, dial = "+55"): string {
  const digits = raw.replace(/\D/g, "").slice(0, 15);
  if (dial === "+55") {
    if (digits.length <= 2) return digits.length ? `(${digits}` : "";
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }
  return digits.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
}

export function isValidWhatsappPhone(raw: string, dial = "+55"): boolean {
  let digits = raw.replace(/\D/g, "");
  if (dial === "+55") {
    if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
      digits = digits.slice(2);
    }
    if (digits.length !== 10 && digits.length !== 11) return false;
    if (/^(\d)\1+$/.test(digits)) return false;
    const ddd = parseInt(digits.slice(0, 2), 10);
    if (ddd < 11 || ddd > 99) return false;
    if (digits.length === 11 && digits[2] !== "9") return false;
    return true;
  }
  return digits.length >= 8 && digits.length <= 15 && !/^(\d)\1+$/.test(digits);
}

export function formatCpfMask(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function isValidCpf(raw: string): boolean {
  const cpf = raw.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  for (const t of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < t; i++) sum += Number(cpf[i]) * (t + 1 - i);
    const rem = ((sum * 10) % 11) % 10;
    if (rem !== Number(cpf[t])) return false;
  }
  return true;
}
