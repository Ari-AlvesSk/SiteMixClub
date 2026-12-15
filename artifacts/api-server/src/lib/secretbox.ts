import crypto from "node:crypto";
import { logger } from "./logger";

/**
 * Criptografa segredos antes de gravar no banco (AES-256-GCM).
 * A chave fica só no servidor (variável DATA_KEY ou SESSION_SECRET no Render): quem tiver
 * acesso apenas ao banco não consegue ler o token do Mercado Pago, a chave da Brevo etc.
 */
const PREFIX = "enc:v1:";

function key(): Buffer | null {
  const base = process.env.DATA_KEY || process.env.SESSION_SECRET;
  if (!base || base.length < 16) return null;
  return Buffer.from(crypto.hkdfSync("sha256", base, "mixclub", "segredos-v1", 32));
}

export function encryptionEnabled() {
  return key() !== null;
}

export function isSealed(value: unknown) {
  return typeof value === "string" && value.startsWith(PREFIX);
}

/** Sem chave no servidor não há o que proteger: devolve o texto como está. */
export function seal(plain: string): string {
  const k = key();
  if (!k || !plain || isSealed(plain)) return plain;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
}

/** Valores antigos em texto puro continuam funcionando. */
export function open(stored: string): string {
  if (!isSealed(stored)) return stored;
  const k = key();
  try {
    if (!k) throw new Error("DATA_KEY/SESSION_SECRET ausente");
    const raw = Buffer.from(stored.slice(PREFIX.length), "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch (err: any) {
    logger.error({ err: err?.message }, "Segredo não pôde ser lido: a chave do servidor mudou? Cadastre-o de novo no painel");
    return "";
  }
}
