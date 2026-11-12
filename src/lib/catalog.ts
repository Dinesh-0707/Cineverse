import "server-only";
import { prisma } from "@/lib/prisma";

// A function, not a module-level constant — the latter would freeze `now` at
// whichever moment the server process first imported this module, so
// scheduled releases would never actually flip visible as time passes.
function publishedWhere() {
  return {
    status: "PUBLISHED" as const,
    releaseAt: { lte: new Date() },
  };
}

export async function getFeaturedTitle() {
  const featured = await prisma.title.findFirst({
    where: { featured: true, ...publishedWhere() },
    include: { genres: { include: { genre: true } } },
    orderBy: { createdAt: "desc" },
  });
  if (featured) return featured;
  return prisma.title.findFirst({
    where: publishedWhere(),
    include: { genres: { include: { genre: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getGenreRows() {
  const genres = await prisma.genre.findMany({
    orderBy: { name: "asc" },
    include: {
      titles: {
        where: { title: publishedWhere() },
        include: { title: true },
        orderBy: { title: { createdAt: "desc" } },
      },
    },
  });

  return genres
    .map((genre) => ({
      id: genre.id,
      name: genre.name,
      titles: genre.titles.map((tg) => tg.title),
    }))
    .filter((row) => row.titles.length > 0);
}

export async function getContinueWatching(profileId: string) {
  const history = await prisma.watchHistory.findMany({
    where: { profileId, progressSeconds: { gt: 0 }, title: publishedWhere() },
    include: { title: true },
    orderBy: { updatedAt: "desc" },
    take: 15,
  });
  return history.map((h) => h.title);
}

export async function getMyList(profileId: string) {
  const items = await prisma.myListItem.findMany({
    where: { profileId, title: publishedWhere() },
    include: { title: true },
    orderBy: { createdAt: "desc" },
  });
  return items.map((i) => i.title);
}

export async function isInMyList(profileId: string, titleId: string) {
  const item = await prisma.myListItem.findUnique({
    where: { profileId_titleId: { profileId, titleId } },
  });
  return !!item;
}

export async function getTitleBySlug(slug: string) {
  return prisma.title.findUnique({
    where: { slug },
    include: {
      genres: { include: { genre: true } },
      episodes: { orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }] },
      cast: { include: { person: true }, orderBy: { order: "asc" } },
    },
  });
}

export async function getPersonWithCredits(personId: string, options: { kidsOnly?: boolean } = {}) {
  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person) return null;

  const credits = await prisma.titleCast.findMany({
    where: {
      personId,
      title: {
        ...publishedWhere(),
        ...(options.kidsOnly ? { genres: { some: { genre: { name: "Kids" } } } } : {}),
      },
    },
    include: { title: true },
    distinct: ["titleId"],
    orderBy: { title: { releaseYear: "desc" } },
  });

  return { person, titles: credits.map((c) => c.title) };
}

export function isVisibleToViewer(title: { status: string; releaseAt: Date }) {
  return title.status === "PUBLISHED" && title.releaseAt.getTime() <= Date.now();
}

export async function searchTitles(query: string) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  await prisma.searchLog.create({ data: { query: trimmed } });

  // Filter in the database rather than loading the whole catalogue into
  // memory on every search.
  return prisma.title.findMany({
    where: {
      ...publishedWhere(),
      OR: [
        { name: { contains: trimmed, mode: "insensitive" } },
        { description: { contains: trimmed, mode: "insensitive" } },
      ],
    },
    take: 30,
  });
}

export async function getSearchSuggestions(query: string, limit = 6) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  return prisma.title.findMany({
    where: { AND: [publishedWhere(), { name: { contains: trimmed, mode: "insensitive" } }] },
    orderBy: { name: "asc" },
    take: limit,
  });
}

export async function getTrendingSearches(limit = 6) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const grouped = await prisma.searchLog.groupBy({
    by: ["query"],
    where: { createdAt: { gte: since } },
    _count: { query: true },
    orderBy: { _count: { query: "desc" } },
    take: limit,
  });
  return grouped.map((g) => g.query);
}

export async function getCollections() {
  const collections = await prisma.collection.findMany({
    orderBy: { order: "asc" },
    include: {
      titles: {
        where: { title: publishedWhere() },
        include: { title: true },
        orderBy: { order: "asc" },
      },
    },
  });

  return collections
    .map((c) => ({
      id: c.id,
      name: c.name,
      titles: c.titles.map((t) => t.title),
    }))
    .filter((c) => c.titles.length > 0);
}

export async function getWatchProgress(profileId: string, titleId: string) {
  return prisma.watchHistory.findUnique({
    where: { profileId_titleId: { profileId, titleId } },
  });
}

export async function getTheatreTitles() {
  return prisma.title.findMany({
    where: { theatreRelease: true, ...publishedWhere() },
    include: { genres: { include: { genre: true } } },
    orderBy: [{ releaseYear: "desc" }, { createdAt: "desc" }],
  });
}

export async function getRecentlyWatched(profileId: string) {
  return prisma.watchHistory.findMany({
    where: { profileId },
    include: { title: true, episode: true },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });
}

export async function getBecauseYouWatched(profileId: string) {
  const latest = await prisma.watchHistory.findFirst({
    where: { profileId, progressSeconds: { gt: 0 } },
    include: { title: { include: { genres: true } } },
    orderBy: { updatedAt: "desc" },
  });

  if (!latest) return { sourceTitle: null, titles: [] };

  const genreIds = latest.title.genres.map((g) => g.genreId);
  if (genreIds.length === 0) return { sourceTitle: null, titles: [] };

  const watchedTitleIds = (
    await prisma.watchHistory.findMany({
      where: { profileId },
      select: { titleId: true },
    })
  ).map((w) => w.titleId);

  const titles = await prisma.title.findMany({
    where: {
      id: { notIn: watchedTitleIds },
      genres: { some: { genreId: { in: genreIds } } },
      ...publishedWhere(),
    },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return { sourceTitle: latest.title, titles };
}

export async function getNewAndHot(limit = 15) {
  return prisma.title.findMany({
    where: publishedWhere(),
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getTop10Today(limit = 10) {
  // A rolling recent-engagement window, not literally "since midnight" —
  // this is how Netflix's own Top 10 actually works, and it keeps the row
  // populated even on a slow news day.
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const grouped = await prisma.view.groupBy({
    by: ["titleId"],
    where: { createdAt: { gte: since } },
    _count: { titleId: true },
    orderBy: { _count: { titleId: "desc" } },
    take: limit * 2, // overfetch — some of these may be filtered out below
  });
  if (grouped.length === 0) return [];

  const titles = await prisma.title.findMany({
    where: { id: { in: grouped.map((g) => g.titleId) }, ...publishedWhere() },
  });
  const titleById = new Map(titles.map((t) => [t.id, t]));

  return grouped
    .map((g) => titleById.get(g.titleId))
    .filter((t): t is (typeof titles)[number] => !!t)
    .slice(0, limit);
}

export async function getKidsTitles() {
  return prisma.title.findMany({
    where: {
      genres: { some: { genre: { name: "Kids" } } },
      ...publishedWhere(),
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getReviews(titleId: string) {
  return prisma.review.findMany({
    where: { titleId },
    include: { profile: { select: { name: true, avatarColor: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function getMyReview(profileId: string, titleId: string) {
  return prisma.review.findUnique({
    where: { profileId_titleId: { profileId, titleId } },
  });
}
