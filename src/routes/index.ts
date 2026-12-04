import { Router } from "express";
import healthRouter from "./health.routes";
import categoriesRouter from "./categories.routes";
import authRouter from "./auth.routes";
import adsRouter from "./ads.routes";
import favoritesRouter from "./favorites.routes";
import userRouter from "./user.routes";
import conversationsRouter from "./conversations.routes";
import reviewsRouter from "./reviews.routes";
import adminRouter from "./admin.routes";

const router = Router();

router.use("/health", healthRouter);

router.use("/listings", adsRouter);
router.use("/user", userRouter);
router.use("/categories", categoriesRouter);
router.use("/auth", authRouter);
router.use("/favorites", favoritesRouter);
router.use("/conversations", conversationsRouter);
router.use("/reviews", reviewsRouter);
router.use("/admin", adminRouter);

export default router;
