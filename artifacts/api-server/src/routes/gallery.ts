import { Router, type IRouter } from "express";
import { GalleryImage, connectMongo } from "../lib/mongo";
import { verifyToken } from "./auth";

const router: IRouter = Router();

function requireAdmin(req: any, res: any): { id: string; username: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Não autorizado" });
    return null;
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Token inválido ou expirado" });
    return null;
  }
  return payload;
}

function formatImage(img: any) {
  return {
    id: img._id.toString(),
    imageUrl: img.imageUrl,
    order: img.order ?? 0,
    createdAt: img.createdAt instanceof Date ? img.createdAt.toISOString() : img.createdAt,
  };
}

router.get("/gallery", async (_req, res): Promise<void> => {
  await connectMongo();
  const images = await GalleryImage.find().sort({ order: 1, createdAt: -1 });
  res.json(images.map(formatImage));
});

router.post("/gallery", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const { imageUrl, order } = req.body;
  if (!imageUrl) {
    res.status(400).json({ error: "imageUrl é obrigatório" });
    return;
  }

  const image = await GalleryImage.create({
    imageUrl,
    order: order ?? 0,
  });

  res.status(201).json(formatImage(image));
});

router.delete("/gallery/:id", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const deleted = await GalleryImage.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Imagem não encontrada" });
    return;
  }

  res.sendStatus(204);
});

export default router;
