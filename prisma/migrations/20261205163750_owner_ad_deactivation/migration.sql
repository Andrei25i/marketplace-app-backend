ALTER TABLE "ads" DROP CONSTRAINT "chk_ads_hidden_by";
ALTER TABLE "ads" DROP CONSTRAINT "fk_ad_hidden_by";
ALTER TABLE "ads" DROP COLUMN "hidden_by", DROP COLUMN "hidden_reason";
ALTER TABLE "ads" RENAME COLUMN "hidden_at" TO "deactivated_at";