import { Router, type IRouter } from "express";
import { db, eventConfigTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateEventConfigBody } from "@workspace/api-zod";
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

const DEFAULT_CONFIG = {
  key: "main",
  eventName: "Mix Club - A Festa do Ano",
  eventDate: null,
  eventLocation: "Mix Club - Goiânia, GO",
};

async function ensureConfigExists() {
  try {
    const existing = await db.select().from(eventConfigTable).where(eq(eventConfigTable.key, "main")).limit(1);
    if (existing.length === 0) {
      await db.insert(eventConfigTable).values(DEFAULT_CONFIG);
    }
  } catch {
    // silently continue if seed fails
  }
}

function formatConfig(c: any) {
  return {
    eventName: c.eventName,
    eventDate: c.eventDate ?? null,
    eventLocation: c.eventLocation,
  };
}

router.get("/event-config", async (_req, res): Promise<void> => {
  try {
    await ensureConfigExists();
    const [config] = await db.select().from(eventConfigTable).where(eq(eventConfigTable.key, "main")).limit(1);
    if (!config) {
      res.json({ eventName: "Mix Club", eventDate: null, eventLocation: "Goiânia, GO" });
      return;
    }
    res.json(formatConfig(config));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/event-config", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await ensureConfigExists();

  const parsed = UpdateEventConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof eventConfigTable.$inferInsert> = {};
  if (parsed.data.eventName !== undefined) updateData.eventName = parsed.data.eventName;
  if (parsed.data.eventDate !== undefined) updateData.eventDate = parsed.data.eventDate;
  if (parsed.data.eventLocation !== undefined) updateData.eventLocation = parsed.data.eventLocation;

  const [config] = await db.update(eventConfigTable)
    .set(updateData)
    .where(eq(eventConfigTable.key, "main"))
    .returning();

  res.json(formatConfig(config));
});

export default router;
