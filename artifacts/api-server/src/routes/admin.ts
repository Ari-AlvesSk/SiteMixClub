import { Router, type IRouter } from "express";
import { Admin, Order, Ticket, connectMongo } from "../lib/mongo";
import { hashPassword, requireAdmin } from "../lib/auth";
import {
  getSettings,
  publicSettings,
  resolveApiUrl,
  resolveSiteUrl,
  updateSettings,
  type AppSettings,
} from "../lib/settings";
import { getAccount, isSandboxToken, MercadoPagoError } from "../lib/mercadopago";
import { sendTestEmail } from "../lib/mailer";
import { adminOrderView, deliverTicket, statusLabel, syncOrderWithMercadoPago } from "../lib/orders";
import { formatCpf, formatDateBr, isValidEmail, onlyDigits } from "../lib/validation";

const router: IRouter = Router();

router.use("/admin", requireAdmin);

// ─── Filtros comuns do extrato ──────────────────────────────────────────────
function buildOrderFilter(q: Record<string, unknown>) {
  const filter: Record<string, any> = {};
  const status = String(q.status ?? "");
  if (["pending", "paid", "cancelled", "refunded"].includes(status)) filter.status = status;
  if (status === "used") {
    filter.status = "paid";
    filter.usedAt = { $ne: null };
  }
  const from = String(q.from ?? "");
  const to = String(q.to ?? "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    filter.createdAt = {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(from)) filter.createdAt.$gte = new Date(`${from}T00:00:00-03:00`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) filter.createdAt.$lte = new Date(`${to}T23:59:59.999-03:00`);
  }
  const ticket = String(q.ticket ?? "");
  if (ticket) filter.ticketName = ticket;
  const search = String(q.q ?? "").trim();
  if (search) {
    const digits = onlyDigits(search);
    const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ "buyer.name": rx }, { "buyer.email": rx }, { code: rx }, { "payment.paymentId": search }];
    if (digits.length >= 5) filter.$or.push({ "buyer.cpf": { $regex: digits } });
  }
  return filter;
}

// ─── Resumo financeiro ──────────────────────────────────────────────────────
router.get("/admin/finance/summary", async (req, res): Promise<void> => {
  await connectMongo();
  const base = buildOrderFilter({ ...req.query, status: "" });
  const [byStatus, paidAgg, byTicket, daily, byMethod] = await Promise.all([
    Order.aggregate([{ $match: base }, { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$amount" } } }]),
    Order.aggregate([
      { $match: { ...base, status: "paid" } },
      {
        $group: {
          _id: null,
          gross: { $sum: "$amount" },
          net: { $sum: { $ifNull: ["$payment.netAmount", "$amount"] } },
          fees: { $sum: { $ifNull: ["$payment.feeAmount", 0] } },
          count: { $sum: 1 },
          used: { $sum: { $cond: [{ $ne: ["$usedAt", null] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: { ...base, status: "paid" } },
      { $group: { _id: "$ticketName", count: { $sum: 1 }, total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]),
    Order.aggregate([
      { $match: { ...base, status: "paid" } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: { $ifNull: ["$payment.paidAt", "$createdAt"] }, timezone: "America/Sao_Paulo" } },
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { ...base, status: "paid" } },
      { $group: { _id: { $ifNull: ["$payment.method", "Outro"] }, count: { $sum: 1 }, total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]),
  ]);
  const p = paidAgg[0] ?? { gross: 0, net: 0, fees: 0, count: 0, used: 0 };
  const statusMap = Object.fromEntries(byStatus.map((s: any) => [s._id, { count: s.count, total: s.total }]));
  res.json({
    gross: p.gross,
    net: p.net,
    fees: p.fees,
    paidCount: p.count,
    usedCount: p.used,
    averageTicket: p.count ? p.gross / p.count : 0,
    pendingCount: statusMap.pending?.count ?? 0,
    refundedCount: statusMap.refunded?.count ?? 0,
    refundedTotal: statusMap.refunded?.total ?? 0,
    cancelledCount: statusMap.cancelled?.count ?? 0,
    byTicket: byTicket.map((t: any) => ({ name: t._id, count: t.count, total: t.total })),
    byMethod: byMethod.map((t: any) => ({ method: t._id, count: t.count, total: t.total })),
    daily: daily.map((d: any) => ({ date: d._id, count: d.count, total: d.total })),
  });
});

// ─── Extrato de vendas ──────────────────────────────────────────────────────
router.get("/admin/orders", async (req, res): Promise<void> => {
  await connectMongo();
  const filter = buildOrderFilter(req.query);
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(5, Number(req.query.pageSize) || 25));
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
    Order.countDocuments(filter),
  ]);
  res.json({ items: items.map(adminOrderView), total, page, pageSize });
});

function csvCell(v: unknown) {
  const s = String(v ?? "");
  // evita fórmula no Excel e escapa aspas
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

router.get("/admin/orders/export.csv", async (req, res): Promise<void> => {
  await connectMongo();
  const orders: any[] = await Order.find(buildOrderFilter(req.query)).sort({ createdAt: -1 }).limit(20000).lean();
  const header = [
    "Data do pedido", "Código", "Status", "Ingresso", "Evento", "Valor (R$)", "Líquido (R$)", "Taxa (R$)",
    "Forma de pagamento", "ID pagamento MP", "Pago em", "Nome", "CPF", "Nascimento", "E-mail", "Telefone",
    "E-mail enviado", "Entrada em", "Liberado por",
  ];
  const fmtDateTime = (d: any) => (d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
  const money = (n: any) => (n === null || n === undefined ? "" : Number(n).toFixed(2).replace(".", ","));
  const lines = orders.map((o) =>
    [
      fmtDateTime(o.createdAt), o.code, statusLabel(o.status), o.ticketName, o.eventName, money(o.amount),
      money(o.payment?.netAmount), money(o.payment?.feeAmount), o.payment?.method ?? "", o.payment?.paymentId ?? "",
      fmtDateTime(o.payment?.paidAt), o.buyer?.name, formatCpf(o.buyer?.cpf ?? ""), formatDateBr(o.buyer?.birthDate),
      o.buyer?.email, o.buyer?.phone ?? "", o.emailSentAt ? "Sim" : "Não", fmtDateTime(o.usedAt), o.usedBy ?? "",
    ]
      .map(csvCell)
      .join(";")
  );
  const csv = "﻿" + [header.map(csvCell).join(";"), ...lines].join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="extrato-mixclub-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

async function findOrder(id: string) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectMongo();
  return Order.findById(id);
}

router.post("/admin/orders/:id/resend", async (req, res): Promise<void> => {
  const order: any = await findOrder(req.params.id);
  if (!order || order.status !== "paid") {
    res.status(400).json({ error: "Só é possível reenviar ingressos pagos" });
    return;
  }
  const email = req.body?.email ? String(req.body.email).trim().toLowerCase() : null;
  if (email) {
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "E-mail inválido" });
      return;
    }
    order.buyer.email = email;
    await order.save();
  }
  const s = await getSettings();
  const ok = await deliverTicket(order, resolveSiteUrl(s, req));
  const fresh = await Order.findById(order._id);
  if (!ok) {
    res.status(502).json({ error: fresh?.emailError || "Falha ao enviar e-mail", order: adminOrderView(fresh) });
    return;
  }
  res.json(adminOrderView(fresh));
});

router.post("/admin/orders/:id/sync", async (req, res): Promise<void> => {
  const order: any = await findOrder(req.params.id);
  if (!order) {
    res.status(404).json({ error: "Pedido não encontrado" });
    return;
  }
  try {
    const s = await getSettings();
    const updated = await syncOrderWithMercadoPago(order, resolveSiteUrl(s, req));
    res.json(adminOrderView(updated ?? order));
  } catch (err: any) {
    res.status(502).json({ error: err?.message ?? "Falha ao consultar o Mercado Pago" });
  }
});

router.post("/admin/orders/:id/cancel", async (req, res): Promise<void> => {
  const order: any = await findOrder(req.params.id);
  if (!order) {
    res.status(404).json({ error: "Pedido não encontrado" });
    return;
  }
  order.status = req.body?.refunded ? "refunded" : "cancelled";
  order.cancelledAt = new Date();
  order.cancelledBy = req.user!.username;
  await order.save();
  res.json(adminOrderView(order));
});

router.post("/admin/orders/:id/undo-checkin", async (req, res): Promise<void> => {
  const order: any = await findOrder(req.params.id);
  if (!order || !order.usedAt) {
    res.status(400).json({ error: "Este ingresso não tem entrada registrada" });
    return;
  }
  order.usedAt = null;
  order.usedBy = null;
  order.scanLog.push({ at: new Date(), by: req.user!.username, result: "entrada_desfeita" });
  await order.save();
  res.json(adminOrderView(order));
});

// ─── Configurações (Mercado Pago, e-mail, URLs) ─────────────────────────────
router.get("/admin/settings", async (req, res): Promise<void> => {
  const s = await getSettings(true);
  const apiUrl = resolveApiUrl(s, req);
  res.json({
    ...publicSettings(s),
    effectiveApiUrl: apiUrl,
    effectiveSiteUrl: resolveSiteUrl(s, req),
    webhookUrl: `${apiUrl}/api/webhooks/mercadopago`,
  });
});

router.put("/admin/settings", async (req, res): Promise<void> => {
  const b = req.body ?? {};
  const patch: Partial<AppSettings> = {};
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);

  // Segredos: só altera se vier preenchido; "clear" apaga
  if (str(b.mpAccessToken)) {
    const t = str(b.mpAccessToken)!;
    if (!/^(APP_USR|TEST)-[\w-]{20,}$/.test(t)) {
      res.status(400).json({ error: "O Access Token do Mercado Pago deve começar com APP_USR- (produção) ou TEST- (teste)" });
      return;
    }
    patch.mpAccessToken = t;
  }
  if (b.mpAccessTokenClear === true) patch.mpAccessToken = "";
  if (str(b.mpWebhookSecret)) patch.mpWebhookSecret = str(b.mpWebhookSecret);
  if (b.mpWebhookSecretClear === true) patch.mpWebhookSecret = "";
  if (str(b.smtpPass)) patch.smtpPass = str(b.smtpPass);
  if (b.smtpPassClear === true) patch.smtpPass = "";
  if (str(b.brevoApiKey)) {
    const k = str(b.brevoApiKey)!;
    if (!/^xkeysib-[\w-]{20,}$/.test(k)) {
      res.status(400).json({ error: "A chave de API da Brevo começa com xkeysib- (não use a chave SMTP, que começa com xsmtpsib-)" });
      return;
    }
    patch.brevoApiKey = k;
  }
  if (b.brevoApiKeyClear === true) patch.brevoApiKey = "";
  if (b.mailProvider === "brevo" || b.mailProvider === "smtp") patch.mailProvider = b.mailProvider;

  for (const key of ["mpPublicKey", "smtpHost", "smtpUser", "mailFromName", "mailFromEmail"] as const) {
    if (str(b[key]) !== undefined) patch[key] = str(b[key])!;
  }
  for (const key of ["siteUrl", "apiUrl"] as const) {
    const v = str(b[key]);
    if (v !== undefined) {
      if (v && !/^https?:\/\/[^\s]+$/.test(v)) {
        res.status(400).json({ error: `Endereço inválido em ${key === "siteUrl" ? "URL do site" : "URL da API"}` });
        return;
      }
      patch[key] = v.replace(/\/+$/, "");
    }
  }
  if (b.smtpPort !== undefined) patch.smtpPort = Number(b.smtpPort) || 465;
  if (typeof b.smtpSecure === "boolean") patch.smtpSecure = b.smtpSecure;
  if (typeof b.salesEnabled === "boolean") patch.salesEnabled = b.salesEnabled;

  const s = await updateSettings(patch);
  const apiUrl = resolveApiUrl(s, req);
  res.json({
    ...publicSettings(s),
    effectiveApiUrl: apiUrl,
    effectiveSiteUrl: resolveSiteUrl(s, req),
    webhookUrl: `${apiUrl}/api/webhooks/mercadopago`,
  });
});

router.post("/admin/settings/test-mp", async (_req, res): Promise<void> => {
  const s = await getSettings(true);
  if (!s.mpAccessToken) {
    res.status(400).json({ error: "Cole o Access Token do Mercado Pago e salve primeiro" });
    return;
  }
  try {
    const acc = await getAccount(s.mpAccessToken);
    res.json({
      ok: true,
      sandbox: isSandboxToken(s.mpAccessToken),
      account: { id: acc.id, nickname: acc.nickname, email: acc.email ?? null, site: acc.site_id },
    });
  } catch (err: any) {
    const status = err instanceof MercadoPagoError ? err.status : 0;
    res.status(400).json({
      error: status === 401 ? "Token recusado pelo Mercado Pago (inválido ou revogado)" : err?.message ?? "Falha ao conectar",
    });
  }
});

router.post("/admin/settings/test-email", async (req, res): Promise<void> => {
  const to = String(req.body?.to ?? "").trim();
  if (!isValidEmail(to)) {
    res.status(400).json({ error: "Informe um e-mail válido para o teste" });
    return;
  }
  try {
    await sendTestEmail(to);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: `Falha no envio: ${err?.message ?? err}` });
  }
});

// ─── Tipos de ingresso (com venda online e limite) ──────────────────────────
router.get("/admin/tickets", async (_req, res): Promise<void> => {
  await connectMongo();
  const list: any[] = await Ticket.find().sort({ price: 1 }).lean();
  const sold = await Order.aggregate([{ $match: { status: "paid" } }, { $group: { _id: "$ticketTypeId", count: { $sum: 1 } } }]);
  const soldMap = new Map(sold.map((s: any) => [s._id, s.count]));
  res.json(
    list.map((t) => ({
      id: String(t._id),
      name: t.name,
      price: t.price,
      description: t.description,
      onlineSale: t.onlineSale !== false,
      capacity: t.capacity ?? null,
      sold: soldMap.get(String(t._id)) ?? 0,
    }))
  );
});

router.put("/admin/tickets", async (req, res): Promise<void> => {
  await connectMongo();
  const items = Array.isArray(req.body) ? req.body : [];
  if (!items.length || items.length > 20) {
    res.status(400).json({ error: "Envie de 1 a 20 ingressos" });
    return;
  }
  const clean = [];
  for (const it of items) {
    const name = String(it?.name ?? "").trim().slice(0, 60);
    const price = Math.round(Number(it?.price) * 100) / 100;
    if (!name || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: "Cada ingresso precisa de nome e preço válido" });
      return;
    }
    const capacity = it?.capacity === null || it?.capacity === "" || it?.capacity === undefined ? null : Math.max(0, Math.floor(Number(it.capacity)));
    clean.push({
      id: /^[a-f0-9]{24}$/i.test(String(it?.id ?? "")) ? String(it.id) : null,
      name,
      price,
      description: String(it?.description ?? "").trim().slice(0, 200) || " ",
      onlineSale: it?.onlineSale !== false,
      capacity: Number.isFinite(capacity as number) ? capacity : null,
    });
  }
  const keepIds: string[] = [];
  for (const t of clean) {
    const { id, ...data } = t;
    if (id && (await Ticket.exists({ _id: id }))) {
      await Ticket.updateOne({ _id: id }, { $set: data });
      keepIds.push(id);
    } else {
      const created: any = await Ticket.create(data);
      keepIds.push(String(created._id));
    }
  }
  await Ticket.deleteMany({ _id: { $nin: keepIds } });
  res.json({ ok: true });
});

// ─── Usuários (admin e portaria) ────────────────────────────────────────────
function userView(u: any) {
  return {
    id: String(u._id),
    username: u.username,
    displayName: u.displayName ?? null,
    role: u.role ?? "admin",
    active: u.active !== false,
    lastLoginAt: u.lastLoginAt ?? null,
    createdAt: u.createdAt,
  };
}

router.get("/admin/users", async (_req, res): Promise<void> => {
  await connectMongo();
  const users = await Admin.find().sort({ role: 1, username: 1 });
  res.json(users.map(userView));
});

router.post("/admin/users", async (req, res): Promise<void> => {
  await connectMongo();
  const username = String(req.body?.username ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const role = req.body?.role === "admin" ? "admin" : "portaria";
  const displayName = String(req.body?.displayName ?? "").trim().slice(0, 60) || null;
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    res.status(400).json({ error: "Usuário: 3 a 30 caracteres (letras, números, ponto, hífen)" });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: "A senha precisa ter pelo menos 8 caracteres" });
    return;
  }
  if (await Admin.exists({ username })) {
    res.status(409).json({ error: "Já existe um usuário com esse nome" });
    return;
  }
  const user = await Admin.create({ username, passwordHash: hashPassword(password), role, displayName });
  res.status(201).json(userView(user));
});

router.patch("/admin/users/:id", async (req, res): Promise<void> => {
  await connectMongo();
  const user: any = /^[a-f0-9]{24}$/i.test(req.params.id) ? await Admin.findById(req.params.id) : null;
  if (!user) {
    res.status(404).json({ error: "Usuário não encontrado" });
    return;
  }
  const isSelf = String(user._id) === req.user!.id;
  if (typeof req.body?.password === "string" && req.body.password) {
    if (req.body.password.length < 8) {
      res.status(400).json({ error: "A senha precisa ter pelo menos 8 caracteres" });
      return;
    }
    user.passwordHash = hashPassword(req.body.password);
    user.mustChangePassword = false;
  }
  if (typeof req.body?.displayName === "string") user.displayName = req.body.displayName.trim().slice(0, 60) || null;
  if (typeof req.body?.active === "boolean") {
    if (isSelf && !req.body.active) {
      res.status(400).json({ error: "Você não pode desativar o próprio usuário" });
      return;
    }
    user.active = req.body.active;
  }
  if (req.body?.role === "admin" || req.body?.role === "portaria") {
    if (isSelf && req.body.role !== "admin") {
      res.status(400).json({ error: "Você não pode tirar seu próprio acesso de admin" });
      return;
    }
    user.role = req.body.role;
  }
  await user.save();
  res.json(userView(user));
});

router.delete("/admin/users/:id", async (req, res): Promise<void> => {
  await connectMongo();
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: "Você não pode excluir o próprio usuário" });
    return;
  }
  const user: any = /^[a-f0-9]{24}$/i.test(req.params.id) ? await Admin.findById(req.params.id) : null;
  if (!user) {
    res.status(404).json({ error: "Usuário não encontrado" });
    return;
  }
  if ((user.role ?? "admin") === "admin" && (await Admin.countDocuments({ role: { $in: ["admin", null] }, active: { $ne: false } })) <= 1) {
    res.status(400).json({ error: "É preciso manter pelo menos um admin ativo" });
    return;
  }
  await user.deleteOne();
  res.sendStatus(204);
});

export default router;
