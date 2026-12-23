import prisma from "../prisma";
import { Prisma } from "@prisma/client";
import {
  AdImage,
  CreateAdDTO,
  DeleteAdInput,
  GetAdsFilters,
  UpdateAdDTO,
} from "../types/ads.type";
import { matchesText } from "../utils/normalizeText";
import { MediaService } from "./media.service";
import { ratingStatsSelect, toRatingSummary } from "./reviews.mappers";
import { AuthUser } from "../types/express";
import { can } from "../config/permissions";
import { EmailService } from "./email.service";
import { AD_REMOVAL_REASONS } from "../config/moderation.config";
import { activeOwnerWhere, publicAdWhere } from "./ads.visibility";
import { logAdminAction } from "./adminActions.service";

const getPublicIds = (images: unknown): string[] =>
  Array.isArray(images)
    ? images
        .map((img: AdImage | null) => img?.public_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];

export class AdsService {
  private mediaService = new MediaService();
  private emailService = new EmailService();

  async getAllAds(filters: GetAdsFilters, viewerId?: string) {
    const { search, category, minPrice, maxPrice, sort, city, userId } =
      filters;

    const isOwnList = Boolean(viewerId) && userId === viewerId;

    const whereClause: Prisma.adsWhereInput = isOwnList
      ? { ...activeOwnerWhere }
      : { ...publicAdWhere };

    if (category !== undefined) {
      whereClause.category_id = category;
    }

    if (userId) {
      whereClause.user_id = userId;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      whereClause.price = {};
      if (minPrice !== undefined) whereClause.price.gte = minPrice;
      if (maxPrice !== undefined) whereClause.price.lte = maxPrice;
    }

    let orderByClause: Prisma.adsOrderByWithRelationInput = {
      created_at: "desc",
    };

    switch (sort) {
      case "price_asc":
        orderByClause = { price: "asc" };
        break;
      case "price_desc":
        orderByClause = { price: "desc" };
        break;
      case "date_asc":
        orderByClause = { created_at: "asc" };
        break;
      case "date_desc":
        orderByClause = { created_at: "desc" };
        break;
      case "name_asc":
        orderByClause = { title: "asc" };
        break;
      case "name_desc":
        orderByClause = { title: "desc" };
        break;
    }

    const ads = await prisma.ads.findMany({
      where: whereClause,
      orderBy: orderByClause,
      include: {
        users: {
          select: { first_name: true, last_name: true },
        },
        categories: {
          select: { name: true },
        },
      },
    });

    return ads.filter(
      (ad) => matchesText(ad.title, search) && matchesText(ad.city, city),
    );
  }

  async getAdById(id: string, viewerId?: string) {
    const ad = await prisma.ads.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            disabled_at: true,
            rating_stats: { select: ratingStatsSelect },
          },
        },
        categories: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!ad) return null;
    if (ad.users.disabled_at) return null;
    if (ad.deactivated_at && ad.user_id !== viewerId) return null;

    const { users, categories, category_id, user_id, ...adData } = ad;
    const { rating_stats, disabled_at, ...seller } = users;

    return {
      ...adData,
      user: { ...seller, rating: toRatingSummary(rating_stats) },
      category: categories,
    };
  }

  async createAd(data: CreateAdDTO) {
    const newAd = await prisma.ads.create({
      data: {
        title: data.title,
        description: data.description,
        price: data.price,
        phone_number: data.phone_number,
        currency: data.currency || "RON",
        images: data.images as unknown as Prisma.InputJsonValue,
        city: data.city,
        category_id: data.category_id,
        user_id: data.user_id,
      },
    });

    return newAd;
  }

  async deleteAd(
    adId: string,
    actor: Pick<AuthUser, "id" | "role">,
    removal: DeleteAdInput = {},
  ): Promise<void> {
    const ad = await prisma.ads.findUnique({
      where: { id: adId },
      select: {
        user_id: true,
        title: true,
        images: true,
        users: { select: { first_name: true, email: true } },
      },
    });

    if (!ad) {
      throw new Error("NOT_FOUND");
    }

    const isOwner = ad.user_id === actor.id;

    if (!isOwner && !can(actor, "ads:delete_any")) {
      throw new Error("FORBIDDEN");
    }

    if (isOwner) {
      await prisma.ads.delete({ where: { id: adId } });
    } else {
      const { reason, note } = removal;
      if (!reason) {
        throw new Error("REASON_REQUIRED");
      }

      const reasonLabel = AD_REMOVAL_REASONS[reason];

      await prisma.$transaction(async (tx) => {
        await tx.ads.delete({ where: { id: adId } });
        await logAdminAction(tx, {
          action: "ad_delete",
          actorId: actor.id,
          targetUserId: ad.user_id,
          adId,
          adTitle: ad.title,
          reason: reasonLabel,
          note,
        });
      });

      void this.emailService.sendAdRemovedEmail(ad.users, {
        adTitle: ad.title,
        reasonLabel,
        note,
      });
    }

    await this.mediaService.deleteByPublicIds(getPublicIds(ad.images));
  }

  async updateAd(adId: string, loggedUserId: string, data: UpdateAdDTO) {
    const ad = await prisma.ads.findUnique({
      where: { id: adId },
      select: { user_id: true, images: true },
    });

    if (!ad) {
      throw new Error("NOT_FOUND");
    }

    if (ad.user_id !== loggedUserId) {
      throw new Error("FORBIDDEN");
    }

    const updatedAd = await prisma.ads.update({
      where: { id: adId },
      data: {
        title: data.title,
        description: data.description,
        price: data.price,
        phone_number: data.phone_number,
        currency: data.currency || "RON",
        images: data.images as unknown as Prisma.InputJsonValue,
        category_id: Number(data.category_id),
        city: data.city,
      },
    });

    const keptIds = new Set(getPublicIds(data.images));
    const removeIds = getPublicIds(ad.images).filter((id) => !keptIds.has(id));
    await this.mediaService.deleteByPublicIds(removeIds);

    return updatedAd;
  }

  async setActive(adId: string, ownerId: string, active: boolean) {
    const ad = await prisma.ads.findUnique({
      where: { id: adId },
      select: { user_id: true, deactivated_at: true },
    });

    if (!ad) {
      throw new Error("NOT_FOUND");
    }

    if (ad.user_id !== ownerId) {
      throw new Error("FORBIDDEN");
    }

    const isActive = ad.deactivated_at === null;
    if (isActive === active) {
      return { id: adId, deactivated_at: ad.deactivated_at };
    }

    return prisma.ads.update({
      where: { id: adId },
      data: { deactivated_at: active ? null : new Date() },
      select: { id: true, deactivated_at: true },
    });
  }
}
