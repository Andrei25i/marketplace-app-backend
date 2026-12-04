import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { requireAdmin } from "../middlewares/authorize.middleware";

const router = Router();

router.use(authMiddleware, requireAdmin);

router.get("/ping", (_req, res) => {
  res.sendStatus(204);
});

export default router;
