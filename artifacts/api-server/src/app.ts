import express, { type Express } from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { requireAdmin } from "./lib/auth";
import { corsOptions, firewall, rejectInjection, securityHeaders, smallJson, uploadJson } from "./lib/security";

const app: Express = express();

// Render/KingHost ficam atrás de proxy: necessário para IP e https corretos
app.set("trust proxy", 1);
app.disable("x-powered-by");

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(firewall);
// Fotos: confere o login ANTES de ler o arquivo, para ninguém de fora enviar dados grandes
app.use("/api/upload", requireAdmin, uploadJson);
app.use(smallJson);
app.use(rejectInjection);

app.use("/api/uploads", express.static(UPLOADS_DIR));

app.use("/api", router);

app.use((_req, res) => {
  res.status(404).json({ error: "Não encontrado" });
});

// Erros inesperados: resposta genérica, detalhes só no log
app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = Number(err?.status ?? err?.statusCode);
  const clientError = status >= 400 && status < 500;
  if (clientError) req.log?.info({ err: err?.message }, "Requisição recusada");
  else req.log?.error({ err: err?.message, stack: err?.stack }, "Erro não tratado");
  if (res.headersSent) return;
  if (clientError) {
    res.status(status).json({ error: status === 413 ? "Arquivo muito grande" : "Requisição inválida" });
    return;
  }
  res.status(500).json({ error: "Erro interno. Tente novamente." });
});

export default app;
