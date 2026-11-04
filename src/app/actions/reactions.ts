"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentProfile } from "@/lib/dal";
import { REACTION_EMOJIS, getRecentReactionCounts, postShowtimeReaction } from "@/lib/reactions";

export async function postReaction(showtimeId: string, emoji: string) {
  const profile = await getCurrentProfile();

  // Only the fixed emoji set the player offers — otherwise this action would
  // store any arbitrary string a crafted request sent.
  if (typeof emoji !== "string" || !(REACTION_EMOJIS as readonly string[]).includes(emoji)) {
    return;
  }
  // Reactions are shown to everyone at a showtime, so only someone holding a
  // ticket for that showtime can post one (the reaction bar itself is only
  // rendered for showtime ticket holders — see watch/[slug]/page.tsx).
  if (typeof showtimeId !== "string") return;
  const ticket = await prisma.ticket.findFirst({
    where: { profileId: profile.id, showtimeId },
    select: { id: true },
  });
  if (!ticket) return;

  await postShowtimeReaction(showtimeId, profile.id, emoji);
}

export async function fetchReactionCounts(showtimeId: string) {
  return getRecentReactionCounts(showtimeId);
}
