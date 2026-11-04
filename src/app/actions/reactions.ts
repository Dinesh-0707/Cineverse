"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { hasTheatreAccess } from "@/lib/tickets";
import { REACTION_EMOJIS, getRecentReactionCounts, postShowtimeReaction } from "@/lib/reactions";

export async function postReaction(showtimeId: string, emoji: string) {
  const session = await verifySession();
  const profile = await getCurrentProfile();
  if (profile.isKids) return;

  // Both values come from the browser. The emoji must be one we offer (it was
  // stored as-is before), and the showtime must exist and be one this profile
  // actually holds access to.
  if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) return;
  if (typeof showtimeId !== "string" || showtimeId.length > 40) return;
  const showtime = await prisma.showtime.findUnique({
    where: { id: showtimeId },
    select: { titleId: true },
  });
  if (!showtime) return;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true, subscriptionPlan: true },
  });
  if (!user || !(await hasTheatreAccess(user, profile.id, showtime.titleId))) return;

  // A generous cap so one profile can't fill the table.
  const { success } = await checkPublicRateLimit(`react:${profile.id}`);
  if (!success) return;

  await postShowtimeReaction(showtimeId, profile.id, emoji);
}

export async function fetchReactionCounts(showtimeId: string) {
  await verifySession();
  if (typeof showtimeId !== "string" || showtimeId.length > 40) return {};
  return getRecentReactionCounts(showtimeId);
}
