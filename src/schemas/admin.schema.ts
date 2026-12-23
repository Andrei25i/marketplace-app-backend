import { z } from "zod";
import { admin_action_type, user_role } from "@prisma/client";
import type {
  CreateAdminInput,
  ListUsersQuery,
  SetRoleInput,
  DisableUserInput,
  ListActionsQuery,
} from "../types/admin.type";
import { registerBody } from "./auth.schema";
import {
  limitSchema,
  optionalQuery,
  searchTextSchema,
  uuid,
} from "./common.schema";
import {
  ACCOUNT_DISABLE_NOTE_MAX,
  ACCOUNT_DISABLE_REASON_KEYS,
} from "../config/moderation.config";

const ROLE_ERROR = "Rolul este invalid.";
const PAGE_ERROR = "Parametrul page este invalid.";

const pageSchema = z.coerce
  .number({ error: PAGE_ERROR })
  .int({ error: PAGE_ERROR })
  .min(1, { error: PAGE_ERROR })
  .max(100_000, { error: PAGE_ERROR })
  .default(1);

export const listUsersQuery = z.object({
  search: searchTextSchema("Căutarea"),
  role: optionalQuery(z.enum(user_role, { error: ROLE_ERROR })),
  status: z
    .enum(["active", "disabled"], { error: "Starea contului este invalidă." })
    .default("active"),
  page: pageSchema,
  limit: limitSchema(20, 50),
}) satisfies z.ZodType<ListUsersQuery>;

export const listActionsQuery = z.object({
  search: searchTextSchema("Căutarea"),
  action: optionalQuery(
    z.enum(admin_action_type, { error: "Tipul acțiunii este invalid." }),
  ),
  targetUserId: optionalQuery(uuid("Utilizatorul este invalid.")),
  page: pageSchema,
  limit: limitSchema(20, 50),
}) satisfies z.ZodType<ListActionsQuery>;

export const createAdminBody = registerBody.omit({
  password: true,
}) satisfies z.ZodType<CreateAdminInput>;

export const setRoleBody = z.object({
  role: z.enum(user_role, { error: ROLE_ERROR }),
}) satisfies z.ZodType<SetRoleInput>;

export const disableUserBody = z
  .object({
    reason: z.enum(ACCOUNT_DISABLE_REASON_KEYS, {
      error: "Motivul ales este invalid.",
    }),
    note: z
      .string({ error: "Comentariul este invalid." })
      .trim()
      .max(ACCOUNT_DISABLE_NOTE_MAX, {
        error: `Comentariul poate avea maxim ${ACCOUNT_DISABLE_NOTE_MAX} de caractere.`,
      })
      .optional(),
  })
  .refine((body) => body.reason !== "other" || !!body.note, {
    path: ["note"],
    error: "Descrie motivul dezactivării.",
  }) satisfies z.ZodType<DisableUserInput>;
