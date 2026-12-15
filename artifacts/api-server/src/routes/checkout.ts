import crypto from "node:crypto";
import { Router, type IRouter } from "express";
import { EventConfig, Order, Ticket, connectMongo } from "../lib/mongo";
import { getSettings, resolveApiUrl, resolveSiteUrl } from "../lib/settings";
import { createPreference, isSandboxToken, MercadoPagoError } from "../lib/mercadopago";
import { emailConfigured, ticketQrDataUrl, ticketQrPng, ticketQrUrl } from "../lib/mailer";
import { deliverTicket, newOrderCode, newSecret, statusLabel, syncOrderWithMercadoPago } from "../lib/orders";
import { clientIp, rateLimit } from "../lib/auth";
import { ensureTicketsExist } from "./tickets";
import {
  ageOn,
  cleanName,
  formatCpf,
  isValidCpf,
  isValidEmail,
  maskCpf,
  normalizeDate,
  onlyDigits,
} from "../lib/validation";

const router: IRouter = Router();

const PENDING_HOLD_MS = 30 * 60_000;

async function soldCount(ticketTypeId: string) {
  return Order.countDocuments({
    ticketTypeId,
    $or: [{ status: "paid" }, { status: "pending", createdAt: { $gt: new Date(Date.now() - PENDING_HOLD_MS) } }],
  });
}

/** Vitrine pública: ingressos à venda + evento + se a venda online está aberta. */
router.get("/shop", async (_req, res): Promise<void> => {
  await ensureTicketsExist();
  const s = await getSettings();
  const [tickets, config]: [any[], any] = await Promise.all([
    Ticket.find().sort({ price: 1 }).lean(),
    EventConfig.findOne({ key: "main" }).lean(),
  ]);
  const items = await Promise.all(
    tickets.map(async (t) => {
      const capacity = t.capacity ?? null;
      const sold = capacity ? await soldCount(String(t._id)) : 0;
      return {
        id: String(t._id),
        name: t.name,
        price: t.price,
        description: t.description,
        onlineSale: t.onlineSale !== false,
        soldOut: capacity ? sold >= capacity : false,
        remaining: capacity ? Math.max(0, capacity - sold) : null,
      };
    })
  );
  res.json({
    salesOpen: !!(s.salesEnabled && s.mpAccessToken),
    sandbox: isSandboxToken(s.mpAccessToken),
    event: {
      name: config?.eventName ?? "Mix Club",
      date: config?.eventDate ?? null,
      location: config?.eventLocation ?? "Aparecida de Goiânia, GO",
    },
    tickets: items,
  });
});

/** Cria o pedido e a preferência de pagamento no Mercado Pago. */
router.post("/checkout", async (req, res): Promise<void> => {
  const ip = clientIp(req);
  if (!rateLimit(`checkout:${ip}`, 12, 10 * 60_000)) {
    res.status(429).json({ error: "Muitas tentativas seguidas. Aguarde alguns minutos." });
    return;
  }

  // Campo escondido no formulário: pessoas não veem, robôs preenchem
  if (req.body?.website) {
    res.status(400).json({ error: "Não foi possível iniciar o pagamento. Tente novamente em instantes." });
    return;
  }

  await connectMongo();
  const s = await getSettings();
  if (!s.salesEnabled || !s.mpAccessToken) {
    res.status(503).json({ error: "Vendas online indisponíveis no momento. Fale com a gente no WhatsApp." });
    return;
  }

  const body = req.body ?? {};
  const name = cleanName(body.name);
  const cpf = onlyDigits(body.cpf);
  const birthDate = normalizeDate(body.birthDate);
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = onlyDigits(body.phone).slice(0, 13) || null;

  const errors: Record<string, string> = {};
  if (name.split(" ").filter((p) => p.length > 0).length < 2) errors.name = "Informe nome e sobrenome";
  if (!isValidCpf(cpf)) errors.cpf = "CPF inválido";
  if (!birthDate) errors.birthDate = "Data de nascimento inválida";
  else if (ageOn(birthDate) < 18) errors.birthDate = "Entrada permitida apenas para maiores de 18 anos";
  else if (ageOn(birthDate) > 110) errors.birthDate = "Data de nascimento inválida";
  if (!isValidEmail(email)) errors.email = "E-mail inválido";
  if (body.acceptTerms !== true) errors.acceptTerms = "É preciso aceitar os termos";
  if (Object.keys(errors).length) {
    res.status(400).json({ error: Object.values(errors)[0], fields: errors });
    return;
  }

  if (!rateLimit(`checkout:cpf:${cpf}`, 8, 60 * 60_000) || !rateLimit(`checkout:mail:${email}`, 10, 60 * 60_000)) {
    res.status(429).json({ error: "Muitos pedidos com os mesmos dados. Aguarde um pouco ou fale com a gente no WhatsApp." });
    return;
  }

  const ticketId = String(body.ticketId ?? "");
  const ticket: any = /^[a-f0-9]{24}$/i.test(ticketId) ? await Ticket.findById(ticketId).lean() : null;
  if (!ticket || ticket.onlineSale === false) {
    res.status(400).json({ error: "Ingresso indisponível para compra online" });
    return;
  }
  if (!(ticket.price > 0)) {
    res.status(400).json({ error: "Este ingresso não tem valor definido" });
    return;
  }
  if (ticket.capacity && (await soldCount(String(ticket._id))) >= ticket.capacity) {
    res.status(409).json({ error: "Ingressos esgotados para este tipo" });
    return;
  }

  const config: any = await EventConfig.findOne({ key: "main" }).lean();

  // Código único
  let code = newOrderCode();
  for (let i = 0; i < 5 && (await Order.exists({ code })); i++) code = newOrderCode();

  const order: any = await Order.create({
    code,
    accessKey: newSecret(18),
    ticketToken: newSecret(24),
    ticketTypeId: String(ticket._id),
    ticketName: ticket.name,
    unitPrice: ticket.price,
    quantity: 1,
    amount: ticket.price,
    eventName: config?.eventName ?? "Mix Club",
    eventDate: config?.eventDate ?? null,
    eventLocation: config?.eventLocation ?? null,
    buyer: { name, cpf, birthDate, email, phone },
    status: "pending",
    payment: { provider: "mercadopago", sandbox: isSandboxToken(s.mpAccessToken) },
    ip,
    siteUrl: resolveSiteUrl(s, req),
    apiUrl: resolveApiUrl(s, req),
  });

  const siteUrl = order.siteUrl as string;
  const apiUrl = resolveApiUrl(s, req);
  const returnUrl = `${siteUrl}/ingresso/status?pedido=${order._id}&chave=${order.accessKey}`;
  const [first, ...rest] = name.split(" ");
  const isPublicApi = /^https:\/\//.test(apiUrl) && !/localhost|127\.0\.0\.1/.test(apiUrl);
  const isPublicSite = /^https:\/\//.test(siteUrl) && !/localhost|127\.0\.0\.1/.test(siteUrl);

  try {
    const pref = await createPreference(
      s.mpAccessToken,
      {
        items: [
          {
            id: String(ticket._id),
            title: `${ticket.name} — ${order.eventName}`.slice(0, 250),
            description: `Ingresso ${order.code}`,
            category_id: "tickets",
            quantity: 1,
            currency_id: "BRL",
            unit_price: Number(ticket.price),
          },
        ],
        payer: {
          name: first,
          surname: rest.join(" "),
          email,
          identification: { type: "CPF", number: cpf },
        },
        external_reference: String(order._id),
        statement_descriptor: "MIXCLUB",
        ...(isPublicApi ? { notification_url: `${apiUrl}/api/webhooks/mercadopago?source_news=webhooks` } : {}),
        back_urls: { success: returnUrl, pending: returnUrl, failure: returnUrl },
        ...(isPublicSite ? { auto_return: "approved" } : {}),
        payment_methods: { excluded_payment_types: [{ id: "ticket" }], installments: 12 },
        expires: true,
        expiration_date_to: new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
        metadata: { order_code: order.code },
      },
      String(order._id)
    );
    const initPoint = isSandboxToken(s.mpAccessToken) ? pref.sandbox_init_point || pref.init_point : pref.init_point;
    await Order.updateOne({ _id: order._id }, { $set: { "payment.preferenceId": pref.id, "payment.initPoint": initPoint } });
    res.status(201).json({ orderId: String(order._id), accessKey: order.accessKey, code: order.code, initPoint });
  } catch (err: any) {
    req.log.error({ err: err?.message, body: err instanceof MercadoPagoError ? err.body : undefined }, "Falha ao criar preferência MP");
    await Order.updateOne({ _id: order._id }, { $set: { status: "cancelled", cancelledAt: new Date(), cancelledBy: "erro_mp" } });
    const authProblem = err instanceof MercadoPagoError && (err.status === 401 || err.status === 403);
    res.status(502).json({
      error: authProblem
        ? "Pagamento online indisponível (credencial do Mercado Pago inválida)."
        : "Não foi possível iniciar o pagamento. Tente novamente em instantes.",
    });
  }
});

async function loadOrderForBuyer(id: string, key: string) {
  if (!/^[a-f0-9]{24}$/i.test(id) || !key) return null;
  await connectMongo();
  const order: any = await Order.findById(id);
  if (!order) return null;
  const a = Buffer.from(String(order.accessKey));
  const b = Buffer.from(String(key));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return order;
}

/** Página de retorno do comprador: status + QR quando pago. */
router.get("/orders/:id", async (req, res): Promise<void> => {
  let order = await loadOrderForBuyer(req.params.id, String(req.query.key ?? ""));
  if (!order) {
    res.status(404).json({ error: "Pedido não encontrado" });
    return;
  }
  const s = await getSettings();
  const siteUrl = order.siteUrl || resolveSiteUrl(s, req);

  // Se ainda pendente, pergunta ao Mercado Pago (no máx. a cada 8 s)
  const last = order.payment?.lastSyncAt ? new Date(order.payment.lastSyncAt).getTime() : 0;
  if (order.status === "pending" && Date.now() - last > 8_000) {
    try {
      order = (await syncOrderWithMercadoPago(order, siteUrl)) ?? order;
    } catch (err: any) {
      req.log.warn({ err: err?.message }, "Falha ao sincronizar pedido com MP");
    }
  }

  const paid = order.status === "paid";
  res.json({
    id: String(order._id),
    code: order.code,
    status: order.status,
    statusLabel: statusLabel(order.status),
    paymentStatus: order.payment?.status ?? null,
    paymentStatusDetail: order.payment?.statusDetail ?? null,
    initPoint: order.status === "pending" ? order.payment?.initPoint ?? null : null,
    ticketName: order.ticketName,
    amount: order.amount,
    eventName: order.eventName,
    eventDate: order.eventDate,
    eventLocation: order.eventLocation,
    buyer: {
      name: order.buyer.name,
      cpf: paid ? formatCpf(order.buyer.cpf) : maskCpf(order.buyer.cpf),
      birthDate: order.buyer.birthDate,
      email: order.buyer.email,
    },
    emailSent: !!order.emailSentAt,
    emailConfigured: emailConfigured(s),
    usedAt: order.usedAt,
    qrDataUrl: paid ? await ticketQrDataUrl(ticketQrUrl(siteUrl, order.ticketToken)) : null,
  });
});

/** Imagem do QR Code (usada no e-mail enviado pela Brevo). Só abre com a chave do pedido. */
router.get("/orders/:id/qr.png", async (req, res): Promise<void> => {
  const order = await loadOrderForBuyer(req.params.id, String(req.query.key ?? ""));
  if (!order || order.status !== "paid") {
    res.sendStatus(404);
    return;
  }
  const s = await getSettings();
  const siteUrl = s.siteUrl ? resolveSiteUrl(s, req) : order.siteUrl || resolveSiteUrl(s, req);
  const png = await ticketQrPng(ticketQrUrl(siteUrl, order.ticketToken));
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.send(png);
});

/** Reenvia o ingresso para o e-mail do comprador. */
router.post("/orders/:id/resend", async (req, res): Promise<void> => {
  const order = await loadOrderForBuyer(req.params.id, String(req.query.key ?? req.body?.key ?? ""));
  if (!order || order.status !== "paid") {
    res.status(404).json({ error: "Pedido não encontrado ou ainda não pago" });
    return;
  }
  if (!rateLimit(`resend:${order._id}`, 3, 30 * 60_000)) {
    res.status(429).json({ error: "Limite de reenvios atingido. Tente mais tarde." });
    return;
  }
  const s = await getSettings();
  const ok = await deliverTicket(order, order.siteUrl || resolveSiteUrl(s, req));
  if (!ok) {
    res.status(502).json({ error: "Não foi possível enviar o e-mail agora. Seu ingresso continua válido nesta página." });
    return;
  }
  res.json({ ok: true });
});

export default router;
