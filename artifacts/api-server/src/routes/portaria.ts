import { Router, type IRouter } from "express";
import { Order, EventConfig, connectMongo } from "../lib/mongo";
import { requireStaff } from "../lib/auth";
import { extractTicketToken, portariaOrderView } from "../lib/orders";
import { onlyDigits } from "../lib/validation";

const router: IRouter = Router();

router.use("/portaria", requireStaff);

type ScanResult = "ok" | "usado" | "nao_pago" | "estornado" | "cancelado" | "invalido";

const MESSAGES: Record<ScanResult, string> = {
  ok: "Entrada liberada",
  usado: "Ingresso já utilizado",
  nao_pago: "Pagamento não confirmado",
  estornado: "Ingresso estornado — não aceitar",
  cancelado: "Ingresso cancelado — não aceitar",
  invalido: "QR Code inválido",
};

async function checkIn(filter: Record<string, unknown>, staffName: string) {
  await connectMongo();
  const now = new Date();
  // Operação atômica: só um leitor consegue marcar como usado
  const updated: any = await Order.findOneAndUpdate(
    { ...filter, status: "paid", usedAt: null },
    { $set: { usedAt: now, usedBy: staffName }, $push: { scanLog: { at: now, by: staffName, result: "ok" } } },
    { returnDocument: "after" }
  );
  if (updated) return { result: "ok" as ScanResult, order: updated };

  const existing: any = await Order.findOne(filter);
  if (!existing) return { result: "invalido" as ScanResult, order: null };

  let result: ScanResult = "invalido";
  if (existing.status === "paid" && existing.usedAt) result = "usado";
  else if (existing.status === "pending") result = "nao_pago";
  else if (existing.status === "refunded") result = "estornado";
  else if (existing.status === "cancelled") result = "cancelado";

  await Order.updateOne(
    { _id: existing._id },
    { $push: { scanLog: { $each: [{ at: now, by: staffName, result }], $slice: -50 } } }
  );
  return { result, order: existing };
}

function respond(res: any, result: ScanResult, order: any) {
  res.json({ result, message: MESSAGES[result], order: order ? portariaOrderView(order) : null });
}

/** Lê o QR Code (token) e dá entrada — uma única vez. */
router.post("/portaria/validar", async (req, res): Promise<void> => {
  const token = extractTicketToken(String(req.body?.token ?? ""));
  if (!token || token.length < 16 || token.length > 100) {
    respond(res, "invalido", null);
    return;
  }
  const { result, order } = await checkIn({ ticketToken: token }, req.user!.displayName || req.user!.username);
  respond(res, result, order);
});

/** Entrada manual (quando o QR não lê): busca pelo código ou CPF e confirma pelo id. */
router.post("/portaria/entrada-manual", async (req, res): Promise<void> => {
  const id = String(req.body?.orderId ?? "");
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    respond(res, "invalido", null);
    return;
  }
  const { result, order } = await checkIn({ _id: id }, req.user!.displayName || req.user!.username);
  respond(res, result, order);
});

router.get("/portaria/buscar", async (req, res): Promise<void> => {
  await connectMongo();
  const q = String(req.query.q ?? "").trim();
  if (q.length < 3) {
    res.json([]);
    return;
  }
  const digits = onlyDigits(q);
  const or: Record<string, unknown>[] = [{ code: q.toUpperCase().startsWith("MIX-") ? q.toUpperCase() : `MIX-${q.toUpperCase()}` }];
  if (digits.length === 11) or.push({ "buyer.cpf": digits });
  if (q.length >= 3 && !/^\d+$/.test(q)) {
    or.push({ "buyer.name": { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } });
  }
  const found = await Order.find({ $or: or, status: { $in: ["paid", "refunded", "cancelled"] } })
    .sort({ createdAt: -1 })
    .limit(15);
  res.json(found.map(portariaOrderView));
});

/** Placar da noite: vendidos x entraram (evento atual). */
router.get("/portaria/resumo", async (_req, res): Promise<void> => {
  await connectMongo();
  const config: any = await EventConfig.findOne({ key: "main" }).lean();
  const filter: Record<string, unknown> = { status: "paid" };
  if (config?.eventName) filter.eventName = config.eventName;
  const [sold, entered, recent] = await Promise.all([
    Order.countDocuments(filter),
    Order.countDocuments({ ...filter, usedAt: { $ne: null } }),
    Order.find({ usedAt: { $ne: null } }).sort({ usedAt: -1 }).limit(8),
  ]);
  res.json({
    eventName: config?.eventName ?? null,
    eventDate: config?.eventDate ?? null,
    sold,
    entered,
    remaining: Math.max(0, sold - entered),
    recent: recent.map(portariaOrderView),
  });
});

export default router;
