import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { buildBuckets, percentChange, type ResolvedFilters } from "@/lib/analytics-filters";
import { CONTENT_CATEGORIES, categoryByValue } from "@/lib/content-categories";

// Views are aggregated in memory (the per-day, per-title and unique-viewer
// breakdowns don't map onto a single Prisma groupBy). That's fine into the
// hundreds of thousands of views per report; past this cap the report says
// it's truncated rather than silently under-counting.
export const ROW_CAP = 200_000;

export type Kpi = { value: number; previous: number; change: number | null };

const kpi = (value: number, previous: number): Kpi => ({
  value,
  previous,
  change: percentChange(value, previous),
});

export type TitleRow = {
  id: string;
  name: string;
  category: string;
  views: number;
  uniqueViewers: number;
  hours: number;
  ratingAvg: number;
  ratingCount: number;
};

export async function getAdminAnalytics(f: ResolvedFilters) {
  const titleFilter: Prisma.TitleWhereInput = {
    ...(f.category ? { category: f.category } : {}),
    ...(f.genre ? { genres: { some: { genreId: f.genre } } } : {}),
  };
  const categoryOnly: Prisma.TitleWhereInput = f.category ? { category: f.category } : {};
  const genreOnly: Prisma.TitleWhereInput = f.genre
    ? { genres: { some: { genreId: f.genre } } }
    : {};

  const hasFilter = (w: Prisma.TitleWhereInput) => Object.keys(w).length > 0;
  const inRange = (start: Date, end: Date) => ({ gte: start, lt: end });
  const viewWhere = (
    start: Date,
    end: Date,
    tf: Prisma.TitleWhereInput = titleFilter
  ): Prisma.ViewWhereInput => ({
    createdAt: inRange(start, end),
    ...(hasFilter(tf) ? { title: tf } : {}),
  });
  const titleScope = hasFilter(titleFilter) ? { title: titleFilter } : {};

  const [
    rawRows,
    prevRows,
    genreCounts,
    categoryCounts,
    accounts,
    prevAccounts,
    activeSubscriptions,
    reviews,
    prevReviews,
    tickets,
    prevTickets,
    searches,
  ] = await Promise.all([
    prisma.view.findMany({
      where: viewWhere(f.start, f.end),
      select: { titleId: true, profileId: true, createdAt: true },
      take: ROW_CAP + 1,
    }),
    prisma.view.findMany({
      where: viewWhere(f.prevStart, f.prevEnd),
      select: { titleId: true, profileId: true },
      take: ROW_CAP,
    }),
    // The two breakdowns ignore their own filter so they stay a useful
    // comparison (a genre chart that only shows the chosen genre is useless).
    prisma.view.groupBy({
      by: ["titleId"],
      where: viewWhere(f.start, f.end, categoryOnly),
      _count: { _all: true },
    }),
    prisma.view.groupBy({
      by: ["titleId"],
      where: viewWhere(f.start, f.end, genreOnly),
      _count: { _all: true },
    }),
    prisma.user.count({ where: { createdAt: inRange(f.start, f.end) } }),
    prisma.user.count({ where: { createdAt: inRange(f.prevStart, f.prevEnd) } }),
    prisma.user.count({ where: { subscriptionStatus: "ACTIVE", suspended: false } }),
    prisma.review.aggregate({
      where: { createdAt: inRange(f.start, f.end), ...titleScope },
      _count: { _all: true },
      _avg: { rating: true },
    }),
    prisma.review.aggregate({
      where: { createdAt: inRange(f.prevStart, f.prevEnd), ...titleScope },
      _count: { _all: true },
    }),
    prisma.ticket.count({ where: { purchasedAt: inRange(f.start, f.end), ...titleScope } }),
    prisma.ticket.count({ where: { purchasedAt: inRange(f.prevStart, f.prevEnd), ...titleScope } }),
    prisma.searchLog.groupBy({
      by: ["query"],
      where: { createdAt: inRange(f.start, f.end) },
      _count: { _all: true },
      orderBy: { _count: { query: "desc" } },
      take: 10,
    }),
  ]);

  const truncated = rawRows.length > ROW_CAP;
  const rows = truncated ? rawRows.slice(0, ROW_CAP) : rawRows;

  const titleIds = new Set<string>();
  for (const r of rows) titleIds.add(r.titleId);
  for (const r of prevRows) titleIds.add(r.titleId);
  for (const g of genreCounts) titleIds.add(g.titleId);
  for (const c of categoryCounts) titleIds.add(c.titleId);

  const titles = await prisma.title.findMany({
    where: { id: { in: [...titleIds] } },
    select: {
      id: true,
      name: true,
      category: true,
      durationMinutes: true,
      ratingAvg: true,
      ratingCount: true,
      genres: { select: { genre: { select: { id: true, name: true } } } },
    },
  });
  const meta = new Map(titles.map((t) => [t.id, t]));

  function summarize(list: { titleId: string; profileId: string | null }[]) {
    const viewers = new Set<string>();
    let minutes = 0;
    let identified = 0;
    for (const r of list) {
      if (r.profileId) {
        viewers.add(r.profileId);
        identified += 1;
      }
      minutes += meta.get(r.titleId)?.durationMinutes ?? 0;
    }
    return { views: list.length, viewers: viewers.size, identified, hours: minutes / 60 };
  }
  const current = summarize(rows);
  const previous = summarize(prevRows);

  const perTitle = new Map<string, { views: number; viewers: Set<string> }>();
  for (const r of rows) {
    let entry = perTitle.get(r.titleId);
    if (!entry) {
      entry = { views: 0, viewers: new Set() };
      perTitle.set(r.titleId, entry);
    }
    entry.views += 1;
    if (r.profileId) entry.viewers.add(r.profileId);
  }
  const topTitles: TitleRow[] = [...perTitle.entries()]
    .map(([id, entry]) => {
      const t = meta.get(id);
      return {
        id,
        name: t?.name ?? "(deleted title)",
        category: categoryByValue(t?.category ?? "")?.plural ?? "—",
        views: entry.views,
        uniqueViewers: entry.viewers.size,
        hours: (entry.views * (t?.durationMinutes ?? 0)) / 60,
        ratingAvg: t?.ratingAvg ?? 0,
        ratingCount: t?.ratingCount ?? 0,
      };
    })
    .sort((a, b) => b.views - a.views || a.name.localeCompare(b.name));

  const { weekly, keys, keyOf } = buildBuckets(f.start, f.end);
  const bucketCounts = new Map(keys.map((k) => [k, 0]));
  for (const r of rows) {
    const key = keyOf(r.createdAt);
    bucketCounts.set(key, (bucketCounts.get(key) ?? 0) + 1);
  }
  const series = keys.map((date) => ({ date, count: bucketCounts.get(date) ?? 0 }));

  const byGenreMap = new Map<string, { name: string; count: number }>();
  for (const g of genreCounts) {
    for (const { genre } of meta.get(g.titleId)?.genres ?? []) {
      const entry = byGenreMap.get(genre.id) ?? { name: genre.name, count: 0 };
      entry.count += g._count._all;
      byGenreMap.set(genre.id, entry);
    }
  }
  const byGenre = [...byGenreMap.values()].sort((a, b) => b.count - a.count);

  const byCategoryMap = new Map<string, number>(CONTENT_CATEGORIES.map((c) => [c.value, 0]));
  for (const c of categoryCounts) {
    const cat = meta.get(c.titleId)?.category;
    if (cat) byCategoryMap.set(cat, (byCategoryMap.get(cat) ?? 0) + c._count._all);
  }
  const byCategory = CONTENT_CATEGORIES.map((c) => ({
    name: c.plural,
    count: byCategoryMap.get(c.value) ?? 0,
  }));

  return {
    truncated,
    weekly,
    series,
    topTitles,
    byGenre,
    byCategory,
    searches: searches.map((s) => ({ query: s.query, count: s._count._all })),
    activeSubscriptions,
    kpis: {
      views: kpi(current.views, previous.views),
      viewers: kpi(current.viewers, previous.viewers),
      hours: kpi(current.hours, previous.hours),
      accounts: kpi(accounts, prevAccounts),
      reviews: kpi(reviews._count._all, prevReviews._count._all),
      tickets: kpi(tickets, prevTickets),
    },
    avgRating: reviews._avg.rating,
    // Only views tied to a profile count here — older/seeded views carry no
    // profile, and dividing them by a handful of known viewers would inflate it.
    viewsPerViewer: current.viewers > 0 ? current.identified / current.viewers : 0,
  };
}
