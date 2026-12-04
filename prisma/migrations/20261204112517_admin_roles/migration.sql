-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('user', 'admin');

-- AlterTable
ALTER TABLE "ads" ADD COLUMN     "hidden_at" TIMESTAMPTZ(6),
ADD COLUMN     "hidden_by" UUID,
ADD COLUMN     "hidden_reason" VARCHAR(500);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "disabled_at" TIMESTAMPTZ(6),
ADD COLUMN     "disabled_by" UUID,
ADD COLUMN     "disabled_reason" VARCHAR(500),
ADD COLUMN     "role" "user_role" NOT NULL DEFAULT 'user';

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "fk_ad_hidden_by" FOREIGN KEY ("hidden_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "fk_user_disabled_by" FOREIGN KEY ("disabled_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE "users" ADD CONSTRAINT "chk_users_disabled_by"
  CHECK ("disabled_by" IS NULL OR "disabled_at" IS NOT NULL);

ALTER TABLE "ads" ADD CONSTRAINT "chk_ads_hidden_by"
  CHECK ("hidden_by" IS NULL OR "hidden_at" IS NOT NULL);