import { Router, type IRouter } from "express";
import { GalleryImage, connectMongo } from "../lib/mongo";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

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

router.post("/gallery", requireAdmin, async (req, res): Promise<void> => {
  await connectMongo();

  const { imageUrl, order } = req.body;
  if (typeof imageUrl !== "string" || !/^https?:\/\/[^\s"'<>]{4,1000}$/.test(imageUrl)) {
    res.status(400).json({ error: "Endereço da imagem inválido" });
    return;
  }

  const image = await GalleryImage.create({
    imageUrl,
    order: Number(order) || 0,
  });

  res.status(201).json(formatImage(image));
});

router.delete("/gallery/:id", requireAdmin, async (req, res): Promise<void> => {
  await connectMongo();

  const deleted = await GalleryImage.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Imagem não encontrada" });
    return;
  }

  res.sendStatus(204);
});

export default router;
