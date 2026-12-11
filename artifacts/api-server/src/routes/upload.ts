import { Router, type IRouter } from "express";
import { UploadImageBody } from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";
import { getSettings, resolveApiUrl } from "../lib/settings";
import { Upload, connectMongo } from "../lib/mongo";

const router: IRouter = Router();

const ALLOWED = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024; // documento do Mongo aceita até 16 MB

/**
 * Imagens enviadas pelo painel ficam no banco de dados (e não no disco),
 * porque o disco do Render é apagado a cada novo deploy ou reinício.
 */
router.post("/upload", requireAdmin, async (req, res): Promise<void> => {
  const parsed = UploadImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dados de imagem inválidos" });
    return;
  }

  const { data, mimeType } = parsed.data;
  if (!ALLOWED.has(mimeType)) {
    res.status(400).json({ error: "Tipo de imagem não suportado" });
    return;
  }

  const buffer = Buffer.from(data.replace(/^data:image\/[\w+.-]+;base64,/, ""), "base64");
  if (!buffer.length) {
    res.status(400).json({ error: "Imagem vazia" });
    return;
  }
  if (buffer.length > MAX_BYTES) {
    res.status(413).json({ error: "Imagem muito grande (máximo 10 MB)" });
    return;
  }

  await connectMongo();
  const saved: any = await Upload.create({ data: buffer, mimeType, size: buffer.length });
  const settings = await getSettings();
  const imageUrl = `${resolveApiUrl(settings, req)}/api/uploads/db/${saved._id}`;
  res.json({ imageUrl });
});

router.get("/uploads/db/:id", async (req, res): Promise<void> => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    res.sendStatus(404);
    return;
  }
  await connectMongo();
  const file: any = await Upload.findById(req.params.id).lean();
  if (!file) {
    res.sendStatus(404);
    return;
  }
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("Content-Length", String(file.size));
  res.send(Buffer.from(file.data.buffer ?? file.data));
});

export default router;
