import { Admin, Setting, connectMongo } from "./mongo";
import { open } from "./secretbox";
import { hashRecoveryCode, matchTotp } from "./totp";
import { logger } from "./logger";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export type MfaResult = { ok: true; recovery: boolean; left: number } | { ok: false; error: string; locked: boolean };

/**
 * Confere o código do aplicativo (6 dígitos) ou um código de recuperação.
 * Cada código vale uma vez só e 5 erros seguidos bloqueiam a etapa por 15 minutos.
 */
export async function checkMfaCode(userId: string, raw: unknown): Promise<MfaResult> {
  await connectMongo();
  const user: any = await Admin.findById(userId).lean();
  if (!user?.mfaEnabled) return { ok: false, error: "Verificação em duas etapas não configurada", locked: false };
  if (user.mfaLockedUntil && new Date(user.mfaLockedUntil).getTime() > Date.now()) {
    return { ok: false, error: "Muitos códigos errados. Aguarde 15 minutos e tente de novo.", locked: true };
  }

  const code = String(raw ?? "").trim();
  const digits = code.replace(/\s/g, "");
  const reset = { mfaFailCount: 0, mfaLockedUntil: null };

  if (/^\d{6}$/.test(digits)) {
    const step = matchTotp(open(user.mfaSecret ?? ""), digits);
    if (step !== null) {
      // Atômico: duas requisições com o mesmo código, só uma passa
      const won = await Admin.findOneAndUpdate(
        { _id: userId, mfaLastStep: { $lt: step } },
        { $set: { ...reset, mfaLastStep: step } }
      );
      if (won) return { ok: true, recovery: false, left: user.mfaRecovery?.length ?? 0 };
      return { ok: false, error: "Esse código já foi usado. Espere o próximo aparecer no aplicativo.", locked: false };
    }
  } else if (code.replace(/[^A-Za-z0-9]/g, "").length === 10) {
    const hash = hashRecoveryCode(code);
    const won: any = await Admin.findOneAndUpdate(
      { _id: userId, mfaRecovery: hash },
      { $pull: { mfaRecovery: hash }, $set: reset },
      { returnDocument: "after" }
    );
    if (won) return { ok: true, recovery: true, left: won.mfaRecovery.length };
  }

  const after: any = await Admin.findByIdAndUpdate(userId, { $inc: { mfaFailCount: 1 } }, { returnDocument: "after" });
  if ((after?.mfaFailCount ?? 0) >= MAX_FAILS) {
    await Admin.updateOne({ _id: userId }, { $set: { mfaFailCount: 0, mfaLockedUntil: new Date(Date.now() + LOCK_MS) } });
    return { ok: false, error: "Muitos códigos errados. Aguarde 15 minutos e tente de novo.", locked: true };
  }
  return { ok: false, error: "Código incorreto. Confira se o horário do celular está automático.", locked: false };
}

export const MFA_CLEARED = {
  mfaEnabled: false,
  mfaSecret: null,
  mfaPendingSecret: null,
  mfaRecovery: [],
  mfaLastStep: 0,
  mfaFailCount: 0,
  mfaLockedUntil: null,
};

/**
 * Saída de emergência para quem perder o celular E os códigos de recuperação: criar no Render a
 * variável MFA_RESET=usuario:qualquer-coisa. Cada valor funciona uma única vez.
 */
export async function applyMfaReset() {
  const value = process.env.MFA_RESET?.trim();
  if (!value) return;
  await connectMongo();
  const done: any = await Setting.findOne({ key: "mfaResetDone" }).lean();
  if (done?.value === value) return;
  const username = value.split(":")[0].toLowerCase();
  const r = await Admin.updateOne({ username, role: { $ne: "portaria" } }, { $set: MFA_CLEARED, $inc: { tokenVersion: 1 } });
  await Setting.updateOne({ key: "mfaResetDone" }, { $set: { value } }, { upsert: true });
  logger.warn({ username, found: r.matchedCount > 0 }, "Verificação em duas etapas zerada por MFA_RESET");
}
