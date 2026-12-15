import { Router, type IRouter } from "express";
import { EventConfig, connectMongo } from "../lib/mongo";
import { UpdateEventConfigBody } from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

const DEFAULT_CONFIG = {
  key: "main",
  eventName: "Mix Club - A Festa do Ano",
  eventDate: null,
  eventLocation: "Mix Club - Goiânia, GO",
};

async function ensureConfigExists() {
  await connectMongo();
  try {
    const config = await EventConfig.findOne({ key: "main" });
    if (!config) {
      await EventConfig.create(DEFAULT_CONFIG);
    }
  } catch (err) {
    // If seed fails (e.g. DB case conflict), silently continue
  }
}

function formatConfig(c: any) {
  return {
    eventName: c.eventName,
    eventDate: c.eventDate ?? null,
    eventLocation: c.eventLocation,
  };
}

router.get("/event-config", async (req, res): Promise<void> => {
  try {
    await ensureConfigExists();
    const config = await EventConfig.findOne({ key: "main" });
    if (!config) {
      res.json({ eventName: "Mix Club", eventDate: null, eventLocation: "Goiânia, GO" });
      return;
    }
    res.json(formatConfig(config));
  } catch (err: any) {
    req.log.error({ err: err?.message }, "Erro na consulta pública");
    res.status(500).json({ error: "Erro interno. Tente novamente." });
  }
});

router.put("/event-config", requireAdmin, async (req, res): Promise<void> => {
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
    { returnDocument: "after" }
  );

  res.json(formatConfig(config));
});

export default router;
