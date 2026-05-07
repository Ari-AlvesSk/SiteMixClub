import { Router, type IRouter } from "express";
import { EventConfig, connectMongo } from "../lib/mongo";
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
  await connectMongo();
  const config = await EventConfig.findOne({ key: "main" });
  if (!config) {
    await EventConfig.create(DEFAULT_CONFIG);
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
  await ensureConfigExists();
  const config = await EventConfig.findOne({ key: "main" });
  res.json(formatConfig(config));
});

router.put("/event-config", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();
  await ensureConfigExists();

  const parsed = UpdateEventConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const config = await EventConfig.findOneAndUpdate(
    { key: "main" },
    {
      ...(parsed.data.eventName !== undefined && { eventName: parsed.data.eventName }),
      ...(parsed.data.eventDate !== undefined && { eventDate: parsed.data.eventDate }),
      ...(parsed.data.eventLocation !== undefined && { eventLocation: parsed.data.eventLocation }),
    },
    { new: true }
  );

  res.json(formatConfig(config));
});

export default router;
