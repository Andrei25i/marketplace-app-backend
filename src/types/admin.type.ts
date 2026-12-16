import { user_role } from "@prisma/client";
import { RegisterUserInput } from "./auth.type";
import { AccountDisableReason } from "../config/moderation.config";

export interface ListUsersQuery {
  search?: string | undefined;
  role?: user_role | undefined;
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
