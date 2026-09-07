"use server";

import { getCurrentProfile } from "@/lib/dal";
import { getRecentReactionCounts, postShowtimeReaction } from "@/lib/reactions";

export async function postReaction(showtimeId: string, emoji: string) {
  const profile = await getCurrentProfile();
  await postShowtimeReaction(showtimeId, profile.id, emoji);
}

export async function fetchReactionCounts(showtimeId: string) {
  return getRecentReactionCounts(showtimeId);
}
