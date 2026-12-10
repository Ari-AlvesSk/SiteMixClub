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

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: SCRYPT_N });
  return `scrypt$${SCRYPT_N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** Aceita o hash novo e, por compatibilidade, senhas antigas salvas em texto puro. */
export function verifyPassword(password: string, stored: string): { ok: boolean; legacy: boolean } {
  if (!stored) return { ok: false, legacy: false };
  if (stored.startsWith("scrypt$")) {
    const [, n, saltB64, hashB64] = stored.split("$");
    const expected = Buffer.from(hashB64, "base64");
    const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, {
      N: Number(n),
    });
    return { ok: crypto.timingSafeEqual(expected, actual), legacy: false };
  }
  const a = Buffer.from(password);
  const b = Buffer.from(stored);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  return { ok, legacy: true };
}

// ─── Tokens assinados (HMAC-SHA256) ─────────────────────────────────────────
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export async function signToken(user: { id: string; username: string; role: Role }): Promise<string> {
  const secret = await getAuthSecret();
  const payload = Buffer.from(
    JSON.stringify({ sub: user.id, u: user.username, r: user.role, exp: Date.now() + TOKEN_TTL_MS })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

async function readToken(token: string): Promise<{ sub: string; r: Role } | null> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const secret = await getAuthSecret();
  const expected = crypto.createHmac("sha256", secret).update(payload).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { sub: String(data.sub), r: data.r };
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
  return {
    id: String(user._id),
    username: user.username,
    role: (user.role as Role) ?? "admin",
    displayName: user.displayName ?? null,
    mustChangePassword: !!user.mustChangePassword,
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

export const requireAdmin = requireRole("admin");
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

export function clientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || "?").replace(/^::ffff:/, "");
}
