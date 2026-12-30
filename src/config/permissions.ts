import type { user_role } from "@prisma/client";
import type { AuthUser } from "../types/express";

export const PERMISSIONS = [
  "admins:manage",
  "admin_actions:read",
  "ads:delete_any",
  "stats:read",
  "users:disable",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<user_role, readonly Permission[]> = {
  user: [],
  admin: PERMISSIONS,
};

export const can = (
  user: Pick<AuthUser, "role"> | undefined,
  permission: Permission,
): boolean => !!user && ROLE_PERMISSIONS[user.role].includes(permission);
