import { admin_action_type, user_role } from "@prisma/client";
import { RegisterUserInput } from "./auth.type";
import { AccountDisableReason } from "../config/moderation.config";

export type AccountStatus = "active" | "disabled";

export interface ListUsersQuery {
  search?: string | undefined;
  role?: user_role | undefined;
  status: AccountStatus;
  page: number;
  limit: number;
}

export type CreateAdminInput = Omit<RegisterUserInput, "password">;

export interface SetRoleInput {
  role: user_role;
}

export interface DisableUserInput {
  reason: AccountDisableReason;
  note?: string | undefined;
}

export interface ListActionsQuery {
  search?: string | undefined;
  action?: admin_action_type | undefined;
  targetUserId?: string | undefined;
  page: number;
  limit: number;
}
