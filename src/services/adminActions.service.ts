import { Prisma, admin_action_type } from "@prisma/client";
import { ListActionsQuery } from "../types/admin.type";
import prisma from "../prisma";

export interface LogAdminActionInput {
  action: admin_action_type;
  actorId: string;
  targetUserId: string;
  adId?: string | undefined;
  adTitle?: string | undefined;
  reason?: string | undefined;
  note?: string | undefined;
}

export type TargetUserStatus = "active" | "disabled" | "deleted";

const fullName = (user: { first_name: string; last_name: string }) =>
  `${user.first_name} ${user.last_name}`;

export const logAdminAction = async (
  tx: Prisma.TransactionClient,
  input: LogAdminActionInput,
) => {
  const people = await tx.users.findMany({
    where: { id: { in: [input.actorId, input.targetUserId] } },
    select: { id: true, first_name: true, last_name: true, email: true },
  });

  const actor = people.find((user) => user.id === input.actorId);
  const target = people.find((user) => user.id === input.targetUserId);

  if (!actor) throw new Error("FORBIDDEN");

  await tx.admin_actions.create({
    data: {
      action: input.action,
      actor_id: actor.id,
      actor_name: fullName(actor),
      target_user_id: target?.id ?? null,
      target_user_name: target ? fullName(target) : null,
      target_user_email: target?.email ?? null,
      ad_id: input.adId ?? null,
      ad_title: input.adTitle ?? null,
      reason: input.reason ?? null,
      note: input.note || null,
    },
  });
};

const actionSelect = {
  id: true,
  action: true,
  actor_id: true,
  actor_name: true,
  target_user_id: true,
  target_user_name: true,
  target_user_email: true,
  ad_id: true,
  ad_title: true,
  reason: true,
  note: true,
  created_at: true,
  target_user: { select: { disabled_at: true } },
} satisfies Prisma.admin_actionsSelect;

type ActionRow = Prisma.admin_actionsGetPayload<{
  select: typeof actionSelect;
}>;

const toActionDTO = ({ target_user, ...row }: ActionRow) => ({
  ...row,
  target_user_status: (!target_user
    ? "deleted"
    : target_user.disabled_at
      ? "disabled"
      : "active") satisfies TargetUserStatus,
});

const actionSearchWhere = (search: string): Prisma.admin_actionsWhereInput => ({
  AND: search.split(/\s+/).map((word) => {
    const match = { contains: word, mode: "insensitive" as const };
    return {
      OR: [
        { target_user_name: match },
        { target_user_email: match },
        { ad_title: match },
        { actor_name: match },
      ],
    };
  }),
});

export class AdminActionsService {
  async listActions({
    search,
    action,
    targetUserId,
    page,
    limit,
  }: ListActionsQuery) {
    const where: Prisma.admin_actionsWhereInput = {
      ...(search ? actionSearchWhere(search) : {}),
      ...(action ? { action } : {}),
      ...(targetUserId ? { target_user_id: targetUserId } : {}),
    };

    const [total, targetUser] = await Promise.all([
      prisma.admin_actions.count({ where }),
      targetUserId
        ? prisma.users.findUnique({
            where: { id: targetUserId },
            select: { id: true, first_name: true, last_name: true },
          })
        : null,
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);

    const rows = await prisma.admin_actions.findMany({
      where,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * limit,
      take: limit,
      select: actionSelect,
    });

    return {
      items: rows.map(toActionDTO),
      total,
      page: currentPage,
      totalPages,
      target_user: targetUser
        ? { id: targetUser.id, name: fullName(targetUser) }
        : null,
    };
  }
}
