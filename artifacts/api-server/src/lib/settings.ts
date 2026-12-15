import crypto from "node:crypto";
import type { Request } from "express";
import { Setting, connectMongo } from "./mongo";
import { encryptionEnabled, isSealed, open, seal } from "./secretbox";
import { logger } from "./logger";

/**
 * Configurações guardadas no banco (editáveis no painel admin → Financeiro/Configurações).
 * Cada uma também pode vir de variável de ambiente (útil no Render).
 */
export interface AppSettings {
  mpAccessToken: string;
  mpPublicKey: string;
  mpWebhookSecret: string;
  salesEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  mailFromName: string;
  mailFromEmail: string;
  /** "brevo" = API HTTPS da Brevo (funciona no Render grátis) | "smtp" = servidor SMTP */
  mailProvider: string;
  brevoApiKey: string;
  siteUrl: string;
  apiUrl: string;
}

/** Campos que nunca voltam para o navegador (só “configurado” ou não). */
export const SECRET_KEYS = ["mpAccessToken", "mpWebhookSecret", "smtpPass", "brevoApiKey"] as const;
const isSecret = (key: string) => (SECRET_KEYS as readonly string[]).includes(key);

const ENV_MAP: Record<keyof AppSettings, string> = {
  mpAccessToken: "MP_ACCESS_TOKEN",
  mpPublicKey: "MP_PUBLIC_KEY",
  mpWebhookSecret: "MP_WEBHOOK_SECRET",
  salesEnabled: "SALES_ENABLED",
  smtpHost: "SMTP_HOST",
  smtpPort: "SMTP_PORT",
  smtpSecure: "SMTP_SECURE",
  smtpUser: "SMTP_USER",
  smtpPass: "SMTP_PASS",
  mailFromName: "MAIL_FROM_NAME",
  mailFromEmail: "MAIL_FROM_EMAIL",
  mailProvider: "MAIL_PROVIDER",
  brevoApiKey: "BREVO_API_KEY",
  siteUrl: "SITE_URL",
  apiUrl: "PUBLIC_API_URL",
};

const DEFAULTS: AppSettings = {
  mpAccessToken: "",
  mpPublicKey: "",
  mpWebhookSecret: "",
  salesEnabled: true,
  smtpHost: "",
  smtpPort: 465,
  smtpSecure: true,
  smtpUser: "",
  smtpPass: "",
  mailFromName: "Mix Club",
  mailFromEmail: "",
  mailProvider: "",
  brevoApiKey: "",
  siteUrl: "",
  apiUrl: "",
};

let cache: { at: number; value: AppSettings } | null = null;
const CACHE_MS = 15_000;

function coerce<K extends keyof AppSettings>(key: K, raw: unknown): AppSettings[K] {
  const def = DEFAULTS[key];
  if (typeof def === "boolean") {
    if (typeof raw === "boolean") return raw as AppSettings[K];
    return (String(raw).toLowerCase() === "true" || raw === "1") as AppSettings[K];
  }
  if (typeof def === "number") {
    const n = Number(raw);
    return (Number.isFinite(n) ? n : def) as AppSettings[K];
  }
  return String(raw ?? "").trim() as AppSettings[K];
}

export async function getSettings(force = false): Promise<AppSettings> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  await connectMongo();
  const docs = await Setting.find({ key: { $in: Object.keys(DEFAULTS) } }).lean();
  const stored = new Map<string, unknown>(docs.map((d: any) => [d.key, d.value]));
  const out = { ...DEFAULTS } as AppSettings;
  for (const key of Object.keys(DEFAULTS) as (keyof AppSettings)[]) {
    const fromDb = stored.get(key);
    const fromEnv = process.env[ENV_MAP[key]];
    if (fromDb !== undefined && fromDb !== null && fromDb !== "") {
      (out as any)[key] = coerce(key, isSecret(key) ? open(String(fromDb)) : fromDb);
    } else if (fromEnv !== undefined && fromEnv !== "") {
      (out as any)[key] = coerce(key, fromEnv);
    }
  }
  cache = { at: Date.now(), value: out };
  return out;
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  await connectMongo();
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in DEFAULTS) || value === undefined) continue;
    const clean = coerce(key as keyof AppSettings, value);
    await Setting.findOneAndUpdate(
      { key },
      { key, value: isSecret(key) ? seal(String(clean)) : clean },
      { upsert: true }
    );
  }
  cache = null;
  return getSettings(true);
}

/** Criptografa os segredos que foram gravados em texto puro por versões antigas. */
export async function encryptStoredSecrets() {
  if (!encryptionEnabled()) return;
  await connectMongo();
  const docs: any[] = await Setting.find({ key: { $in: [...SECRET_KEYS] } }).lean();
  for (const d of docs) {
    if (typeof d.value !== "string" || !d.value || isSealed(d.value)) continue;
    // só troca se ninguém alterou o valor nesse meio-tempo
    await Setting.updateOne({ _id: d._id, value: d.value }, { $set: { value: seal(d.value) } });
    logger.info({ key: d.key }, "Segredo criptografado no banco");
  }
  cache = null;
}

/** Versão segura para o painel: segredos viram apenas "configurado" + final. */
export function publicSettings(s: AppSettings) {
  const mask = (v: string) => (v ? `••••${v.slice(-4)}` : "");
  return {
    mpAccessTokenSet: !!s.mpAccessToken,
    mpAccessTokenHint: mask(s.mpAccessToken),
    mpMode: !s.mpAccessToken ? "none" : s.mpAccessToken.startsWith("TEST-") ? "teste" : "producao",
    mpPublicKey: s.mpPublicKey,
    mpWebhookSecretSet: !!s.mpWebhookSecret,
    salesEnabled: s.salesEnabled,
    smtpHost: s.smtpHost,
    smtpPort: s.smtpPort,
    smtpSecure: s.smtpSecure,
    smtpUser: s.smtpUser,
    smtpPassSet: !!s.smtpPass,
    mailFromName: s.mailFromName,
    mailFromEmail: s.mailFromEmail,
    mailProvider: s.mailProvider || (s.brevoApiKey ? "brevo" : "smtp"),
    brevoApiKeySet: !!s.brevoApiKey,
    brevoApiKeyHint: mask(s.brevoApiKey),
    siteUrl: s.siteUrl,
    apiUrl: s.apiUrl,
  };
}

/** Sem regex: um endereço com milhares de barras deixaria a expressão lenta de propósito. */
function stripSlash(u: string) {
  let end = u.length;
  while (end > 0 && u[end - 1] === "/") end--;
  return u.slice(0, end);
}

function originOf(url: string | undefined) {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

/**
 * Sites autorizados a chamar a API pelo navegador: o endereço do painel (URL do site), SITE_URL,
 * o GitHub Pages e os de ALLOWED_ORIGINS (separados por vírgula).
 */
export function isAllowedOrigin(origin: string, s?: AppSettings): boolean {
  if (process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  const allowed = [
    "https://ari-alvessk.github.io",
    originOf(s?.siteUrl),
    originOf(process.env.SITE_URL),
    ...(process.env.ALLOWED_ORIGINS ?? "").split(",").map((o) => originOf(o.trim())),
  ];
  return allowed.includes(origin);
}

/** URL pública desta API (usada no webhook do Mercado Pago). */
export function resolveApiUrl(s: AppSettings, req?: Request): string {
  if (s.apiUrl) return stripSlash(s.apiUrl);
  if (process.env.RENDER_EXTERNAL_URL) return stripSlash(process.env.RENDER_EXTERNAL_URL);
  if (req) return `${req.protocol}://${req.get("host")}`;
  return "";
}

/**
 * URL pública do site (usada no QR code e nos links de retorno).
 * Ordem: configuração do painel / SITE_URL → endereço enviado pelo próprio site (X-Site-Base,
 * aceito só se for do mesmo domínio do cabeçalho Origin) → Origin → URL da API.
 * Origens não autorizadas são ignoradas, para ninguém gerar ingresso com link de outro site.
 */
export function resolveSiteUrl(s: AppSettings, req?: Request): string {
  if (s.siteUrl) return stripSlash(s.siteUrl);
  const header = req?.get("origin");
  const origin = header && isAllowedOrigin(header, s) ? header : undefined;
  const base = req?.get("x-site-base");
  if (origin && base && /^https?:\/\/[^\s]+$/.test(base) && (base === origin || base.startsWith(`${origin}/`))) {
    return stripSlash(base);
  }
  if (origin && /^https?:\/\//.test(origin)) return stripSlash(origin);
  return resolveApiUrl(s, req);
}

// ─── Segredo para assinar os logins (gerado uma vez e guardado no banco) ────
let authSecret: string | null = null;

export async function getAuthSecret(): Promise<string> {
  if (authSecret) return authSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    authSecret = process.env.SESSION_SECRET;
    return authSecret;
  }
  await connectMongo();
  const existing: any = await Setting.findOne({ key: "authSecret" }).lean();
  if (existing?.value) {
    authSecret = String(existing.value);
    return authSecret;
  }
  const generated = crypto.randomBytes(48).toString("base64url");
  // upsert com $setOnInsert evita duas instâncias gerarem segredos diferentes
  await Setting.updateOne(
    { key: "authSecret" },
    { $setOnInsert: { key: "authSecret", value: generated } },
    { upsert: true }
  );
  const saved: any = await Setting.findOne({ key: "authSecret" }).lean();
  authSecret = String(saved.value);
  return authSecret;
}
