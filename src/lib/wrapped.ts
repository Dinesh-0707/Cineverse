import "server-only";
import { prisma } from "@/lib/prisma";

type WrappedTitle = {
  id: string;
  slug: string;
  name: string;
  posterUrl: string;
  type: "MOVIE" | "SERIES";
  durationMinutes: number;
};

export type WrappedStats = {
  totalViews: number;
  totalHours: number;
  titlesWatched: number;
  movieViews: number;
  seriesViews: number;
  mostWatched: { title: WrappedTitle; count: number } | null;
  topGenre: { name: string; count: number } | null;
  // Percentile among every profile that has watched something in the same
  // top genre — e.g. 5 means "top 5%". Null when there's no genre data to
  // rank against (brand-new catalog, or this profile has no views).
  genrePercentile: number | null;
};

// Cineverse doesn't track actual playback duration, only that a title's
// watch page was opened (see recordView in src/lib/analytics.ts) — so
// "hours watched" is estimated the same way the admin analytics dashboard
// estimates revenue: views × the title's own runtime. Illustrative, not a
// real measured watch-time metric.
export async function getWrappedStats(profileId: string): Promise<WrappedStats | null> {
  const views = await prisma.view.findMany({
    where: { profileId },
    include: {
      title: {
        select: {
          id: true,
          slug: true,
          name: true,
          posterUrl: true,
          type: true,
          durationMinutes: true,
          genres: { select: { genreId: true, genre: { select: { name: true } } } },
        },
      },
    },
  });

  if (views.length === 0) return null;

  const totalMinutes = views.reduce((sum, v) => sum + v.title.durationMinutes, 0);
  const distinctTitles = new Set(views.map((v) => v.titleId));
  const movieViews = views.filter((v) => v.title.type === "MOVIE").length;
  const seriesViews = views.filter((v) => v.title.type === "SERIES").length;

  const byTitle = new Map<string, { count: number; title: WrappedTitle }>();
  for (const v of views) {
    const existing = byTitle.get(v.titleId);
    if (existing) existing.count += 1;
    else byTitle.set(v.titleId, { count: 1, title: v.title });
  }
  const mostWatched = [...byTitle.values()].sort((a, b) => b.count - a.count)[0] ?? null;

  const genreCounts = new Map<string, { id: string; name: string; count: number }>();
  for (const v of views) {
    for (const tg of v.title.genres) {
      const existing = genreCounts.get(tg.genreId);
      if (existing) existing.count += 1;
      else genreCounts.set(tg.genreId, { id: tg.genreId, name: tg.genre.name, count: 1 });
    }
  }
  const topGenre = [...genreCounts.values()].sort((a, b) => b.count - a.count)[0] ?? null;

  let genrePercentile: number | null = null;
  if (topGenre) {
    const genreViews = await prisma.view.findMany({
      where: { profileId: { not: null }, title: { genres: { some: { genreId: topGenre.id } } } },
      select: { profileId: true },
    });

    const countsByProfile = new Map<string, number>();
    for (const v of genreViews) {
      const id = v.profileId as string;
      countsByProfile.set(id, (countsByProfile.get(id) ?? 0) + 1);
    }

    const myCount = countsByProfile.get(profileId) ?? 0;
    const totalProfiles = countsByProfile.size;
    const ahead = [...countsByProfile.values()].filter((c) => c > myCount).length;
    genrePercentile = totalProfiles > 0 ? Math.max(1, Math.round((ahead / totalProfiles) * 100)) : null;
  }

  return {
    totalViews: views.length,
    totalHours: totalMinutes / 60,
    titlesWatched: distinctTitles.size,
    movieViews,
    seriesViews,
    mostWatched,
    topGenre: topGenre ? { name: topGenre.name, count: topGenre.count } : null,
    genrePercentile,
  };
}
