/**
 * ============================================================================
 * GOOGLE APPS SCRIPT — PLANILHA DE PEDIDOS + WEBHOOK CAKTO (BLINDADO)
 * ============================================================================
 * 100% Gratuito • Sem servidor • Proteção Anti-Fraude e Anti-Injeção
 *
 * COMO CONFIGURAR DE FORMA 100% SEGURA:
 * 1. Na sua Planilha do Google -> Extensões -> Apps Script -> cole este código
 * 2. Edite SEU_EMAIL_DE_NOTIFICACAO e CHAVE_SECRETA_WEBHOOK_CAKTO abaixo
 * 3. Clique em "Implantar" -> "Gerenciar implantações" (ou "Nova implantação") -> App da Web:
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 4. Na VERCEL (Settings -> Environment Variables):
 *    - GOOGLE_SCRIPT_WEBHOOK_URL = https://script.google.com/macros/s/SEU_ID/exec
 * 5. Na CAKTO (Integrações -> Webhooks -> Evento: Compra Aprovada / Individual):
 *    - Cole a URL adicionando ?key=SUA_CHAVE_SECRETA no final:
 *      https://script.google.com/macros/s/SEU_ID/exec?key=DEFINA_UMA_SENHA_FORTE_AQUI
 */

// ==================== CONFIGURAÇÕES (EDITE APENAS LÁ NO APPS SCRIPT) ====================
const SEU_EMAIL_DE_NOTIFICACAO = "SEU_EMAIL_AQUI@gmail.com";
const CHAVE_SECRETA_WEBHOOK_CAKTO = ""; // Opcional mas recomendado: ex. "noel_seguro_9872" -> use ?key=noel_seguro_9872 na URL da Cakto
const ENVIAR_CARTA_AUTOMATICA_PARA_CLIENTE = true;
const NOME_DA_ABA = "Pedidos";
// ========================================================================================

const COLUNAS = [
  "Data Criação",
  "Order ID",
  "Status",
  "Nome Responsável",
  "E-mail",
  "WhatsApp",
  "Nome Criança",
  "Idade",
  "Presente",
  "Conquista",
  "Recado",
  "Carta Completa",
  "Valor (R$)",
  "Pago Em",
  "E-mail Enviado",
];

// Impede injeção de fórmulas (=, +, -, @) nas células do Google Sheets
function sanitizeCell(val) {
  const s = String(val === undefined || val === null ? "" : val).trim();
  if (/^[=+\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(NOME_DA_ABA);
  if (!sheet) {
    sheet = ss.insertSheet(NOME_DA_ABA);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUNAS);
    sheet.getRange(1, 1, 1, COLUNAS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || "{}";
    const body = JSON.parse(raw);

    // 1) Pedido vindo do proxy seguro da Vercel (sempre entra apenas como AGUARDANDO PAGAMENTO)
    if (body.source === "site_order") {
      salvarOuAtualizarPedido(body);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, saved: true })).setMimeType(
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

    processarWebhookCakto(body);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, webhook: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(
      ContentService.MimeType.JSON
    );
  }
}

function salvarOuAtualizarPedido(p) {
  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();
  const orderId = sanitizeCell(p.orderId);
  if (!orderId) return;
  const nowStr = Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm:ss");

  const rowData = [
    nowStr,
    orderId,
    "AGUARDANDO PAGAMENTO",
    sanitizeCell(p.customerName),
    sanitizeCell(String(p.customerEmail || "").toLowerCase()),
    sanitizeCell(p.phone),
    sanitizeCell(p.childName),
    sanitizeCell(p.childAge),
    sanitizeCell(p.giftWish),
    sanitizeCell(p.behaviorNote),
    sanitizeCell(p.note),
    sanitizeCell(p.letterText),
    Number(p.total) || 24.9,
    "",
    "NÃO",
  ];

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]).trim() === orderId) {
      const existingStatus = String(values[i][2]);
      const existingPaidAt = values[i][13];
      const existingSent = values[i][14];
      rowData[2] = existingStatus || "AGUARDANDO PAGAMENTO";
      rowData[13] = existingPaidAt || "";
      rowData[14] = existingSent || "NÃO";
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return;
    }
  }

  sheet.appendRow(rowData);
}

function processarWebhookCakto(body) {
  const eventName = String(body.event || body.type || "").toLowerCase();
  const data = body.data || body;
  const status = String(data.status || body.status || "").toLowerCase();

  const isApproved =
    eventName === "purchase_approved" ||
    eventName === "order_approved" ||
    eventName === "payment_approved" ||
    status === "paid" ||
    status === "approved" ||
    status === "completed";

  if (!isApproved) return;

  const sck = String(
    data.sck ||
      data.src ||
      data.ref ||
      (data.tracking && (data.tracking.sck || data.tracking.src || data.tracking.ref)) ||
      (data.utm && (data.utm.sck || data.utm.src)) ||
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

  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();

  let matchRowIndex = -1;
  if (sck) {
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][1]).trim() === sck) {
        matchRowIndex = i;
        break;
      }
    }
  }
  if (matchRowIndex === -1 && buyerEmail) {
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][4]).trim().toLowerCase() === buyerEmail) {
        matchRowIndex = i;
        break;
      }
    }
  }

  if (matchRowIndex === -1) return;

  const row = values[matchRowIndex];
  const jaEnviado = String(row[14]).trim().toUpperCase() === "SIM";
  if (jaEnviado) return;

  const paidAtStr = Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm:ss");
  sheet.getRange(matchRowIndex + 1, 3).setValue("PAGO ✅");
  sheet.getRange(matchRowIndex + 1, 14).setValue(paidAtStr);
  sheet.getRange(matchRowIndex + 1, 15).setValue("SIM");

  const pedido = {
    orderId: row[1],
    customerName: row[3],
    customerEmail: row[4] || buyerEmail,
    phone: row[5],
    childName: row[6],
    childAge: row[7],
    giftWish: row[8],
    behaviorNote: row[9],
    note: row[10],
    letterText: row[11],
    total: row[12],
    paidAt: paidAtStr,
  };

  enviarEmailParaDono(pedido);

  if (ENVIAR_CARTA_AUTOMATICA_PARA_CLIENTE && pedido.customerEmail) {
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
    "<b>E-mail:</b> " + escapeHtml(p.customerEmail) + "<br>" +
    "<b>WhatsApp:</b> " + escapeHtml(p.phone) +
    (waLink ? " — <a href='" + waLink + "' style='color:#15803d;font-weight:bold;'>Abrir WhatsApp</a>" : "") + "</p>" +
    "<hr style='border:0;border-top:1px solid #e5e7eb;margin:16px 0;'>" +
    "<h3>🎁 Dados da Criança</h3>" +
    "<p><b>Nome:</b> " + escapeHtml(p.childName) + "<br>" +
    "<b>Idade:</b> " + escapeHtml(p.childAge) + " anos<br>" +
    "<b>Presente pedido:</b> " + escapeHtml(p.giftWish) + "<br>" +
    "<b>Conquista deste ano:</b> " + escapeHtml(p.behaviorNote) + "<br>" +
    "<b>Recado extra:</b> " + escapeHtml(p.note || "(nenhum)") + "</p>" +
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
