import { Router, type IRouter } from "express";
import path from "path";
import fs from "fs";
import { UploadImageBody } from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";
import { getSettings, resolveApiUrl } from "../lib/settings";

const router: IRouter = Router();

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

router.post("/upload", requireAdmin, async (req, res): Promise<void> => {
  const parsed = UploadImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dados de imagem inválidos" });
    return;
  }

  const { data, mimeType } = parsed.data;

  const allowedTypes: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
  };

  const ext = allowedTypes[mimeType];
  if (!ext) {
    res.status(400).json({ error: "Tipo de imagem não suportado" });
    return;
  }

  const base64Data = data.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(base64Data, "base64");
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const filepath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filepath, buffer);

  const settings = await getSettings();
  const imageUrl = `${resolveApiUrl(settings, req)}/api/uploads/${filename}`;
  res.json({ imageUrl });
});

export default router;
