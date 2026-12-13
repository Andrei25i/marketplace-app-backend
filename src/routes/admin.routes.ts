import { Router } from "express";
import { AdminController } from "../controllers/admin.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import {
  requireAdmin,
  requirePermission,
} from "../middlewares/authorize.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createAdminBody,
  listUsersQuery,
  setRoleBody,
} from "../schemas/admin.schema";
import { userIdParams } from "../schemas/user.schema";

const router = Router();
const adminController = new AdminController();

router.use(authMiddleware, requireAdmin);

router.get(
  "/users",
  validate({ query: listUsersQuery }),
  adminController.listUsers,
);

router.post(
  "/users",
  requirePermission("admins:manage"),
  validate({ body: createAdminBody }),
  adminController.createAdmin,
);

router.patch(
  "/users/:id/role",
  requirePermission("admins:manage"),
  validate({ params: userIdParams, body: setRoleBody }),
  adminController.setRole,
);

export default router;
