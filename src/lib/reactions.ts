import "server-only";
import { prisma } from "@/lib/prisma";

export const REACTION_EMOJIS = ["❤️", "😂", "😮", "👏", "🔥"] as const;
const RECENT_WINDOW_MS = 60 * 1000;

export async function postShowtimeReaction(showtimeId: string, profileId: string, emoji: string) {
  await prisma.showtimeReaction.create({ data: { showtimeId, profileId, emoji } });
}

export async function getRecentReactionCounts(showtimeId: string) {
  const since = new Date(Date.now() - RECENT_WINDOW_MS);
  const recent = await prisma.showtimeReaction.groupBy({
    by: ["emoji"],
    where: { showtimeId, createdAt: { gte: since } },
    _count: { emoji: true },
  });

  const counts: Record<string, number> = {};
  for (const r of recent) counts[r.emoji] = r._count.emoji;
  return counts;
}
