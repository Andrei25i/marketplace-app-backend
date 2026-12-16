import { Prisma } from "@prisma/client";

export const activeOwnerWhere = {
  users: { disabled_at: null },
} satisfies Prisma.adsWhereInput;

export const publicAdWhere = {
  ...activeOwnerWhere,
  deactivated_at: null,
} satisfies Prisma.adsWhereInput;
