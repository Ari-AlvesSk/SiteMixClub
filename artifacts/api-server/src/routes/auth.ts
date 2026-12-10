import { Router, type IRouter } from "express";
import { Admin, connectMongo } from "../lib/mongo";
import { LoginBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";
import {
  authenticate,
  clientIp,
  hashPassword,
  rateLimit,
  signToken,
  verifyPassword,
  type Role,
} from "../lib/auth";

const router: IRouter = Router();

const WEAK_DEFAULT = "mix2024";

async function ensureAdminExists() {
  await connectMongo();
  const count = await Admin.countDocuments();
  if (count === 0) {
    const initial = process.env.ADMIN_PASSWORD || WEAK_DEFAULT;
    await Admin.create({
      username: "admin",
      passwordHash: hashPassword(initial),
      role: "admin",
      mustChangePassword: initial === WEAK_DEFAULT,
    });
    logger.info("Admin padrão criado (usuário: admin)");
  }
}

function userView(a: any) {
  return {
    id: String(a._id),
    username: a.username,
    role: (a.role as Role) ?? "admin",
    displayName: a.displayName ?? null,
    mustChangePassword: !!a.mustChangePassword,
  };
}

function escapeRegex(v: string) {
  return v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.post("/auth/login", async (req, res): Promise<void> => {
  await ensureAdminExists();

  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Informe usuário e senha" });
    return;
  }
  const username = parsed.data.username.trim();
  const { password } = parsed.data;

  const ip = clientIp(req);
  const userKey = username.toLowerCase();
  if (!rateLimit(`login:${ip}`, 20, 15 * 60_000) || !rateLimit(`login:${ip}:${userKey}`, 8, 15 * 60_000)) {
    res.status(429).json({ error: "Muitas tentativas. Aguarde 15 minutos." });
    return;
  }

  const admin: any = await Admin.findOne({ username: { $regex: `^${escapeRegex(username)}$`, $options: "i" } });
  const check = admin ? verifyPassword(password, admin.passwordHash) : { ok: false, legacy: false };

  if (!admin || !check.ok || admin.active === false) {
    req.log.warn({ username: userKey }, "Falha de login");
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }

  // Senha antiga salva em texto puro → converte para hash na hora
  if (check.legacy) {
    admin.passwordHash = hashPassword(password);
    if (password === WEAK_DEFAULT) admin.mustChangePassword = true;
  }
  if (!admin.role) admin.role = "admin";
  admin.lastLoginAt = new Date();
  await admin.save();

  const token = await signToken({ id: String(admin._id), username: admin.username, role: admin.role });
  req.log.info({ adminId: String(admin._id), role: admin.role }, "Login");
  res.json({ token, user: userView(admin) });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const user = await authenticate(req);
  if (!user) {
    res.status(401).json({ error: "Token inválido ou expirado" });
    return;
  }
  res.json(user);
});

router.post("/auth/change-password", async (req, res): Promise<void> => {
  const user = await authenticate(req);
  if (!user) {
    res.status(401).json({ error: "Não autorizado" });
    return;
  }
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    res.status(400).json({ error: "A nova senha precisa ter pelo menos 8 caracteres" });
    return;
  }
  if (newPassword === WEAK_DEFAULT) {
    res.status(400).json({ error: "Escolha uma senha diferente da padrão" });
    return;
  }
  const admin: any = await Admin.findById(user.id);
  if (!admin || !verifyPassword(String(currentPassword ?? ""), admin.passwordHash).ok) {
    res.status(400).json({ error: "Senha atual incorreta" });
    return;
  }
  admin.passwordHash = hashPassword(newPassword);
  admin.mustChangePassword = false;
  await admin.save();
  res.json({ ok: true });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.json({ message: "Logout realizado com sucesso" });
});

export default router;
