import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { getSettings, resolveApiUrl, resolveSiteUrl, type AppSettings } from "./settings";
import { escapeHtml, formatCpf, formatDateBr } from "./validation";
import { logger } from "./logger";

// BREVO_API_BASE só serve para testes locais com um servidor simulado
const BREVO_API = process.env.BREVO_API_BASE || "https://api.brevo.com";

/** Provedor em uso: "brevo" (API HTTPS) ou "smtp". */
export function mailProvider(s: AppSettings): "brevo" | "smtp" {
  if (s.mailProvider === "brevo" || s.mailProvider === "smtp") return s.mailProvider;
  return s.brevoApiKey ? "brevo" : "smtp";
}

export function smtpConfigured(s: AppSettings) {
  return !!(s.smtpHost && s.smtpUser && s.smtpPass);
}

/** Há e-mail configurado para enviar ingressos? */
export function emailConfigured(s: AppSettings) {
  return mailProvider(s) === "brevo" ? !!(s.brevoApiKey && s.mailFromEmail) : smtpConfigured(s);
}

function transport(s: AppSettings) {
  return nodemailer.createTransport({
    host: s.smtpHost,
    port: s.smtpPort || 465,
    secure: s.smtpSecure,
    auth: { user: s.smtpUser, pass: s.smtpPass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
}

function fromHeader(s: AppSettings) {
  const email = s.mailFromEmail || s.smtpUser;
  return `"${(s.mailFromName || "Mix Club").replace(/"/g, "")}" <${email}>`;
}

interface OutgoingMail {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; cid?: string }[];
}

/** Envia pela API HTTPS da Brevo (porta 443 — não é bloqueada pelo Render). */
async function sendViaBrevo(s: AppSettings, mail: OutgoingMail) {
  const res = await fetch(`${BREVO_API}/v3/smtp/email`, {
    method: "POST",
    headers: { "api-key": s.brevoApiKey, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: s.mailFromName || "Mix Club", email: s.mailFromEmail },
      to: [{ email: mail.to }],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      ...(mail.attachments?.length
        ? { attachment: mail.attachments.filter((a) => !a.cid).map((a) => ({ name: a.filename, content: a.content.toString("base64") })) }
        : {}),
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = String(body?.message || `erro ${res.status}`);
    if (res.status === 401 && /ip/i.test(msg)) {
      throw new Error(`Brevo bloqueou o IP do servidor. Na Brevo: Segurança → IPs autorizados → desative o bloqueio. (${msg})`);
    }
    if (res.status === 401) throw new Error(`Chave de API da Brevo inválida. (${msg})`);
    if (/sender/i.test(msg)) throw new Error(`Remetente não validado na Brevo: confirme ${s.mailFromEmail} em Remetentes. (${msg})`);
    throw new Error(`Brevo: ${msg}`);
  }
  return String(body?.messageId ?? "");
}

async function sendViaSmtp(s: AppSettings, mail: OutgoingMail) {
  try {
    const info = await transport(s).sendMail({ from: fromHeader(s), ...mail });
    return info.messageId;
  } catch (err: any) {
    const m = String(err?.message ?? err);
    if (/timeout|ETIMEDOUT|ECONNREFUSED|ENETUNREACH/i.test(m)) {
      throw new Error(
        `${m}. O servidor não conseguiu se conectar ao SMTP — o Render gratuito bloqueia essas portas. Use a opção “Brevo (API)”.`
      );
    }
    throw err;
  }
}

async function deliverMail(s: AppSettings, mail: OutgoingMail) {
  return mailProvider(s) === "brevo" ? sendViaBrevo(s, mail) : sendViaSmtp(s, mail);
}

export function formatEventDate(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const s = d.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function ticketQrUrl(siteUrl: string, ticketToken: string) {
  return `${siteUrl}/portaria?t=${encodeURIComponent(ticketToken)}`;
}

export async function ticketQrPng(content: string): Promise<Buffer> {
  return QRCode.toBuffer(content, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 520,
    color: { dark: "#111111", light: "#FFFFFF" },
  });
}

export async function ticketQrDataUrl(content: string): Promise<string> {
  return QRCode.toDataURL(content, { errorCorrectionLevel: "M", margin: 2, width: 520 });
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#8f8f8f;font-size:11px;letter-spacing:2px;text-transform:uppercase;width:42%;">${escapeHtml(label)}</td>
    <td style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#f2f2f2;font-size:15px;font-weight:600;">${escapeHtml(value)}</td>
  </tr>`;
}

export function renderTicketEmail(order: any, opts: { statusUrl: string; qrSrc?: string }) {
  const b = order.buyer ?? {};
  const eventDate = formatEventDate(order.eventDate);
  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Seu ingresso Mix Club</title></head>
<body style="margin:0;padding:0;background:#0b0b0b;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0b;padding:28px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#161616;border:1px solid #CBA54E;">
    <tr><td style="padding:34px 32px 10px;text-align:center;">
      <div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:44px;color:#CBA54E;line-height:1;">Mix Club</div>
      <div style="margin-top:10px;color:#8f8f8f;font-size:10px;letter-spacing:5px;text-transform:uppercase;">Ingresso confirmado</div>
    </td></tr>
    <tr><td style="padding:18px 32px 0;text-align:center;">
      <div style="color:#f2f2f2;font-size:20px;font-weight:700;">${escapeHtml(order.eventName || "Mix Club")}</div>
      ${eventDate ? `<div style="color:#CBA54E;font-size:13px;margin-top:6px;">${escapeHtml(eventDate)}</div>` : ""}
      ${order.eventLocation ? `<div style="color:#8f8f8f;font-size:12px;margin-top:4px;">${escapeHtml(order.eventLocation)}</div>` : ""}
    </td></tr>
    <tr><td style="padding:26px 32px 6px;text-align:center;">
      <div style="display:inline-block;background:#ffffff;padding:12px;border:3px solid #CBA54E;">
        <img src="${escapeHtml(opts.qrSrc ?? "cid:qrcode-ingresso")}" width="240" height="240" alt="QR Code do ingresso" style="display:block;width:240px;height:240px;">
      </div>
      <div style="color:#8f8f8f;font-size:11px;margin-top:12px;letter-spacing:1px;">Apresente este QR Code na entrada junto com um documento com foto.</div>
    </td></tr>
    <tr><td style="padding:18px 32px 8px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row("Identificação", order.code)}
        ${row("Ingresso", order.ticketName)}
        ${row("Nome", b.name)}
        ${row("CPF", formatCpf(b.cpf))}
        ${row("Nascimento", formatDateBr(b.birthDate))}
        ${row("Valor", `R$ ${Number(order.amount).toFixed(2).replace(".", ",")}`)}
      </table>
    </td></tr>
    <tr><td style="padding:18px 32px 30px;text-align:center;">
      <a href="${escapeHtml(opts.statusUrl)}" style="display:inline-block;background:#CBA54E;color:#111;text-decoration:none;font-weight:700;font-size:12px;letter-spacing:3px;text-transform:uppercase;padding:14px 26px;">Ver ingresso online</a>
      <div style="color:#5f5f5f;font-size:11px;line-height:1.6;margin-top:22px;">
        Ingresso pessoal e intransferível, válido para <b>uma única entrada</b>.<br>
        Depois de lido na portaria, o QR Code não pode ser usado novamente.<br>
        Evento exclusivo para maiores de 18 anos.
      </div>
    </td></tr>
  </table>
  <div style="color:#444;font-size:10px;margin-top:16px;">Mix Club — Aparecida de Goiânia/GO</div>
</td></tr></table>
</body></html>`;

  const text = [
    "MIX CLUB — INGRESSO CONFIRMADO",
    "",
    `Evento: ${order.eventName || "Mix Club"}`,
    eventDate ? `Data: ${eventDate}` : "",
    `Identificação: ${order.code}`,
    `Ingresso: ${order.ticketName}`,
    `Nome: ${b.name}`,
    `CPF: ${formatCpf(b.cpf)}`,
    `Nascimento: ${formatDateBr(b.birthDate)}`,
    "",
    `Ver ingresso com QR Code: ${opts.statusUrl}`,
    "",
    "Ingresso válido para uma única entrada. Apresente documento com foto.",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return { html, text };
}

/** Endereço público da imagem do QR (usado quando o provedor não aceita imagem embutida). */
export function ticketQrImageUrl(apiUrl: string, order: any) {
  return `${apiUrl}/api/orders/${order._id}/qr.png?key=${encodeURIComponent(order.accessKey)}`;
}

/** Envia o ingresso por e-mail. Lança erro se o e-mail não estiver configurado ou falhar. */
export async function sendTicketEmail(order: any, siteUrlHint?: string) {
  const s = await getSettings();
  if (!emailConfigured(s)) throw new Error("E-mail não configurado no painel");
  // Prioridade: configuração do painel → endereço salvo no pedido → dica da requisição
  const siteUrl = s.siteUrl ? resolveSiteUrl(s) : order.siteUrl || siteUrlHint || resolveSiteUrl(s);
  const qr = await ticketQrPng(ticketQrUrl(siteUrl, order.ticketToken));
  const statusUrl = `${siteUrl}/ingresso/status?pedido=${order._id}&chave=${order.accessKey}`;
  const provider = mailProvider(s);
  const apiUrl = s.apiUrl ? resolveApiUrl(s) : order.apiUrl || resolveApiUrl(s);
  const qrSrc = provider === "brevo" && apiUrl ? ticketQrImageUrl(apiUrl, order) : "cid:qrcode-ingresso";
  const { html, text } = renderTicketEmail(order, { statusUrl, qrSrc });
  const messageId = await deliverMail(s, {
    to: order.buyer.email,
    subject: `Seu ingresso Mix Club — ${order.code}`,
    html,
    text,
    attachments: [
      { filename: "qrcode.png", content: qr, cid: "qrcode-ingresso" },
      { filename: `ingresso-${order.code}.png`, content: qr },
    ].filter((a) => provider === "smtp" || !a.cid),
  });
  logger.info({ orderId: String(order._id), messageId, provider }, "Ingresso enviado por e-mail");
}

export async function sendTestEmail(to: string) {
  const s = await getSettings(true);
  if (!emailConfigured(s)) {
    throw new Error(
      mailProvider(s) === "brevo"
        ? "Preencha a chave de API da Brevo e o e-mail do remetente primeiro"
        : "Preencha servidor, usuário e senha do e-mail primeiro"
    );
  }
  await deliverMail(s, {
    to,
    subject: "Teste de e-mail — Mix Club",
    text: "Se você recebeu esta mensagem, o envio de ingressos por e-mail está funcionando.",
    html: `<div style="font-family:Arial;background:#111;color:#eee;padding:30px;border:1px solid #CBA54E">
      <div style="font-family:Georgia,serif;font-style:italic;font-size:32px;color:#CBA54E">Mix Club</div>
      <p>Se você recebeu esta mensagem, o envio de ingressos por e-mail está funcionando. ✔</p></div>`,
  });
}
