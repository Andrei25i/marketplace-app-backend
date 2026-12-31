import prisma from "../prisma";
import { publicAdWhere } from "./ads.visibility";

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 30;
const TOP_CATEGORIES = 8;
const TOP_CITIES = 5;

type DailyRow = {
  date: string;
  users: number;
  ads: number;
  messages: number;
};

const sumBy = (rows: DailyRow[], key: "users" | "ads" | "messages") =>
  rows.reduce((total, row) => total + row[key], 0);

export class AdminStatsService {
  async getStats() {
    const since = new Date(Date.now() - PERIOD_DAYS * DAY_MS);

    const [
      totalUsers,
      activeUsers,
      activeAds,
      daily,
      adsByCategory,
      topCities,
      reviews,
      moderation,
    ] = await Promise.all([
      prisma.users.count(),
      this.countActiveUsers(),
      prisma.ads.count({ where: publicAdWhere }),
      this.getDaily(),
      this.getAdsByCategory(),
      this.getTopCities(),
      this.getReviews(),
      this.getModeration(since),
    ]);

    return {
      totals: {
        users: totalUsers,
        new_users_30d: sumBy(daily, "users"),
        active_users_7d: activeUsers,
        active_ads: activeAds,
        new_ads_30d: sumBy(daily, "ads"),
        messages_30d: sumBy(daily, "messages"),
      },
      daily,
      ads_by_category: adsByCategory,
      top_cities: topCities,
      reviews,
      moderation_30d: moderation,
    };
  }

  private async countActiveUsers() {
    const [row] = await prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM (
        SELECT user_id FROM sessions
        WHERE last_used_at >= now() - interval '7 days'
        UNION
        SELECT user_id FROM user_presence
        WHERE last_seen_at >= now() - interval '7 days'
      ) active
      JOIN users ON users.id = active.user_id
      WHERE users.disabled_at IS NULL
    `;

    return row?.count ?? 0;
  }

  private async getDaily() {
    return prisma.$queryRaw<DailyRow[]>`
      WITH days AS (
        SELECT generate_series(
          (now() AT TIME ZONE 'Europe/Bucharest')::date - 29,
          (now() AT TIME ZONE 'Europe/Bucharest')::date,
          interval '1 day'
        )::date AS day
      ),
      u AS (
        SELECT (created_at AT TIME ZONE 'Europe/Bucharest')::date AS day,
               COUNT(*)::int AS n
        FROM users
        WHERE created_at >= now() - interval '31 days'
        GROUP BY 1
      ),
      a AS (
        SELECT (created_at AT TIME ZONE 'Europe/Bucharest')::date AS day,
               COUNT(*)::int AS n
        FROM ads
        WHERE created_at >= now() - interval '31 days'
        GROUP BY 1
      ),
      m AS (
        SELECT (created_at AT TIME ZONE 'Europe/Bucharest')::date AS day,
               COUNT(*)::int AS n
        FROM messages
        WHERE created_at >= now() - interval '31 days'
        GROUP BY 1
      )
      SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
             COALESCE(u.n, 0) AS users,
             COALESCE(a.n, 0) AS ads,
             COALESCE(m.n, 0) AS messages
      FROM days
      LEFT JOIN u ON u.day = days.day
      LEFT JOIN a ON a.day = days.day
      LEFT JOIN m ON m.day = days.day
      ORDER BY days.day
    `;
  }

  private async getAdsByCategory() {
    const [groups, categories] = await Promise.all([
      prisma.ads.groupBy({
        by: ["category_id"],
        where: publicAdWhere,
        _count: { _all: true },
      }),
      prisma.categories.findMany({ select: { id: true, name: true } }),
    ]);

    const names = new Map(categories.map((c) => [c.id, c.name]));

    const rows = groups
      .map((group) => ({
        name:
          (group.category_id !== null && names.get(group.category_id)) ||
          "Fără categorie",
        count: group._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    if (rows.length <= TOP_CATEGORIES) return rows;

    const top = rows.slice(0, TOP_CATEGORIES - 1);
    const rest = rows
      .slice(TOP_CATEGORIES - 1)
      .reduce((total, row) => total + row.count, 0);

    return [...top, { name: "Altele", count: rest }];
  }

  private async getTopCities() {
    const groups = await prisma.ads.groupBy({
      by: ["city"],
      where: publicAdWhere,
      _count: { _all: true },
      orderBy: { _count: { city: "desc" } },
      take: TOP_CITIES,
    });

    return groups.map((group) => ({
      city: group.city,
      count: group._count._all,
    }));
  }

  private async getReviews() {
    const [totals, groups] = await Promise.all([
      prisma.reviews.aggregate({
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.reviews.groupBy({ by: ["rating"], _count: { _all: true } }),
    ]);

    const byRating = new Map(groups.map((g) => [g.rating, g._count._all]));
    const average = totals._avg.rating;

    return {
      total: totals._count._all,
      average: average === null ? null : Math.round(average * 10) / 10,
      distribution: [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: byRating.get(rating) ?? 0,
      })),
    };
  }

  private async getModeration(since: Date) {
    const groups = await prisma.admin_actions.groupBy({
      by: ["action"],
      where: { created_at: { gte: since } },
      _count: { _all: true },
    });

    return groups
      .map((group) => ({ action: group.action, count: group._count._all }))
      .sort((a, b) => b.count - a.count);
  }
}
