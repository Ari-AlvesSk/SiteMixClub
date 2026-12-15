import crypto from "node:crypto";

/** Códigos de 6 dígitos do Google Authenticator / Microsoft Authenticator / Authy (RFC 6238). */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SECONDS = 30;

export function newTotpSecret(): string {
  let bits = "";
  for (const b of crypto.randomBytes(20)) bits += b.toString(2).padStart(8, "0");
  return bits.match(/.{5}/g)!.map((c) => ALPHABET[parseInt(c, 2)]).join("");
}

function base32Decode(v: string): Buffer {
  let bits = "";
  for (const ch of v.toUpperCase().replace(/[^A-Z2-7]/g, "")) bits += ALPHABET.indexOf(ch).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function totpAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", base32Decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export function currentStep(now = Date.now()) {
  return Math.floor(now / 1000 / STEP_SECONDS);
}

/** Devolve o “passo” aceito (para impedir reuso do mesmo código) ou null. Tolera 30 s de diferença no relógio. */
export function matchTotp(secret: string, code: string): number | null {
  if (!secret || !/^\d{6}$/.test(code)) return null;
  const now = currentStep();
  let found: number | null = null;
  for (const step of [now, now - 1, now + 1]) {
    if (crypto.timingSafeEqual(Buffer.from(totpAt(secret, step)), Buffer.from(code)) && found === null) found = step;
  }
  return found;
}

export function otpauthUrl(secret: string, username: string) {
  const label = encodeURIComponent(`Mix Club:${username}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("Mix Club")}&digits=6&period=${STEP_SECONDS}`;
}

// ─── Códigos de recuperação (uso único, para quem perder o celular) ─────────
const REC_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newRecoveryCodes(n = 10): string[] {
  return Array.from({ length: n }, () => {
    const pick = () => Array.from({ length: 5 }, () => REC_ALPHABET[crypto.randomInt(REC_ALPHABET.length)]).join("");
    return `${pick()}-${pick()}`;
  });
}

/** Os códigos têm ~49 bits aleatórios; guardamos só o hash. */
export function hashRecoveryCode(code: string) {
  return crypto.createHash("sha256").update(code.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");
}
