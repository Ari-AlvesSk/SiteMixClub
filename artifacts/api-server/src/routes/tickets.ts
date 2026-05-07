import { Router, type IRouter } from "express";
import { Ticket, connectMongo } from "../lib/mongo";
import { UpdateTicketsBody } from "@workspace/api-zod";
import { verifyToken } from "./auth";

const router: IRouter = Router();

function requireAdmin(req: any, res: any): { id: string; username: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Não autorizado" });
    return null;
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Token inválido ou expirado" });
    return null;
  }
  return payload;
}

const DEFAULT_TICKETS = [
  { name: "Pista", price: 30, description: "Acesso à pista de dança" },
  { name: "VIP", price: 60, description: "Área VIP com serviço especial" },
  { name: "Camarote", price: 120, description: "Camarote exclusivo com open bar" },
];

async function ensureTicketsExist() {
  await connectMongo();
  try {
    const count = await Ticket.countDocuments();
    if (count === 0) {
      await Ticket.insertMany(DEFAULT_TICKETS);
    }
  } catch (err) {
    // If seed fails (e.g. DB case conflict), silently continue
  }
}

function formatTicket(t: any) {
  return {
    id: t._id.toString(),
    name: t.name,
    price: t.price,
    description: t.description,
  };
}

router.get("/tickets", async (_req, res): Promise<void> => {
  try {
    await ensureTicketsExist();
    const tickets = await Ticket.find().sort({ price: 1 });
    if (tickets.length === 0) {
      res.json(DEFAULT_TICKETS.map((t, i) => ({ id: String(i + 1), ...t })));
      return;
    }
    res.json(tickets.map(formatTicket));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/tickets", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const parsed = UpdateTicketsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await Ticket.deleteMany({});
  const created = await Ticket.insertMany(parsed.data);
  res.json(created.map(formatTicket));
});

export default router;
