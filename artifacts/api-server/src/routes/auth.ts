import { Router, type IRouter } from "express";
import crypto from "crypto";
import { db, adminsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function generateToken(adminId: string, username: string): string {
  const payload = JSON.stringify({ id: adminId, username, exp: Date.now() + 24 * 60 * 60 * 1000 });
  return Buffer.from(payload).toString("base64");
}

export function verifyToken(token: string): { id: string; username: string } | null {
  try {
    const payload = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    if (payload.exp < Date.now()) return null;
    return { id: payload.id, username: payload.username };
  } catch {
    return null;
  }
}

async function ensureAdminExists() {
  const existing = await db.select().from(adminsTable).limit(1);
  if (existing.length === 0) {
    const defaultPassword = process.env.ADMIN_PASSWORD || "mixclub2024";
    await db.insert(adminsTable).values({
      username: "admin",
      passwordHash: hashPassword(defaultPassword),
    });
    logger.info("Default admin created (username: admin)");
  }
}

router.post("/auth/login", async (req, res): Promise<void> => {
  await ensureAdminExists();

  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;
  const passwordHash = hashPassword(password);

  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.username, username)).limit(1);

  if (!admin || admin.passwordHash !== passwordHash) {
    req.log.warn({ username }, "Failed login attempt");
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }

  const token = generateToken(String(admin.id), admin.username);
  req.log.info({ adminId: admin.id }, "Admin logged in");
  res.json({ token, user: { id: String(admin.id), username: admin.username } });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Não autorizado" });
    return;
  }

  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Token inválido ou expirado" });
    return;
  }

  const [admin] = await db.select({ id: adminsTable.id, username: adminsTable.username })
    .from(adminsTable)
    .where(eq(adminsTable.id, Number(payload.id)))
    .limit(1);

  if (!admin) {
    res.status(401).json({ error: "Usuário não encontrado" });
    return;
  }

  res.json({ id: String(admin.id), username: admin.username });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  logger.info("Admin logged out");
  res.json({ message: "Logout realizado com sucesso" });
});

export default router;
