import app from "./app";
import { logger } from "./lib/logger";
import { encryptStoredSecrets } from "./lib/settings";
import { applyMfaReset } from "./lib/mfa";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  if (process.env.NODE_ENV === "production" && !process.env.DATA_KEY && !process.env.SESSION_SECRET) {
    logger.warn("Defina SESSION_SECRET no servidor para criptografar os segredos guardados no banco");
  }
  encryptStoredSecrets().catch((e) => logger.error({ err: e?.message }, "Falha ao criptografar segredos"));
  applyMfaReset().catch((e) => logger.error({ err: e?.message }, "Falha ao processar MFA_RESET"));
});

// Conexões lentas de propósito (slowloris) são encerradas. O keep-alive precisa ser maior
// que o do balanceador do Render para não gerar erros 502.
server.requestTimeout = 60_000;
server.headersTimeout = 20_000;
server.keepAliveTimeout = 120_000;
