import { Prisma, user_role } from "@prisma/client";
import { EmailService } from "./email.service";
import {
  CreateAdminInput,
  DisableUserInput,
  ListUsersQuery,
} from "../types/admin.type";
import prisma from "../prisma";
import { hashPassword, signPasswordToken } from "./auth.service";
import crypto from "node:crypto";
import { capitalizeName } from "../utils/capitalizeName";
import { authConfig } from "../config/auth.config";
import { isUniqueViolation } from "../utils/prismaErrors";
import { ACCOUNT_DISABLE_REASONS } from "../config/moderation.config";
import { sessionService } from "./session.service";
import { disconnectUser } from "../realtime/disconnect";
import { logAdminAction } from "./adminActions.service";

const adminUserSelect = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
  role: true,
  disabled_at: true,
  disabled_reason: true,
  created_at: true,
} satisfies Prisma.usersSelect;

const formatDisabledReason = (label: string, note?: string) =>
  note ? `${label}: ${note}` : label;

const searchWhere = (search: string): Prisma.usersWhereInput => ({
  AND: search.split(/\s+/).map((word) => {
    const match = { contains: word, mode: "insensitive" as const };
    return {
      OR: [{ first_name: match }, { last_name: match }, { email: match }],
    };
  }),
});

export class AdminService {
  private emailService = new EmailService();

  async listUsers({ search, role, status, page, limit }: ListUsersQuery) {
    const isDisabledList = status === "disabled";

    const where: Prisma.usersWhereInput = {
      ...(search ? searchWhere(search) : {}),
      ...(role ? { role } : {}),
      disabled_at: isDisabledList ? { not: null } : null,
    };

    const total = await prisma.users.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);

    const items = await prisma.users.findMany({
      where,
      orderBy: isDisabledList
        ? [{ disabled_at: "desc" }, { id: "desc" }]
        : [{ created_at: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * limit,
      take: limit,
      select: adminUserSelect,
    });

    return { items, total, page: currentPage, totalPages };
  }

  async createAdmin(actorId: string, input: CreateAdminInput) {
    const passwordHash = await hashPassword(
      crypto.randomBytes(32).toString("hex"),
    );

    try {
      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.users.create({
          data: {
            first_name: capitalizeName(input.first_name),
            last_name: capitalizeName(input.last_name),
            email: input.email,
            phone_number: input.phone_number,
            city: input.city,
            password_hash: passwordHash,
            role: "admin",
          },
          select: adminUserSelect,
        });

        await logAdminAction(tx, {
          action: "admin_create",
          actorId,
          targetUserId: created.id,
        });

        return created;
      });

      void this.emailService.sendAdminInviteEmail(
        user,
        signPasswordToken(user.id, authConfig.adminInviteTtlMs),
      );

      return user;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new Error("EMAIL_EXISTS", { cause: error });
      }
      throw error;
    }
  }

  async setRole(actorId: string, targetId: string, role: user_role) {
    if (actorId === targetId) throw new Error("SELF_ROLE");

    return prisma.$transaction(async (tx) => {
      const admins = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE
      `;

      if (!admins.some((admin) => admin.id === actorId)) {
        throw new Error("FORBIDDEN");
      }

      const target = await tx.users.findUnique({
        where: { id: targetId },
        select: adminUserSelect,
      });

      if (!target) throw new Error("NOT_FOUND");
      if (target.role === role) return target;

      const promoting = role === "admin";
      if (promoting && target.disabled_at) throw new Error("USER_DISABLED");

      const { count } = await tx.users.updateMany({
        where: { id: targetId, ...(promoting ? { disabled_at: null } : {}) },
        data: { role },
      });
      if (count === 0) throw new Error("USER_DISABLED");

      await logAdminAction(tx, {
        action: promoting ? "role_grant" : "role_revoke",
        actorId,
        targetUserId: targetId,
      });

      return tx.users.findUniqueOrThrow({
        where: { id: targetId },
        select: adminUserSelect,
      });
    });
  }

  async disableUser(
    actorId: string,
    targetId: string,
    { reason, note }: DisableUserInput,
  ) {
    if (actorId === targetId) throw new Error("SELF_DISABLE");

    const reasonLabel = ACCOUNT_DISABLE_REASONS[reason];

    const changed = await prisma.$transaction(async (tx) => {
      const { count } = await tx.users.updateMany({
        where: { id: targetId, role: "user", disabled_at: null },
        data: {
          disabled_at: new Date(),
          disabled_by: actorId,
          disabled_reason: formatDisabledReason(reasonLabel, note),
        },
      });

      if (count === 1) {
        await logAdminAction(tx, {
          action: "user_disable",
          actorId,
          targetUserId: targetId,
          reason: reasonLabel,
          note,
        });
      }

      return count === 1;
    });

    const user = await prisma.users.findUnique({
      where: { id: targetId },
      select: adminUserSelect,
    });

    if (!user) throw new Error("NOT_FOUND");

    if (!changed) {
      if (user.role === "admin") throw new Error("CANNOT_DISABLE_ADMIN");
      return user;
    }

    await sessionService.revokeAllForUser(targetId);
    disconnectUser(targetId);

    void this.emailService.sendAccountDisabledEmail(user, {
      reasonLabel,
      note,
    });

    return user;
  }

  async enableUser(actorId: string, targetId: string) {
    const changed = await prisma.$transaction(async (tx) => {
      const { count } = await tx.users.updateMany({
        where: { id: targetId, disabled_at: { not: null } },
        data: { disabled_at: null, disabled_by: null, disabled_reason: null },
      });

      if (count === 1) {
        await logAdminAction(tx, {
          action: "user_enable",
          actorId,
          targetUserId: targetId,
        });
      }

      return count === 1;
    });

    const user = await prisma.users.findUnique({
      where: { id: targetId },
      select: adminUserSelect,
    });

    if (!user) throw new Error("NOT_FOUND");

    if (changed) {
      void this.emailService.sendAccountEnabledEmail(user);
    }

    return user;
  }
}
