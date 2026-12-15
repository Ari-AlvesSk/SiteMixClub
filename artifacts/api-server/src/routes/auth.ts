import { Router, type IRouter, type Request, type Response } from "express";
import QRCode from "qrcode";
import { Admin, connectMongo } from "../lib/mongo";
import { LoginBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { audit } from "../lib/audit";
import { checkMfaCode } from "../lib/mfa";
import { open, seal } from "../lib/secretbox";
import { hashRecoveryCode, matchTotp, newRecoveryCodes, newTotpSecret, otpauthUrl } from "../lib/totp";
import {
  adminPasswordProblem,
  authenticate,
  clientIp,
  hashPassword,
  rateLimit,
  signToken,
  verifyPassword,
  wastePasswordTime,
  type AuthUser,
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
      mustChangePassword: adminPasswordProblem(initial, "admin") !== null,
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
    mfaEnabled: !!a.mfaEnabled,
  };
}

function escapeRegex(v: string) {
  return v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Sessão completa de admin (senha + segunda etapa). */
async function fullToken(userId: string) {
  const a: any = await Admin.findById(userId).lean();
  return signToken({ id: String(a._id), username: a.username, role: "admin", tokenVersion: a.tokenVersion ?? 0, mfaOk: true });
}

/** Exige um admin logado; devolve null (e já responde) se não for. */
async function adminFrom(req: Request, res: Response, opts: { mfa?: boolean } = {}): Promise<AuthUser | null> {
  const user = await authenticate(req);
  if (!user || user.role !== "admin" || (opts.mfa && !user.mfaOk)) {
    res.status(401).json({ error: "Não autorizado. Faça login novamente." });
    return null;
  }
  req.user = user;
  return user;
}

router.post("/auth/login", async (req, res): Promise<void> => {
  await ensureAdminExists();

  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success || parsed.data.username.length > 60) {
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
  if (!admin) await wastePasswordTime(password);
  const check = admin ? await verifyPassword(password, admin.passwordHash) : { ok: false, legacy: false };
  const isAdmin = !!admin && (admin.role ?? "admin") === "admin";

  if (!admin || !check.ok || admin.active === false) {
    req.log.warn({ username: userKey }, "Falha de login");
    if (isAdmin) audit(req, "login_falhou", "Senha incorreta ou usuário desativado", admin.username);
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }

  // Senha antiga salva em texto puro → converte para hash na hora
  if (check.legacy) admin.passwordHash = hashPassword(password);
  if (!admin.role) admin.role = "admin";
  // Admin com senha fora da regra atual precisa trocar antes de usar o painel
  if (isAdmin && adminPasswordProblem(password, admin.username)) admin.mustChangePassword = true;
  admin.lastLoginAt = new Date();
  await admin.save();

  // Para admins este token ainda não abre o painel: falta a segunda etapa
  const token = await signToken({
    id: String(admin._id),
    username: admin.username,
    role: admin.role,
    tokenVersion: admin.tokenVersion ?? 0,
  });
  req.log.info({ adminId: String(admin._id), role: admin.role }, "Login");
  res.json({
    token,
    user: userView(admin),
    ...(isAdmin ? { mfa: admin.mfaEnabled ? "code" : "setup" } : {}),
  });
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
  req.user = user;
  // Com a segunda etapa ativa, trocar a senha também exige ter passado por ela
  if (user.role === "admin" && user.mfaEnabled && !user.mfaOk) {
    res.status(403).json({ error: "Confirme o código do aplicativo autenticador", code: "mfa_required" });
    return;
  }
  if (!rateLimit(`pwd:${user.id}`, 8, 15 * 60_000)) {
    res.status(429).json({ error: "Muitas tentativas. Aguarde 15 minutos." });
    return;
  }
  const newPassword = String(req.body?.newPassword ?? "");
  const currentPassword = String(req.body?.currentPassword ?? "");
  const problem =
    user.role === "admin"
      ? adminPasswordProblem(newPassword, user.username)
      : newPassword.length < 8
        ? "A nova senha precisa ter pelo menos 8 caracteres"
        : null;
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }
  const admin: any = await Admin.findById(user.id);
  if (!admin || !(await verifyPassword(currentPassword, admin.passwordHash)).ok) {
    res.status(400).json({ error: "Senha atual incorreta" });
    return;
  }
  if (currentPassword === newPassword) {
    res.status(400).json({ error: "A nova senha precisa ser diferente da atual" });
    return;
  }
  admin.passwordHash = hashPassword(newPassword);
  admin.mustChangePassword = false;
  if (user.role === "admin") admin.tokenVersion = (admin.tokenVersion ?? 0) + 1; // sai de todos os aparelhos
  await admin.save();
  if (user.role === "admin") audit(req, "senha_alterada");
  // Devolve um token novo para quem trocou continuar logado
  const token = await signToken({
    id: user.id,
    username: user.username,
    role: user.role,
    tokenVersion: admin.tokenVersion ?? 0,
    mfaOk: user.mfaOk,
  });
  res.json({ ok: true, token });
});

// ─── Verificação em duas etapas (admins) ────────────────────────────────────

/** Gera o QR para o aplicativo autenticador. Só vale depois de confirmado em /auth/mfa/enable. */
router.post("/auth/mfa/setup", async (req, res): Promise<void> => {
  const user = await adminFrom(req, res);
  if (!user) return;
  if (user.mustChangePassword) {
    res.status(403).json({ error: "Troque sua senha primeiro", code: "password_change_required" });
    return;
  }
  // Trocar de aparelho: precisa estar com a sessão completa e confirmar a senha
  if (user.mfaEnabled) {
    if (!user.mfaOk) {
      res.status(403).json({ error: "Confirme o código do aplicativo autenticador", code: "mfa_required" });
      return;
    }
    const a: any = await Admin.findById(user.id).lean();
    if (!rateLimit(`pwd:${user.id}`, 8, 15 * 60_000) || !(await verifyPassword(String(req.body?.password ?? ""), a.passwordHash)).ok) {
      res.status(400).json({ error: "Senha incorreta" });
      return;
    }
  }
  const secret = newTotpSecret();
  await Admin.updateOne({ _id: user.id }, { $set: { mfaPendingSecret: seal(secret) } });
  const url = otpauthUrl(secret, user.username);
  res.json({ secret, qrDataUrl: await QRCode.toDataURL(url, { margin: 2, width: 320 }) });
});

router.post("/auth/mfa/enable", async (req, res): Promise<void> => {
  const user = await adminFrom(req, res);
  if (!user) return;
  if (user.mfaEnabled && !user.mfaOk) {
    res.status(403).json({ error: "Confirme o código do aplicativo autenticador", code: "mfa_required" });
    return;
  }
  if (!rateLimit(`mfa-enable:${user.id}`, 10, 15 * 60_000)) {
    res.status(429).json({ error: "Muitas tentativas. Aguarde 15 minutos." });
    return;
  }
  const admin: any = await Admin.findById(user.id);
  const step = matchTotp(open(admin?.mfaPendingSecret ?? ""), String(req.body?.code ?? "").replace(/\s/g, ""));
  if (!admin || step === null) {
    res.status(400).json({ error: "Código incorreto. Confira se o horário do celular está automático." });
    return;
  }
  const codes = newRecoveryCodes();
  admin.mfaSecret = admin.mfaPendingSecret;
  admin.mfaPendingSecret = null;
  admin.mfaEnabled = true;
  admin.mfaLastStep = step;
  admin.mfaRecovery = codes.map(hashRecoveryCode);
  admin.mfaFailCount = 0;
  admin.mfaLockedUntil = null;
  admin.tokenVersion = (admin.tokenVersion ?? 0) + 1; // derruba sessões abertas antes do MFA
  await admin.save();
  audit(req, "mfa_ativado");
  res.json({ token: await fullToken(user.id), recoveryCodes: codes });
});

router.post("/auth/mfa/verify", async (req, res): Promise<void> => {
  const user = await adminFrom(req, res);
  if (!user) return;
  const r = await checkMfaCode(user.id, req.body?.code);
  if (!r.ok) {
    audit(req, r.locked ? "mfa_bloqueado" : "mfa_falhou");
    res.status(r.locked ? 429 : 400).json({ error: r.error });
    return;
  }
  audit(req, "login", r.recovery ? `Entrou com código de recuperação (restam ${r.left})` : undefined);
  res.json({ token: await fullToken(user.id), recoveryUsed: r.recovery, recoveryLeft: r.left });
});

router.post("/auth/mfa/recovery-codes", async (req, res): Promise<void> => {
  const user = await adminFrom(req, res, { mfa: true });
  if (!user) return;
  const r = await checkMfaCode(user.id, req.body?.code);
  if (!r.ok) {
    res.status(r.locked ? 429 : 400).json({ error: r.error });
    return;
  }
  const codes = newRecoveryCodes();
  await Admin.updateOne({ _id: user.id }, { $set: { mfaRecovery: codes.map(hashRecoveryCode) } });
  audit(req, "codigos_recuperacao_novos");
  res.json({ recoveryCodes: codes });
});

/** Sai de todos os aparelhos, menos deste. */
router.post("/auth/logout-all", async (req, res): Promise<void> => {
  const user = await adminFrom(req, res, { mfa: true });
  if (!user) return;
  await Admin.updateOne({ _id: user.id }, { $inc: { tokenVersion: 1 } });
  audit(req, "saiu_de_todos");
  res.json({ token: await fullToken(user.id) });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.json({ message: "Logout realizado com sucesso" });
});

export default router;
