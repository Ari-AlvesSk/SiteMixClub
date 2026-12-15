import type { Request } from "express";
import { AuditLog, connectMongo } from "./mongo";
import { clientIp } from "./auth";
import { logger } from "./logger";

/** Registra quem fez o quê no painel. Nunca grava senhas, códigos ou chaves. */
export function audit(req: Request, action: string, detail?: string, username?: string) {
  const entry = {
    action,
    detail: detail?.slice(0, 300) ?? null,
    user: username ?? req.user?.username ?? null,
    ip: clientIp(req),
    userAgent: String(req.get("user-agent") ?? "").slice(0, 160),
  };
  connectMongo()
    .then(() => AuditLog.create(entry))
    .catch((err: any) => logger.error({ err: err?.message, action }, "Falha ao gravar registro de segurança"));
}
