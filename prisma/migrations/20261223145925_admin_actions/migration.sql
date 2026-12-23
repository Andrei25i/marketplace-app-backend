-- CreateEnum
CREATE TYPE "admin_action_type" AS ENUM ('ad_delete', 'user_disable', 'user_enable', 'role_grant', 'role_revoke', 'admin_create');

-- CreateTable
CREATE TABLE "admin_actions" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "action" "admin_action_type" NOT NULL,
    "actor_id" UUID,
    "actor_name" VARCHAR(101) NOT NULL,
    "target_user_id" UUID,
    "target_user_name" VARCHAR(101),
    "target_user_email" VARCHAR(100),
    "ad_id" UUID,
    "ad_title" VARCHAR(255),
    "reason" VARCHAR(255),
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_actions_created_at_id_idx" ON "admin_actions"("created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "admin_actions_actor_id_created_at_idx" ON "admin_actions"("actor_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "admin_actions_target_user_id_created_at_idx" ON "admin_actions"("target_user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "fk_admin_action_actor" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "fk_admin_action_target" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
