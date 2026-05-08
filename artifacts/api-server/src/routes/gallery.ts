import { Router, type IRouter } from "express";
import { db, galleryImagesTable } from "@workspace/db";
import { eq, asc, desc } from "drizzle-orm";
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
    id: String(img.id),
    imageUrl: img.imageUrl,
    order: img.order ?? 0,
    createdAt: img.createdAt instanceof Date ? img.createdAt.toISOString() : img.createdAt,
  };
}

router.get("/gallery", async (_req, res): Promise<void> => {
  const images = await db.select().from(galleryImagesTable)
    .orderBy(asc(galleryImagesTable.order), desc(galleryImagesTable.createdAt));
  res.json(images.map(formatImage));
});

router.post("/gallery", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const { imageUrl, order } = req.body;
  if (!imageUrl) {
    res.status(400).json({ error: "imageUrl é obrigatório" });
    return;
  }

  const [image] = await db.insert(galleryImagesTable).values({
    imageUrl,
    order: order ?? 0,
  }).returning();

  res.status(201).json(formatImage(image));
});

router.delete("/gallery/:id", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const [deleted] = await db.delete(galleryImagesTable)
    .where(eq(galleryImagesTable.id, Number(req.params.id)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Imagem não encontrada" });
    return;
  }

  res.sendStatus(204);
});

export default router;
