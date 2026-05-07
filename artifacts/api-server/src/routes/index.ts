import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import postsRouter from "./posts";
import uploadRouter from "./upload";
import ticketsRouter from "./tickets";
import eventsRouter from "./events";
import galleryRouter from "./gallery";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(postsRouter);
router.use(uploadRouter);
router.use(ticketsRouter);
router.use(eventsRouter);
router.use(galleryRouter);

export default router;
