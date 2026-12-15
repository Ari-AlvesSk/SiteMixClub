import express, { type Request, type Response, type NextFunction } from "express";
import type { CorsOptions } from "cors";
import { clientIp, hasReliableIp, rateLimit } from "./auth";
import { getSettings, isAllowedOrigin } from "./settings";
import { logger } from "./logger";

/**
 * Proteções da API antes de qualquer rota. A portaria (/api/portaria/*) fica fora do
 * firewall e dos limites para nunca travar a fila de entrada.
 */
const isPortaria = (req: Request) => req.path.startsWith("/api/portaria");

// ─── Cabeçalhos ─────────────────────────────────────────────────────────────
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // O Render já redireciona http→https; isto cobre qualquer outro proxy
  // (a checagem de saúde do Render vem de dentro da rede e precisa receber 200, não um redirecionamento)
  if (req.headers["x-forwarded-proto"] === "http" && req.path !== "/api/healthz" && process.env.NODE_ENV === "production") {
    if (req.method === "GET" || req.method === "HEAD") res.redirect(301, `https://${req.get("host")}${req.originalUrl}`);
    else res.status(403).json({ error: "Use HTTPS" });
    return;
  }
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  // As fotos e o QR do e-mail são exibidos em outro domínio (GitHub Pages, Gmail)
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  // Respostas da API podem ter dados pessoais: nada de cache (as imagens definem o próprio)
  res.setHeader("Cache-Control", "no-store");
  next();
}

// ─── CORS: só o nosso site chama a API pelo navegador ───────────────────────
export const corsOptions: CorsOptions = {
  origin(origin, cb) {
    if (!origin) return cb(null, false);
    getSettings()
      .then((s) => cb(null, isAllowedOrigin(origin, s)))
      .catch(() => cb(null, isAllowedOrigin(origin)));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Site-Base"],
  maxAge: 600,
};

// ─── Firewall da aplicação ──────────────────────────────────────────────────
const SCAN_PATTERNS =
  /\.(php\d?|aspx?|jsp|cgi|env|git|svn|sql|bak|ini|htaccess|ds_store)(\/|\?|$)|\/\.(env|git|svn|aws|ssh|vscode)|wp-(admin|login|content|includes|json)|xmlrpc|phpmyadmin|cgi-bin|\/actuator|\/vendor\/|\.\.[/\\]|etc\/passwd|\0|<script|union\s+(all\s+)?select/i;

const STRIKES_TO_BAN = 3;
const STRIKE_WINDOW_MS = 10 * 60_000;
const BAN_MS = 60 * 60_000;
const strikes = new Map<string, { count: number; resetAt: number }>();
const bans = new Map<string, number>();
const stats = { blocked: 0, rateLimited: 0, banned: 0, since: new Date() };

function strike(req: Request, reason: string) {
  stats.blocked++;
  if (!hasReliableIp(req)) return;
  const ip = clientIp(req);
  const now = Date.now();
  const s = strikes.get(ip);
  const count = s && s.resetAt > now ? s.count + 1 : 1;
  strikes.set(ip, { count, resetAt: now + STRIKE_WINDOW_MS });
  if (count >= STRIKES_TO_BAN && !bans.has(ip)) {
    bans.set(ip, now + BAN_MS);
    stats.banned++;
    logger.warn({ ip, reason }, "IP bloqueado por 1 hora");
  }
}

// Limpeza periódica para a memória não crescer durante um ataque
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of strikes) if (v.resetAt < now) strikes.delete(k);
  for (const [k, until] of bans) if (until < now) bans.delete(k);
}, 60_000).unref();

export function firewallStatus() {
  const now = Date.now();
  return { ...stats, activeBans: [...bans.values()].filter((u) => u > now).length };
}

function decoded(url: string) {
  try {
    return `${url} ${decodeURIComponent(url.replace(/\+/g, " "))}`;
  } catch {
    return url;
  }
}

export function firewall(req: Request, res: Response, next: NextFunction) {
  if (isPortaria(req) || req.path === "/api/healthz") return next();
  const ip = clientIp(req);

  const until = bans.get(ip);
  if (until && until > Date.now()) {
    res.status(403).json({ error: "Acesso bloqueado temporariamente" });
    return;
  }
  if (req.originalUrl.length > 2048 || SCAN_PATTERNS.test(decoded(req.originalUrl))) {
    strike(req, req.path.slice(0, 80));
    res.status(404).json({ error: "Não encontrado" });
    return;
  }

  if (!hasReliableIp(req)) return next();
  const webhook = req.path.startsWith("/api/webhooks/");
  const allowed = webhook ? rateLimit(`waf:wh:${ip}`, 120, 60_000) : rateLimit(`waf:${ip}`, 600, 60_000);
  if (!allowed) {
    stats.rateLimited++;
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Muitas requisições. Aguarde um minuto." });
    return;
  }
  next();
}

// ─── Corpo das requisições ──────────────────────────────────────────────────
/** 100 KB bastam para tudo; só o envio de fotos (já autenticado) aceita mais. */
export const smallJson = express.json({ limit: "100kb" });
export const uploadJson = express.json({ limit: "14mb" });

const BAD_KEY = /^\$|^(__proto__|constructor|prototype)$/;

function hasBadKey(v: unknown, depth = 0): boolean {
  if (!v || typeof v !== "object") return false;
  if (depth > 8) return true;
  if (Array.isArray(v)) return v.some((i) => hasBadKey(i, depth + 1));
  return Object.entries(v).some(([k, val]) => BAD_KEY.test(k) || hasBadKey(val, depth + 1));
}

/** Recusa operadores do MongoDB ($gt, $ne…) e chaves que poluem protótipos. */
export function rejectInjection(req: Request, res: Response, next: NextFunction) {
  if (req.body === undefined) req.body = {};
  if (hasBadKey(req.body) || Object.keys(req.query).some((k) => k.includes("$") || k.includes("["))) {
    if (!isPortaria(req)) strike(req, "injecao");
    res.status(400).json({ error: "Dados inválidos" });
    return;
  }
  next();
}
