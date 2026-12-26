/**
 * ============================================================================
 * GOOGLE APPS SCRIPT — PLANILHA DE PEDIDOS + WEBHOOK CAKTO (BLINDADO v2)
 * ============================================================================
 * Planilha: "Pedidos Cartas e Dados Clientes - Papai Noel"
 * 100% Gratuito • Sem servidor • Proteção Anti-Fraude, Anti-Duplicidade e Order Bumps
 *
 * COMO ATUALIZAR NO GOOGLE APPS SCRIPT:
 * 1. Na sua Planilha do Google -> Extensões -> Apps Script -> substitua o código por este
 * 2. Confira SEU_EMAIL_DE_NOTIFICACAO e CHAVE_SECRETA_WEBHOOK_CAKTO abaixo
 * 3. Clique em "Implantar" -> "Gerenciar implantações" -> Editar (ícone de lápis) ->
 *    Versão: "Nova versão" -> Implantar.
 * 4. Na CAKTO (Integrações -> Webhooks):
 *    Marque os eventos: Compra Aprovada, Pix/Boleto Gerado (Aguardando Pagamento) e Reembolso/Chargeback
 *    para o produto principal e também para os produtos de Order Bump ("Kit de desenhos de Natal" e "Certificado do Polo Norte").
 */

// ==================== CONFIGURAÇÕES (EDITE APENAS LÁ NO APPS SCRIPT) ====================
const SEU_EMAIL_DE_NOTIFICACAO = "SEU_EMAIL_AQUI@gmail.com";
const CHAVE_SECRETA_WEBHOOK_CAKTO = ""; // Ex.: "noel_seguro_9872" -> use ?key=noel_seguro_9872 na URL da Cakto
const ENVIAR_CARTA_AUTOMATICA_PARA_CLIENTE = true;
const NOME_DA_ABA = "Pedidos";
const NOME_ABA_ORDER_BUMPS = "Order Bumps";
const NOME_ABA_LOG_WEBHOOKS = "Log Webhooks";
const NOME_ABA_EVENTOS = "Eventos";
// ========================================================================================

// 15 colunas originais intactas (1..15) + 9 de controle/bumps (16..24) + 5 de rastreio (25..29) + 5 códigos das opções do funil (30..34)
const COLUNAS = [
  "Data Criação",        // 1  (idx 0)
  "Order ID",            // 2  (idx 1)
  "Status",              // 3  (idx 2)
  "Nome Responsável",    // 4  (idx 3)
  "E-mail",              // 5  (idx 4)
  "WhatsApp",            // 6  (idx 5)
  "Nome Criança",        // 7  (idx 6)
  "Idade",               // 8  (idx 7)
  "Presente",            // 9  (idx 8)
  "Conquista",           // 10 (idx 9)
  "Recado",              // 11 (idx 10) -> apenas a mensagem
  "Carta Completa",      // 12 (idx 11)
  "Valor (R$)",          // 13 (idx 12)
  "Pago Em",             // 14 (idx 13)
  "E-mail Enviado",      // 15 (idx 14)
  "Gênero da Criança",   // 16 (idx 15) -> Menino / Menina
  "Cartinha da Criança", // 17 (idx 16) -> texto escrito pela criança
  "Quem Manda o Recado", // 18 (idx 17) -> ex.: Mamãe, Papai, Vovó Ana
  "Kit Desenhos",        // 19 (idx 18) -> SIM / NÃO
  "Certificado",         // 20 (idx 19) -> SIM / NÃO
  "Order Bumps",         // 21 (idx 20) -> lista dos nomes dos order bumps pagos
  "Status Produção",     // 22 (idx 21) -> vazio para controle externo
  "Cliente Confirmou",   // 23 (idx 22) -> vazio para controle externo
  "Data Entrega",        // 24 (idx 23) -> vazio para controle externo
  "ID Visitante",        // 25 (idx 24) -> código anônimo do visitante
  "utm_source",          // 26 (idx 25)
  "utm_campaign",        // 27 (idx 26)
  "utm_term",            // 28 (idx 27)
  "utm_content",         // 29 (idx 28)
  "idade_cod",           // 30 (idx 29) -> 1..12 ou mais12
  "presente_cod",        // 31 (idx 30) -> código do presente ou surpresa
  "conquista_cod",       // 32 (idx 31) -> até 2 códigos, separados por vírgula
  "remetente_cod",       // 33 (idx 32) -> mamae, papai, vovo...
  "combinado_cod",       // 34 (idx 33) -> até 3 códigos, separados por vírgula (pode ficar vazio)
];

const COLUNAS_ORDER_BUMPS = [
  "Data",                      // 1 (idx 0)
  "Order ID",                  // 2 (idx 1)
  "ID da Transação/Checkout",  // 3 (idx 2)
  "Nome do Produto",           // 4 (idx 3)
  "Valor",                     // 5 (idx 4)
  "E-mail",                    // 6 (idx 5)
  "WhatsApp",                  // 7 (idx 6)
  "Status",                    // 8 (idx 7) -> PAGO / AGUARDANDO PAGAMENTO / REEMBOLSADO
];

const COLUNAS_LOG_WEBHOOKS = [
  "Data",            // 1 (idx 0)
  "Tipo de Evento",  // 2 (idx 1)
  "Produto",         // 3 (idx 2)
  "Order ID",        // 4 (idx 3)
  "E-mail",          // 5 (idx 4)
  "Telefone",        // 6 (idx 5)
  "JSON Completo",   // 7 (idx 6)
];

const COLUNAS_EVENTOS = [
  "Data",          // 1 (idx 0)
  "ID Visitante",  // 2 (idx 1)
  "Evento",        // 3 (idx 2)
  "Detalhe",       // 4 (idx 3)
  "utm_source",    // 5 (idx 4)
  "utm_medium",    // 6 (idx 5)
  "utm_campaign",  // 7 (idx 6)
  "utm_term",      // 8 (idx 7)
  "utm_content",   // 9 (idx 8)
];

/**
 * ▶ CLIQUE EM "EXECUTAR" NESTA FUNÇÃO NO APPS SCRIPT PARA CRIAR/ATUALIZAR
 * IMEDIATAMENTE TODAS AS ABAS ("Pedidos", "Order Bumps", "Log Webhooks" E "Eventos")
 * E AS NOVAS COLUNAS NA SUA PLANILHA!
 */
function inicializarPlanilha() {
  const mainSheet = getOrCreateSheet();
  const bumpsSheet = getOrCreateOrderBumpsSheet();
  const logsSheet = getOrCreateLogWebhooksSheet();
  const eventosSheet = getOrCreateEventosSheet();
  reconciliarOrderBumpsComPedidos();
  return {
    ok: true,
    abas: [mainSheet.getName(), bumpsSheet.getName(), logsSheet.getName(), eventosSheet.getName()],
    totalColunasPrincipal: COLUNAS.length,
  };
}

function onOpen() {
  try {
    inicializarPlanilha();
  } catch (e) {}
}

// Impede injeção de fórmulas (=, +, -, @) nas células do Google Sheets
function sanitizeCell(val) {
  const s = String(val === undefined || val === null ? "" : val).trim();
  if (/^[=+\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function nowFormatted() {
  return Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm:ss");
}

function parseBrDateTime(val) {
  if (!val) return 0;
  if (Object.prototype.toString.call(val) === "[object Date]") {
    return val.getTime();
  }
  const s = String(val).trim();
  // Formato dd/MM/yyyy HH:mm:ss
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    return new Date(
      Number(m[3]),
      Number(m[2]) - 1,
      Number(m[1]),
      Number(m[4] || 0),
      Number(m[5] || 0),
      Number(m[6] || 0)
    ).getTime();
  }
  const parsed = Date.parse(s);
  return isNaN(parsed) ? 0 : parsed;
}

function normalizePhoneKey(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }
  // Últimos 10 ou 11 dígitos (DDD + número)
  if (digits.length > 11) {
    digits = digits.slice(-11);
  }
  return digits;
}

function ensureSheetWithHeaders(sheetName, headers, isMainSheet) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  // Se for a aba principal e o usuário tiver renomeado a aba, procura a aba que já tem "Order ID" na coluna B
  if (!sheet && isMainSheet) {
    const allSheets = ss.getSheets();
    for (let s = 0; s < allSheets.length; s++) {
      const candidate = allSheets[s];
      if (candidate.getLastRow() >= 1 && candidate.getLastColumn() >= 2) {
        const b1 = String(candidate.getRange(1, 2).getValue() || "").trim();
        if (b1 === "Order ID") {
          sheet = candidate;
          break;
        }
      }
    }
  }
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else {
    // Garante que novas colunas adicionadas ao final apareçam no cabeçalho sem apagar nada
    const currentLastCol = Math.max(sheet.getLastColumn(), headers.length);
    const headerRow = sheet.getRange(1, 1, 1, currentLastCol).getValues()[0];
    for (let i = 0; i < headers.length; i++) {
      const existingHeader = String(headerRow[i] || "").trim();
      if (!existingHeader) {
        sheet.getRange(1, i + 1).setValue(headers[i]).setFontWeight("bold");
      }
    }
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateSheet() {
  return ensureSheetWithHeaders(NOME_DA_ABA, COLUNAS, true);
}

function getOrCreateOrderBumpsSheet() {
  return ensureSheetWithHeaders(NOME_ABA_ORDER_BUMPS, COLUNAS_ORDER_BUMPS, false);
}

function getOrCreateLogWebhooksSheet() {
  return ensureSheetWithHeaders(NOME_ABA_LOG_WEBHOOKS, COLUNAS_LOG_WEBHOOKS, false);
}

function getOrCreateEventosSheet() {
  return ensureSheetWithHeaders(NOME_ABA_EVENTOS, COLUNAS_EVENTOS, false);
}

function doGet() {
  const status = inicializarPlanilha();
  return ContentService.createTextOutput(JSON.stringify(status)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (lockErr) {
    // Se não conseguir lock em 20s, prossegue para não perder o evento
  }

  try {
    const raw = (e && e.postData && e.postData.contents) || "{}";
    const body = JSON.parse(raw);

    // 1) Pedido vindo do proxy seguro da Vercel (sempre entra apenas como AGUARDANDO PAGAMENTO)
    if (body.source === "site_order") {
      salvarOuAtualizarPedido(body);
      reconciliarOrderBumpsComPedidos();
      return ContentService.createTextOutput(JSON.stringify({ ok: true, saved: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    // 1b) Evento de funil do visitante vindo do proxy da Vercel -> grava na aba "Eventos"
    if (body.source === "site_event") {
      registrarEventoVisitante(body);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, eventSaved: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    // 2) Webhook vindo da Cakto — valida chave secreta se configurada
    if (CHAVE_SECRETA_WEBHOOK_CAKTO) {
      const keyParam = (e && e.parameter && e.parameter.key) || body.secret || "";
      if (String(keyParam) !== CHAVE_SECRETA_WEBHOOK_CAKTO) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "unauthorized" })).setMimeType(
          ContentService.MimeType.JSON
        );
      }
    }

    // 3) Registra SEMPRE o payload bruto na aba "Log Webhooks" antes de qualquer filtro
    registrarLogWebhook(body, raw);

    // 4) Processa evento principal e/ou Order Bumps
    processarWebhookCakto(body);

    return ContentService.createTextOutput(JSON.stringify({ ok: true, webhook: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(
      ContentService.MimeType.JSON
    );
  } finally {
    try {
      lock.releaseLock();
    } catch (eRelease) {}
  }
}

/** E-mail alternativo do cliente: grava na coluna "E-mail 2" (cria o cabeçalho no fim da aba se ainda não existir).
 *  Só escreve quando veio um valor, então atualizar o pedido depois (pagamento etc.) nunca apaga o que já estava. */
function gravarEmail2(sheet, linha, email2) {
  const valor = sanitizeCell(String(email2 || "").trim().toLowerCase());
  if (!valor) return;
  const ultima = Math.max(sheet.getLastColumn(), 1);
  const cab = sheet.getRange(1, 1, 1, ultima).getValues()[0].map((h) => String(h).trim().toLowerCase());
  let col = cab.indexOf("e-mail 2") + 1;
  if (!col) {
    col = ultima + 1;
    sheet.getRange(1, col).setValue("E-mail 2").setFontWeight("bold");
  }
  sheet.getRange(linha, col).setValue(valor);
}

// "selecoes" chega como string JSON; se vier vazia ou inválida, grava vazio e nunca quebra o pedido
function lerSelecoes(p) {
  let s = {};
  try { s = JSON.parse(p.selecoes || "{}") || {}; } catch (e) { s = {}; }
  const lista = (v) => (Array.isArray(v) ? v.join(",") : v || "");
  return [
    sanitizeCell(s.idade_cod),
    sanitizeCell(s.presente_cod),
    sanitizeCell(lista(s.conquista_cod)),
    sanitizeCell(s.remetente_cod),
    sanitizeCell(lista(s.combinado_cod)),
  ];
}

function salvarOuAtualizarPedido(p) {
  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();
  const orderId = sanitizeCell(p.orderId);
  if (!orderId) return;
  const nowStr = nowFormatted();
  const quemMandaRecado = sanitizeCell(p.noteSender || p.relationship || "");

  const rowData = [
    nowStr,                                                     // 1  Data Criação
    orderId,                                                    // 2  Order ID
    "AGUARDANDO PAGAMENTO",                                     // 3  Status
    sanitizeCell(p.customerName),                               // 4  Nome Responsável
    sanitizeCell(String(p.customerEmail || "").toLowerCase()),  // 5  E-mail
    sanitizeCell(p.phone),                                      // 6  WhatsApp
    sanitizeCell(p.childName),                                  // 7  Nome Criança
    sanitizeCell(p.childAge),                                   // 8  Idade
    sanitizeCell(p.giftWish),                                   // 9  Presente
    sanitizeCell(p.behaviorNote),                               // 10 Conquista
    sanitizeCell(p.note),                                       // 11 Recado (apenas a mensagem)
    sanitizeCell(p.letterText),                                 // 12 Carta Completa
    Number(p.total) || 24.9,                                    // 13 Valor (R$)
    "",                                                         // 14 Pago Em
    "NÃO",                                                      // 15 E-mail Enviado
    sanitizeCell(p.childGender),                                // 16 Gênero da Criança
    sanitizeCell(p.childLetter),                                // 17 Cartinha da Criança
    quemMandaRecado,                                            // 18 Quem Manda o Recado
    "NÃO",                                                      // 19 Kit Desenhos
    "NÃO",                                                      // 20 Certificado
    "",                                                         // 21 Order Bumps
    "",                                                         // 22 Status Produção (vazio)
    "",                                                         // 23 Cliente Confirmou (vazio)
    "",                                                         // 24 Data Entrega (vazio)
    sanitizeCell(p.visitorId),                                  // 25 ID Visitante
    sanitizeCell(p.utm_source),                                 // 26 utm_source
    sanitizeCell(p.utm_campaign),                               // 27 utm_campaign
    sanitizeCell(p.utm_term),                                   // 28 utm_term
    sanitizeCell(p.utm_content),                                // 29 utm_content
  ].concat(lerSelecoes(p));                                     // 30..34 códigos das opções do funil

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]).trim() === orderId) {
      const existing = values[i];
      rowData[0] = existing[0] || nowStr;
      rowData[2] = existing[2] || "AGUARDANDO PAGAMENTO";
      rowData[13] = existing[13] || "";
      rowData[14] = existing[14] || "NÃO";
      rowData[15] = sanitizeCell(p.childGender) || existing[15] || "";
      rowData[16] = sanitizeCell(p.childLetter) || existing[16] || "";
      rowData[17] = quemMandaRecado || existing[17] || "";
      rowData[18] = existing[18] || "NÃO";
      rowData[19] = existing[19] || "NÃO";
      rowData[20] = existing[20] || "";
      rowData[21] = existing[21] || "";
      rowData[22] = existing[22] || "";
      rowData[23] = existing[23] || "";
      rowData[24] = sanitizeCell(p.visitorId) || existing[24] || "";
      rowData[25] = sanitizeCell(p.utm_source) || existing[25] || "";
      rowData[26] = sanitizeCell(p.utm_campaign) || existing[26] || "";
      rowData[27] = sanitizeCell(p.utm_term) || existing[27] || "";
      rowData[28] = sanitizeCell(p.utm_content) || existing[28] || "";
      for (let k = 29; k <= 33; k++) rowData[k] = rowData[k] || existing[k] || "";
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      gravarEmail2(sheet, i + 1, p.customerEmail2);
      return;
    }
  }

  sheet.appendRow(rowData);
  gravarEmail2(sheet, sheet.getLastRow(), p.customerEmail2);
}

function registrarEventoVisitante(ev) {
  const sheet = getOrCreateEventosSheet();
  const visitorId = sanitizeCell(ev.visitorId);
  const eventName = sanitizeCell(ev.event);
  if (!visitorId || !eventName) return;

  sheet.appendRow([
    nowFormatted(),
    visitorId,
    eventName,
    sanitizeCell(ev.detail),
    sanitizeCell(ev.utm_source),
    sanitizeCell(ev.utm_medium),
    sanitizeCell(ev.utm_campaign),
    sanitizeCell(ev.utm_term),
    sanitizeCell(ev.utm_content),
  ]);
}

// ==================== EXTRAÇÃO E LOG DE WEBHOOKS CAKTO ====================

function extractWebhookDetails(body) {
  const data = (body && body.data) || body || {};
  const eventName = String(body.event || body.type || data.event || "").trim();
  const rawStatus = String(data.status || body.status || "").trim().toLowerCase();
  const evLower = eventName.toLowerCase();

  const sck = String(
    data.sck ||
      data.src ||
      data.ref ||
      (data.tracking && (data.tracking.sck || data.tracking.src || data.tracking.ref)) ||
      (data.utm && (data.utm.sck || data.utm.src || data.utm.ref)) ||
      (data.metadata && (data.metadata.sck || data.metadata.orderId || data.metadata.order_id)) ||
      body.sck ||
      ""
  ).trim();

  const caktoOrderId = String(
    data.id ||
      data.order_id ||
      data.orderId ||
      data.refId ||
      data.code ||
      body.id ||
      ""
  ).trim();

  const checkoutId = String(
    data.checkout_id ||
      data.checkoutId ||
      data.parent_order_id ||
      data.parent_order ||
      data.parentOrderId ||
      data.main_order_id ||
      data.transaction_id ||
      data.transactionId ||
      (data.parent && (data.parent.id || data.parent.order_id)) ||
      (data.order && data.order.checkout_id) ||
      sck ||
      ""
  ).trim();

  const productName = String(
    (data.product && data.product.name) ||
      data.product_name ||
      (data.offer && data.offer.name) ||
      data.offer_name ||
      (body.product && body.product.name) ||
      ""
  ).trim();

  const buyerEmail = String(
    (data.customer && data.customer.email) ||
      data.customer_email ||
      data.email ||
      (body.customer && body.customer.email) ||
      ""
  )
    .trim()
    .toLowerCase();

  const buyerPhone = String(
    (data.customer && (data.customer.phone || data.customer.cellphone || data.customer.whatsapp)) ||
      data.customer_phone ||
      data.phone ||
      (body.customer && (body.customer.phone || body.customer.cellphone)) ||
      ""
  ).trim();

  const buyerName = String(
    (data.customer && data.customer.name) ||
      data.customer_name ||
      (body.customer && body.customer.name) ||
      ""
  ).trim();

  let amount = Number(
    data.amount !== undefined
      ? data.amount
      : data.total !== undefined
        ? data.total
        : data.price !== undefined
          ? data.price
          : (data.offer && data.offer.price) || (data.product && data.product.price) || 0
  );
  if (isNaN(amount)) amount = 0;

  const isRefunded =
    evLower.indexOf("refund") !== -1 ||
    evLower.indexOf("chargeback") !== -1 ||
    evLower.indexOf("reembols") !== -1 ||
    rawStatus === "refunded" ||
    rawStatus === "chargeback" ||
    rawStatus === "chargedback" ||
    rawStatus === "reembolsado";

  const isApproved =
    !isRefunded &&
    (evLower === "purchase_approved" ||
      evLower === "order_approved" ||
      evLower === "payment_approved" ||
      evLower.indexOf("approved") !== -1 ||
      rawStatus === "paid" ||
      rawStatus === "approved" ||
      rawStatus === "completed" ||
      rawStatus === "pago");

  const mappedStatus = isRefunded
    ? "REEMBOLSADO"
    : isApproved
      ? "PAGO"
      : "AGUARDANDO PAGAMENTO";

  return {
    data: data,
    eventName: eventName || rawStatus || "webhook",
    rawStatus: rawStatus,
    sck: sck,
    caktoOrderId: caktoOrderId,
    checkoutId: checkoutId,
    effectiveOrderId: sck || caktoOrderId,
    productName: productName,
    buyerEmail: buyerEmail,
    buyerPhone: buyerPhone,
    buyerName: buyerName,
    amount: amount,
    isRefunded: isRefunded,
    isApproved: isApproved,
    mappedStatus: mappedStatus,
  };
}

function registrarLogWebhook(body, rawJson) {
  try {
    const logSheet = getOrCreateLogWebhooksSheet();
    const info = extractWebhookDetails(body);
    const safeJson = String(rawJson || "{}").slice(0, 49000);
    logSheet.appendRow([
      nowFormatted(),
      sanitizeCell(info.eventName),
      sanitizeCell(info.productName),
      sanitizeCell(info.effectiveOrderId || info.caktoOrderId),
      sanitizeCell(info.buyerEmail),
      sanitizeCell(info.buyerPhone),
      sanitizeCell(safeJson),
    ]);
  } catch (eLog) {}
}

function isOrderBumpProduct(productName, data) {
  const d = data || {};
  const typeStr = String(d.type || d.offer_type || d.item_type || d.product_type || "").toLowerCase();
  if (
    typeStr === "order_bump" ||
    typeStr === "orderbump" ||
    typeStr === "bump" ||
    d.is_order_bump === true ||
    d.isOrderBump === true ||
    d.order_bump === true ||
    Boolean(d.parent_order || d.parent_order_id || d.main_order_id)
  ) {
    return true;
  }
  const nameLower = String(productName || "").toLowerCase();
  if (!nameLower) return false;
  const isMainName = /v[íi]deo\s*personalizado|chamada.*papai\s*noel|natal\s*m[áa]gico|natal\s*completo/i.test(
    nameLower
  );
  if (isMainName) return false;
  return /kit|desenho|colorir|pintar|certificado|polo\s*norte|order\s*bump/i.test(nameLower);
}

function salvarOuAtualizarOrderBump(bumpInfo) {
  const sheet = getOrCreateOrderBumpsSheet();
  const values = sheet.getDataRange().getValues();
  const nowStr = nowFormatted();

  const bumpOrderId = sanitizeCell(bumpInfo.orderId || bumpInfo.checkoutId || "sem-id");
  const checkoutId = sanitizeCell(bumpInfo.checkoutId || bumpInfo.sck || bumpInfo.orderId || "");
  const productName = sanitizeCell(bumpInfo.productName || "Order Bump");
  const amount = Number(bumpInfo.amount) || 0;
  const email = sanitizeCell(String(bumpInfo.buyerEmail || "").toLowerCase());
  const phone = sanitizeCell(bumpInfo.buyerPhone || "");
  const status = sanitizeCell(bumpInfo.mappedStatus || "AGUARDANDO PAGAMENTO");

  const rowData = [
    nowStr,
    bumpOrderId,
    checkoutId,
    productName,
    amount,
    email,
    phone,
    status,
  ];

  // Evita duplicidade usando Order ID (+ Nome do Produto caso múltiplos bumps compartilhem o mesmo Order ID pai)
  for (let i = 1; i < values.length; i++) {
    const existingOrderId = String(values[i][1]).trim();
    const existingProduct = String(values[i][3]).trim().toLowerCase();
    if (
      existingOrderId === bumpOrderId &&
      (existingProduct === productName.toLowerCase() || !existingProduct)
    ) {
      rowData[0] = values[i][0] || nowStr;
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return;
    }
  }

  sheet.appendRow(rowData);
}

function rememberCheckoutToOrderLink(info, mainOrderId) {
  if (!mainOrderId) return;
  try {
    const props = PropertiesService.getScriptProperties();
    if (info.caktoOrderId && info.caktoOrderId !== mainOrderId) {
      props.setProperty("cakto_id_" + info.caktoOrderId, mainOrderId);
    }
    if (info.checkoutId && info.checkoutId !== mainOrderId) {
      props.setProperty("cakto_chk_" + info.checkoutId, mainOrderId);
    }
  } catch (eProp) {}
}

function resolveLinkedMainOrderId(orderIdCandidate, checkoutIdCandidate) {
  try {
    const props = PropertiesService.getScriptProperties();
    if (orderIdCandidate) {
      const mapped1 = props.getProperty("cakto_id_" + orderIdCandidate) || props.getProperty("cakto_chk_" + orderIdCandidate);
      if (mapped1) return mapped1;
    }
    if (checkoutIdCandidate) {
      const mapped2 = props.getProperty("cakto_chk_" + checkoutIdCandidate) || props.getProperty("cakto_id_" + checkoutIdCandidate);
      if (mapped2) return mapped2;
    }
  } catch (eProp) {}
  return "";
}

/**
 * Faz a ligação de todos os Order Bumps com a aba principal ("Pedidos") seguindo a ordem:
 * 1º) Mesmo Order ID ou ID de transação/checkout;
 * 2º) Mesmo E-mail ou WhatsApp com diferença máxima de 15 minutos entre os eventos.
 * Só marca "SIM" em "Kit Desenhos" / "Certificado" quando o Order Bump estiver "PAGO".
 */
function reconciliarOrderBumpsComPedidos() {
  const mainSheet = getOrCreateSheet();
  const bumpSheet = getOrCreateOrderBumpsSheet();

  const mainValues = mainSheet.getDataRange().getValues();
  const bumpValues = bumpSheet.getDataRange().getValues();
  if (mainValues.length <= 1 || bumpValues.length <= 1) return;

  const MAX_DIFF_MS = 15 * 60 * 1000; // 15 minutos
  const bumpsByMainRow = {};

  for (let bIdx = 1; bIdx < bumpValues.length; bIdx++) {
    const bRow = bumpValues[bIdx];
    const bTime = parseBrDateTime(bRow[0]);
    const bOrderId = String(bRow[1] || "").trim();
    const bCheckoutId = String(bRow[2] || "").trim();
    const bProductName = String(bRow[3] || "").trim();
    const bEmail = String(bRow[5] || "").trim().toLowerCase();
    const bPhone = normalizePhoneKey(bRow[6]);
    const bStatus = String(bRow[7] || "").trim().toUpperCase();

    const mappedMainId = resolveLinkedMainOrderId(bOrderId, bCheckoutId);

    let matchedMainRow = -1;

    // 1º) Mesmo Order ID ou ID de checkout
    for (let mIdx = mainValues.length - 1; mIdx >= 1; mIdx--) {
      const mOrderId = String(mainValues[mIdx][1] || "").trim();
      if (!mOrderId) continue;
      if (
        (bOrderId && mOrderId === bOrderId) ||
        (bCheckoutId && mOrderId === bCheckoutId) ||
        (mappedMainId && mOrderId === mappedMainId)
      ) {
        matchedMainRow = mIdx;
        break;
      }
    }

    // 2º) Mesmo E-mail ou WhatsApp com diferença de no máximo 15 minutos
    if (matchedMainRow === -1 && (bEmail || bPhone)) {
      let bestDiff = Infinity;
      for (let mIdx = mainValues.length - 1; mIdx >= 1; mIdx--) {
        const mRow = mainValues[mIdx];
        const mEmail = String(mRow[4] || "").trim().toLowerCase();
        const mPhone = normalizePhoneKey(mRow[5]);

        const emailMatches = Boolean(bEmail && mEmail && bEmail === mEmail);
        const phoneMatches = Boolean(bPhone && mPhone && bPhone.length >= 10 && bPhone === mPhone);
        if (!emailMatches && !phoneMatches) continue;

        const mCreatedTime = parseBrDateTime(mRow[0]);
        const mPaidTime = parseBrDateTime(mRow[13]);

        const diffCreated = bTime && mCreatedTime ? Math.abs(bTime - mCreatedTime) : Infinity;
        const diffPaid = bTime && mPaidTime ? Math.abs(bTime - mPaidTime) : Infinity;
        const minDiff = Math.min(diffCreated, diffPaid);

        if (minDiff <= MAX_DIFF_MS && minDiff < bestDiff) {
          bestDiff = minDiff;
          matchedMainRow = mIdx;
        }
      }
    }

    if (matchedMainRow !== -1) {
      if (!bumpsByMainRow[matchedMainRow]) {
        bumpsByMainRow[matchedMainRow] = [];
      }
      bumpsByMainRow[matchedMainRow].push({
        productName: bProductName,
        status: bStatus,
      });
    }
  }

  // Atualiza as colunas "Kit Desenhos" (col 19), "Certificado" (col 20) e "Order Bumps" (col 21)
  for (let mIdx = 1; mIdx < mainValues.length; mIdx++) {
    const linked = bumpsByMainRow[mIdx] || [];
    const paidBumps = linked.filter(function (item) {
      return item.status === "PAGO" || item.status.indexOf("PAGO") === 0;
    });

    let hasKit = false;
    let hasCert = false;
    const names = [];

    for (let k = 0; k < paidBumps.length; k++) {
      const pName = paidBumps[k].productName;
      if (/kit|desenho|colorir|pintar|atividade/i.test(pName)) {
        hasKit = true;
      }
      if (/certificado|polo\s*norte|oficial/i.test(pName)) {
        hasCert = true;
      }
      if (pName && names.indexOf(pName) === -1) {
        names.push(pName);
      }
    }

    // Só sobrescreve se houver bumps vinculados a esta linha (ou se algum bump vinculado foi reembolsado)
    if (linked.length > 0) {
      const kitVal = hasKit ? "SIM" : "NÃO";
      const certVal = hasCert ? "SIM" : "NÃO";
      const namesVal = sanitizeCell(names.join(", "));

      const curKit = String(mainValues[mIdx][18] || "");
      const curCert = String(mainValues[mIdx][19] || "");
      const curNames = String(mainValues[mIdx][20] || "");

      if (curKit !== kitVal || curCert !== certVal || curNames !== namesVal) {
        mainSheet.getRange(mIdx + 1, 19, 1, 3).setValues([[kitVal, certVal, namesVal]]);
      }
    }
  }
}

function processarWebhookCakto(body) {
  const info = extractWebhookDetails(body);
  const data = info.data;

  // Verifica também se o payload traz uma lista embutida de order_bumps / items
  const embeddedBumps =
    (Array.isArray(data.order_bumps) && data.order_bumps) ||
    (Array.isArray(data.orderBumps) && data.orderBumps) ||
    (Array.isArray(data.bumps) && data.bumps) ||
    null;

  if (embeddedBumps && embeddedBumps.length > 0) {
    for (let i = 0; i < embeddedBumps.length; i++) {
      const bItem = embeddedBumps[i] || {};
      const bName =
        (bItem.product && bItem.product.name) ||
        bItem.product_name ||
        bItem.name ||
        bItem.title ||
        "Order Bump";
      const bId = bItem.id || bItem.order_id || (info.caktoOrderId ? info.caktoOrderId + "-bump-" + (i + 1) : "");
      const bPrice =
        bItem.amount !== undefined
          ? bItem.amount
          : bItem.price !== undefined
            ? bItem.price
            : bItem.total || 0;
      salvarOuAtualizarOrderBump({
        orderId: bId || info.effectiveOrderId,
        checkoutId: info.checkoutId || info.effectiveOrderId,
        sck: info.sck,
        productName: bName,
        amount: bPrice,
        buyerEmail: info.buyerEmail,
        buyerPhone: info.buyerPhone,
        mappedStatus: info.mappedStatus,
      });
    }
  }

  // Se o evento em si for de um produto Order Bump separado
  if (isOrderBumpProduct(info.productName, data)) {
    salvarOuAtualizarOrderBump({
      orderId: info.caktoOrderId || info.effectiveOrderId,
      checkoutId: info.checkoutId || info.sck || info.effectiveOrderId,
      sck: info.sck,
      productName: info.productName,
      amount: info.amount,
      buyerEmail: info.buyerEmail,
      buyerPhone: info.buyerPhone,
      mappedStatus: info.mappedStatus,
    });
    reconciliarOrderBumpsComPedidos();
    return;
  }

  // Caso contrário, é um evento do produto principal
  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();
  const normBuyerPhone = normalizePhoneKey(info.buyerPhone);

  let matchRowIndex = -1;

  // 1) Busca pelo Order ID (sck ou caktoOrderId)
  if (info.sck || info.caktoOrderId) {
    for (let i = values.length - 1; i >= 1; i--) {
      const rowOrderId = String(values[i][1] || "").trim();
      if (!rowOrderId) continue;
      if (
        (info.sck && rowOrderId === info.sck) ||
        (info.caktoOrderId && rowOrderId === info.caktoOrderId)
      ) {
        matchRowIndex = i;
        break;
      }
    }
  }

  // 2) Fallback: busca pelo E-mail ou WhatsApp mais recente
  if (matchRowIndex === -1 && (info.buyerEmail || normBuyerPhone)) {
    for (let i = values.length - 1; i >= 1; i--) {
      const rowEmail = String(values[i][4] || "").trim().toLowerCase();
      const rowPhone = normalizePhoneKey(values[i][5]);
      if (
        (info.buyerEmail && rowEmail === info.buyerEmail) ||
        (normBuyerPhone && normBuyerPhone.length >= 10 && rowPhone === normBuyerPhone)
      ) {
        matchRowIndex = i;
        break;
      }
    }
  }

  // Se não existir linha prévia na aba principal e chegou um webhook com ID válido, cria sem duplicar
  if (matchRowIndex === -1) {
    if (!info.effectiveOrderId) {
      reconciliarOrderBumpsComPedidos();
      return;
    }
    const nowStr = nowFormatted();
    const initialStatus = info.isRefunded
      ? "REEMBOLSADO"
      : info.isApproved
        ? "PAGO ✅"
        : "AGUARDANDO PAGAMENTO";
    const newRow = [
      nowStr,
      sanitizeCell(info.effectiveOrderId),
      initialStatus,
      sanitizeCell(info.buyerName),
      sanitizeCell(info.buyerEmail),
      sanitizeCell(info.buyerPhone),
      "",
      "",
      "",
      "",
      "",
      "",
      info.amount || 24.9,
      info.isApproved ? nowStr : "",
      "NÃO",
      "",
      "",
      "",
      "NÃO",
      "NÃO",
      "",
      "",
      "",
      "",
    ];
    sheet.appendRow(newRow);
    rememberCheckoutToOrderLink(info, info.effectiveOrderId);
    reconciliarOrderBumpsComPedidos();
    return;
  }

  const row = values[matchRowIndex];
  const matchedOrderId = String(row[1] || "").trim();
  rememberCheckoutToOrderLink(info, matchedOrderId);

  // Tratamento de REEMBOLSO no pedido principal
  if (info.isRefunded) {
    sheet.getRange(matchRowIndex + 1, 3).setValue("REEMBOLSADO");
    reconciliarOrderBumpsComPedidos();
    return;
  }

  // Se ainda não estiver aprovado (ex.: pix_generated / waiting_payment), apenas reconcilia bumps
  if (!info.isApproved) {
    reconciliarOrderBumpsComPedidos();
    return;
  }

  const paidAtStr = row[13] ? String(row[13]) : nowFormatted();
  sheet.getRange(matchRowIndex + 1, 3).setValue("PAGO ✅");
  sheet.getRange(matchRowIndex + 1, 14).setValue(paidAtStr);

  // Reconcilia Order Bumps antes de montar e-mail, caso já tenham chegado
  reconciliarOrderBumpsComPedidos();

  const jaEnviado = String(row[14]).trim().toUpperCase() === "SIM";
  if (jaEnviado) return;

  sheet.getRange(matchRowIndex + 1, 15).setValue("SIM");

  const pedido = {
    orderId: row[1],
    customerName: row[3] || info.buyerName,
    customerEmail: row[4] || info.buyerEmail,
    phone: row[5] || info.buyerPhone,
    childName: row[6],
    childAge: row[7],
    giftWish: row[8],
    behaviorNote: row[9],
    note: row[10],
    letterText: row[11],
    total: row[12],
    paidAt: paidAtStr,
    childGender: row[15] || "",
    childLetter: row[16] || "",
    noteSender: row[17] || "",
  };

  enviarEmailParaDono(pedido);

  if (ENVIAR_CARTA_AUTOMATICA_PARA_CLIENTE && pedido.customerEmail && pedido.letterText) {
    enviarCartaParaCliente(pedido);
  }
}

function enviarEmailParaDono(p) {
  if (!SEU_EMAIL_DE_NOTIFICACAO || SEU_EMAIL_DE_NOTIFICACAO.indexOf("SEU_EMAIL_AQUI") !== -1) return;

  const phoneDigits = String(p.phone || "").replace(/\D/g, "");
  const waLink = phoneDigits
    ? "https://wa.me/55" + (phoneDigits.startsWith("55") ? phoneDigits.slice(2) : phoneDigits)
    : "";

  const assunto = "🎅 VENDA PAGA! Pedido de " + p.childName + " (" + p.orderId + ")";
  const corpoHtml =
    "<div style='font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1f2937;'>" +
    "<h2 style='color:#b91c1c;'>🎄 Novo Pedido PAGO na Cakto!</h2>" +
    "<p><b>Pedido:</b> " + escapeHtml(p.orderId) + "<br>" +
    "<b>Pago em:</b> " + escapeHtml(p.paidAt) + "<br>" +
    "<b>Responsável:</b> " + escapeHtml(p.customerName) + "<br>" +
    "<b>Quem manda o recado:</b> " + escapeHtml(p.noteSender || "(não informado)") + "<br>" +
    "<b>E-mail:</b> " + escapeHtml(p.customerEmail) + "<br>" +
    "<b>WhatsApp:</b> " + escapeHtml(p.phone) +
    (waLink ? " — <a href='" + waLink + "' style='color:#15803d;font-weight:bold;'>Abrir WhatsApp</a>" : "") + "</p>" +
    "<hr style='border:0;border-top:1px solid #e5e7eb;margin:16px 0;'>" +
    "<h3>🎁 Dados da Criança</h3>" +
    "<p><b>Nome:</b> " + escapeHtml(p.childName) + "<br>" +
    "<b>Gênero:</b> " + escapeHtml(p.childGender || "(não informado)") + "<br>" +
    "<b>Idade:</b> " + escapeHtml(p.childAge) + " anos<br>" +
    "<b>Presente pedido:</b> " + escapeHtml(p.giftWish) + "<br>" +
    "<b>Conquista deste ano:</b> " + escapeHtml(p.behaviorNote) + "<br>" +
    "<b>Recado:</b> " + escapeHtml(p.note || "(nenhum)") + "<br>" +
    "<b>Cartinha da Criança:</b> " + escapeHtml(p.childLetter || "(nenhuma)") + "</p>" +
    "<hr style='border:0;border-top:1px solid #e5e7eb;margin:16px 0;'>" +
    "<h3>📜 Carta Personalizada</h3>" +
    "<div style='background:#fdf6e3;border:1px solid #d4a84f;border-radius:12px;padding:20px;white-space:pre-line;line-height:1.6;'>" +
    escapeHtml(p.letterText) +
    "</div></div>";

  MailApp.sendEmail({
    to: SEU_EMAIL_DE_NOTIFICACAO,
    subject: assunto,
    htmlBody: corpoHtml,
  });
}

function enviarCartaParaCliente(p) {
  const assunto = "🎅✨ A Carta do Papai Noel para " + p.childName + " chegou!";
  const corpoHtml =
    "<div style='background:#0b1020;padding:28px 16px;font-family:Georgia,serif;'>" +
    "<div style='max-width:600px;margin:0 auto;background:#fdf6e3;border:3px solid #d4a84f;border-radius:16px;padding:32px;color:#2b1e16;'>" +
    "<p style='text-align:center;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#9a6b1f;font-family:Arial,sans-serif;font-weight:bold;margin:0;'>✨ OFICINA DO POLO NORTE ✨</p>" +
    "<h1 style='text-align:center;color:#991b1b;font-size:26px;margin:12px 0 24px;'>Carta Oficial para " + escapeHtml(p.childName) + " 🎄</h1>" +
    "<div style='font-size:17px;line-height:1.75;white-space:pre-line;'>" +
    escapeHtml(p.letterText) +
    "</div>" +
    "<div style='margin-top:28px;padding-top:16px;border-top:1px solid #d4a84f;text-align:right;'>" +
    "<p style='margin:0;font-size:22px;color:#991b1b;font-style:italic;font-weight:bold;'>Papai Noel 🎅</p>" +
    "<p style='margin:4px 0 0;font-size:12px;color:#6b4f3b;font-family:Arial,sans-serif;'>Oficina do Polo Norte</p>" +
    "</div>" +
    "</div>" +
    "<p style='text-align:center;color:#e5e7eb;font-family:Arial,sans-serif;font-size:13px;margin-top:18px;'>🖨️ Dica: você pode imprimir este e-mail para entregar a cartinha em mãos para " + escapeHtml(p.childName) + "!</p>" +
    "</div>";

  MailApp.sendEmail({
    to: p.customerEmail,
    subject: assunto,
    htmlBody: corpoHtml,
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
