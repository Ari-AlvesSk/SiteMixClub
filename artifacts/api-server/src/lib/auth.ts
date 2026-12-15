import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { Admin, connectMongo } from "./mongo";
import { getAuthSecret } from "./settings";

export type Role = "admin" | "portaria";

export interface AuthUser {
  id: string;
  username: string;
  role: Role;
  displayName: string | null;
  mustChangePassword: boolean;
  /** verificação em duas etapas já configurada neste usuário */
  mfaEnabled: boolean;
  /** esta sessão passou pela segunda etapa */
  mfaOk: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// ─── Senhas (scrypt, nativo do Node) ────────────────────────────────────────
const SCRYPT_N = 16384;
/** Senhas gigantes só serviriam para gastar processador do servidor. */
export const MAX_PASSWORD_LENGTH = 128;

function scryptAsync(password: string, salt: Buffer, len: number, N: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, len, { N }, (err, key) => (err ? reject(err) : resolve(key)))
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: SCRYPT_N });
  return `scrypt$${SCRYPT_N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** Aceita o hash novo e, por compatibilidade, senhas antigas salvas em texto puro. */
export async function verifyPassword(password: string, stored: string): Promise<{ ok: boolean; legacy: boolean }> {
  if (password.length > MAX_PASSWORD_LENGTH) return { ok: false, legacy: false };
  if (!stored) return { ok: false, legacy: false };
  if (stored.startsWith("scrypt$")) {
    const [, n, saltB64, hashB64] = stored.split("$");
    const expected = Buffer.from(hashB64, "base64");
    const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length, Number(n));
    return { ok: crypto.timingSafeEqual(expected, actual), legacy: false };
  }
  const a = Buffer.from(password);
  const b = Buffer.from(stored);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  return { ok, legacy: true };
}

/** Gasta o mesmo tempo de uma verificação real (não revela se o usuário existe). */
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString("hex"));
export async function wastePasswordTime(password: string) {
  await verifyPassword(password, DUMMY_HASH);
}

const COMMON = ["mixclub", "mix2024", "mix2025", "mix2026", "senha", "password", "123456", "654321", "qwerty", "abc123", "admin", "goiania", "swing"];

/** Regra de senha dos administradores. Devolve a mensagem do problema ou null se a senha é boa. */
export function adminPasswordProblem(password: string, username = ""): string | null {
  if (password.length < 12) return "A senha de admin precisa ter pelo menos 12 caracteres";
  if (password.length > MAX_PASSWORD_LENGTH) return `A senha pode ter no máximo ${MAX_PASSWORD_LENGTH} caracteres`;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (kinds < 3) return "Misture pelo menos 3 tipos: letras minúsculas, maiúsculas, números e símbolos";
  const low = password.toLowerCase();
  if (username.length >= 3 && low.includes(username.toLowerCase())) return "A senha não pode conter o nome de usuário";
  if (COMMON.some((c) => low.includes(c))) return "Essa senha usa uma palavra fácil de adivinhar. Escolha outra";
  if (/(.)\1{3,}/.test(password)) return "Evite repetir o mesmo caractere várias vezes";
  return null;
}

// ─── Tokens assinados (HMAC-SHA256) ─────────────────────────────────────────
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const ADMIN_TTL_MS = 8 * 60 * 60 * 1000;

/**
 * mfaOk = passou pelas duas etapas. Sem isso o token de um admin só serve para concluir o
 * login e para a portaria; nenhuma rota do painel o aceita.
 */
export async function signToken(user: {
  id: string;
  username: string;
  role: Role;
  tokenVersion?: number;
  mfaOk?: boolean;
}): Promise<string> {
  const secret = await getAuthSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      u: user.username,
      r: user.role,
      exp: Date.now() + (user.mfaOk ? ADMIN_TTL_MS : TOKEN_TTL_MS),
      ...(user.role === "admin" ? { v: user.tokenVersion ?? 0, m: user.mfaOk === true } : {}),
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

async function readToken(token: string): Promise<{ sub: string; r: Role; v: number; m: boolean } | null> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const secret = await getAuthSecret();
  const expected = crypto.createHmac("sha256", secret).update(payload).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { sub: String(data.sub), r: data.r, v: Number(data.v ?? 0), m: data.m === true };
  } catch {
    return null;
  }
}

/** Lê o token, confere no banco se o usuário ainda existe/está ativo e devolve os dados. */
export async function authenticate(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  const data = await readToken(header.slice(7).trim());
  if (!data) return null;
  await connectMongo();
  const user: any = await Admin.findById(data.sub).lean();
  if (!user || user.active === false) return null;
  const role = (user.role as Role) ?? "admin";
  // Trocar a senha ou “sair de todos” derruba as sessões antigas dos admins
  if (role === "admin" && data.v !== (user.tokenVersion ?? 0)) return null;
  return {
    id: String(user._id),
    username: user.username,
    role,
    displayName: user.displayName ?? null,
    mustChangePassword: !!user.mustChangePassword,
    mfaEnabled: !!user.mfaEnabled,
    mfaOk: role === "admin" && !!user.mfaEnabled && data.m,
  };
}

/** Middleware: exige login com um dos papéis indicados. */
export function requireRole(...roles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await authenticate(req);
      if (!user) {
        res.status(401).json({ error: "Não autorizado. Faça login novamente." });
        return;
      }
      if (!roles.includes(user.role)) {
        res.status(403).json({ error: "Seu usuário não tem acesso a esta área." });
        return;
      }
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Painel admin: exige senha em dia + verificação em duas etapas concluída nesta sessão. */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireRole("admin")(req, res, (err?: unknown) => {
    if (err) return next(err);
    const u = req.user!;
    if (u.mustChangePassword) {
      res.status(403).json({ error: "Troque sua senha para continuar", code: "password_change_required" });
      return;
    }
    if (!u.mfaOk) {
      res.status(403).json({
        error: u.mfaEnabled ? "Confirme o código do aplicativo autenticador" : "Ative a verificação em duas etapas para usar o painel",
        code: u.mfaEnabled ? "mfa_required" : "mfa_setup_required",
      });
      return;
    }
    next();
  });
}
export const requireStaff = requireRole("admin", "portaria");

// ─── Limite simples de tentativas (memória) ─────────────────────────────────
const buckets = new Map<string, { count: number; resetAt: number }>();

/** Retorna true se ainda pode tentar. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  return b.count <= max;
}

/**
 * O IP identifica mesmo o visitante? Se o Render deixar de mandar o cabeçalho da Cloudflare, todos
 * pareceriam vir do mesmo IP — nesse caso ninguém pode ser bloqueado por IP.
 */
export function hasReliableIp(req: Request): boolean {
  return !process.env.RENDER || !!req.get("cf-connecting-ip");
}

export function clientIp(req: Request): string {
  // No Render todo acesso passa pela Cloudflare, que sempre sobrescreve este cabeçalho (não dá para forjar).
  // O X-Forwarded-For pode ser forjado por quem faz a requisição.
  const cf = process.env.RENDER ? req.get("cf-connecting-ip") : undefined;
  if (cf && /^[0-9a-f.:]{3,45}$/i.test(cf)) return cf;
  return (req.ip || req.socket.remoteAddress || "?").replace(/^::ffff:/, "");
}
