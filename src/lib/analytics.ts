import "server-only";
import { prisma } from "@/lib/prisma";

// Cineverse doesn't process real payments, so there's no real per-view
// revenue to report. These are illustrative constants (regular vs. premium
// Theatre content) so the analytics dashboard reads like a real studio
// dashboard rather than a bare view counter.
export const REVENUE_PER_VIEW = 0.45;
export const THEATRE_REVENUE_PER_VIEW = 0.85;

export async function recordView(titleId: string, profileId?: string) {
  await prisma.view.create({ data: { titleId, profileId } });
}

export async function getRevenueTotals() {
  const [regularViews, theatreViews] = await Promise.all([
    prisma.view.count({ where: { title: { theatreRelease: false } } }),
    prisma.view.count({ where: { title: { theatreRelease: true } } }),
  ]);

  const estimatedRevenue =
    regularViews * REVENUE_PER_VIEW + theatreViews * THEATRE_REVENUE_PER_VIEW;

  return { estimatedRevenue, regularViews, theatreViews };
}

export async function getViewTotals() {
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const [total, last24h, last7d, viewerRows] = await Promise.all([
    prisma.view.count(),
    prisma.view.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.view.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.view.findMany({
      where: { profileId: { not: null } },
      distinct: ["profileId"],
      select: { profileId: true },
    }),
  ]);

  return { total, last24h, last7d, uniqueViewers: viewerRows.length };
}

export async function getTopTitles(limit = 10) {
  const grouped = await prisma.view.groupBy({
    by: ["titleId"],
    _count: { titleId: true },
    orderBy: { _count: { titleId: "desc" } },
    take: limit,
  });

  if (grouped.length === 0) return [];

  const titles = await prisma.title.findMany({
    where: { id: { in: grouped.map((g) => g.titleId) } },
  });
  const titleById = new Map(titles.map((t) => [t.id, t]));

  return grouped
    .map((g) => {
      const title = titleById.get(g.titleId);
      if (!title) return null;
      const views = g._count.titleId;
      const revenue = views * (title.theatreRelease ? THEATRE_REVENUE_PER_VIEW : REVENUE_PER_VIEW);
      return { title, views, revenue };
    })
    .filter(
      (row): row is { title: (typeof titles)[number]; views: number; revenue: number } =>
        row !== null
    );
}

export async function getViewsPerDay(days = 14) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const views = await prisma.view.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true },
  });

  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const v of views) {
    const key = v.createdAt.toISOString().slice(0, 10);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }));
}

export async function getViewsByGenre() {
  const rows = await prisma.view.findMany({
    select: {
      title: { select: { genres: { select: { genre: { select: { name: true } } } } } },
    },
  });

  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const tg of row.title.genres) {
      counts.set(tg.genre.name, (counts.get(tg.genre.name) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
