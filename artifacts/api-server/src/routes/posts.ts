import { Router, type IRouter } from "express";
import { Post, connectMongo } from "../lib/mongo";
import { CreatePostBody, UpdatePostBody, UpdatePostParams, DeletePostParams } from "@workspace/api-zod";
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

function formatPost(p: any) {
  return {
    id: p._id.toString(),
    title: p.title,
    description: p.description,
    imageUrl: p.imageUrl ?? null,
    eventDate: p.eventDate ?? null,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
  };
}

router.get("/posts", async (_req, res): Promise<void> => {
  await connectMongo();
  const posts = await Post.find().sort({ createdAt: -1 });
  res.json(posts.map(formatPost));
});

router.post("/posts", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const post = await Post.create({
    title: parsed.data.title,
    description: parsed.data.description,
    imageUrl: parsed.data.imageUrl ?? null,
    eventDate: parsed.data.eventDate ?? null,
  });

  req.log.info({ postId: post._id }, "Post created");
  res.status(201).json(formatPost(post));
});

router.put("/posts/:id", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const params = UpdatePostParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const post = await Post.findByIdAndUpdate(
    params.data.id,
    {
      ...(parsed.data.title !== undefined && { title: parsed.data.title }),
      ...(parsed.data.description !== undefined && { description: parsed.data.description }),
      ...(parsed.data.imageUrl !== undefined && { imageUrl: parsed.data.imageUrl }),
      ...(parsed.data.eventDate !== undefined && { eventDate: parsed.data.eventDate }),
    },
    { new: true }
  );

  if (!post) {
    res.status(404).json({ error: "Post não encontrado" });
    return;
  }

  req.log.info({ postId: post._id }, "Post updated");
  res.json(formatPost(post));
});

router.delete("/posts/:id", async (req, res): Promise<void> => {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  await connectMongo();

  const params = DeletePostParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const deleted = await Post.findByIdAndDelete(params.data.id);

  if (!deleted) {
    res.status(404).json({ error: "Post não encontrado" });
    return;
  }

  req.log.info({ postId: params.data.id }, "Post deleted");
  res.sendStatus(204);
});

export default router;
