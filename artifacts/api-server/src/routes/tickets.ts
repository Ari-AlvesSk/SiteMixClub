import { Router, type IRouter } from "express";
import { db, ticketsTable } from "@workspace/db";
import { asc } from "drizzle-orm";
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
  { name: "Pista", price: "30", description: "Acesso à pista de dança" },
  { name: "VIP", price: "60", description: "Área VIP com serviço especial" },
  { name: "Camarote", price: "120", description: "Camarote exclusivo com open bar" },
];

async function ensureTicketsExist() {
  try {
    const existing = await db.select().from(ticketsTable).limit(1);
    if (existing.length === 0) {
      await db.insert(ticketsTable).values(DEFAULT_TICKETS);
    }
  } catch {
    // silently continue if seed fails
  }
}

function formatTicket(t: any) {
  return {
    id: String(t.id),
    name: t.name,
    price: Number(t.price),
    description: t.description,
  };
}

router.get("/tickets", async (_req, res): Promise<void> => {
  try {
    await ensureTicketsExist();
    const tickets = await db.select().from(ticketsTable).orderBy(asc(ticketsTable.price));
    res.json(tickets.map(formatTicket));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/tickets", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const parsed = UpdateTicketsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db.delete(ticketsTable);
  const created = await db.insert(ticketsTable).values(
    parsed.data.map((t) => ({ name: t.name, price: String(t.price), description: t.description }))
  ).returning();

  res.json(created.map(formatTicket));
});

export default router;
