import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { user_role } from "@prisma/client";
import { can, type Permission } from "../config/permissions";

const unauthenticated = (res: Response) =>
  res.status(401).json({ error: "Neautorizat.", code: "UNAUTHENTICATED" });

const forbidden = (res: Response) =>
  res.status(403).json({ error: "Acțiune interzisă.", code: "FORBIDDEN" });

export const requirePermission =
  (...permissions: Permission[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return unauthenticated(res);
    if (!permissions.every((p) => can(req.user, p))) return forbidden(res);
    next();
  };

export const requireRole =
  (...roles: user_role[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return unauthenticated(res);
    if (!roles.includes(req.user.role)) return forbidden(res);
    next();
  };

export const requireAdmin = requireRole("admin");
