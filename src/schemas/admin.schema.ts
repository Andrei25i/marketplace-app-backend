import { z } from "zod";
import { user_role } from "@prisma/client";
import type {
  CreateAdminInput,
  ListUsersQuery,
  SetRoleInput,
} from "../types/admin.type";
import { registerBody } from "./auth.schema";
import { limitSchema, optionalQuery, searchTextSchema } from "./common.schema";

const ROLE_ERROR = "Rolul este invalid.";
const PAGE_ERROR = "Parametrul page este invalid.";

export const listUsersQuery = z.object({
  search: searchTextSchema("Căutarea"),
  role: optionalQuery(z.enum(user_role, { error: ROLE_ERROR })),
  page: z.coerce
    .number({ error: PAGE_ERROR })
    .int({ error: PAGE_ERROR })
    .min(1, { error: PAGE_ERROR })
    .max(100_000, { error: PAGE_ERROR })
    .default(1),
  limit: limitSchema(20, 50),
}) satisfies z.ZodType<ListUsersQuery>;

export const createAdminBody = registerBody.omit({
  password: true,
}) satisfies z.ZodType<CreateAdminInput>;

export const setRoleBody = z.object({
  role: z.enum(user_role, { error: ROLE_ERROR }),
}) satisfies z.ZodType<SetRoleInput>;
