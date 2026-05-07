import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreatePostBody, DeletePostParams } from "@workspace/api-zod";
import { verifyToken } from "./auth";

const router: IRouter = Router();

function requireAdmin(req: any, res: any): { id: number; username: string } | null {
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

router.get("/posts", async (_req, res): Promise<void> => {
  const posts = await db
    .select()
    .from(postsTable)
    .orderBy(desc(postsTable.createdAt));

  const mapped = posts.map((p) => ({
    ...p,
    imageUrl: p.imageUrl ?? null,
    eventDate: p.eventDate ?? null,
    createdAt: p.createdAt.toISOString(),
  }));

  res.json(mapped);
});

router.post("/posts", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [post] = await db
    .insert(postsTable)
    .values({
      title: parsed.data.title,
      description: parsed.data.description,
      imageUrl: parsed.data.imageUrl ?? null,
      eventDate: parsed.data.eventDate ?? null,
    })
    .returning();

  req.log.info({ postId: post.id }, "Post created");
  res.status(201).json({
    ...post,
    imageUrl: post.imageUrl ?? null,
    eventDate: post.eventDate ?? null,
    createdAt: post.createdAt.toISOString(),
  });
});

router.delete("/posts/:id", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const params = DeletePostParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(postsTable)
    .where(eq(postsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Post não encontrado" });
    return;
  }

  req.log.info({ postId: params.data.id }, "Post deleted");
  res.sendStatus(204);
});

export default router;
