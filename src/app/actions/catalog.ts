"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { getAccessibleTitle } from "@/lib/access";
import { getSearchSuggestions } from "@/lib/catalog";
import { getClientIp } from "@/lib/client-ip";
import { checkPublicRateLimit } from "@/lib/rate-limit";

export async function fetchSearchSuggestions(query: string) {
  // Fires as people type and needs no sign-in, so cap it per address.
  const { success } = await checkPublicRateLimit(`suggest:${await getClientIp()}`);
  if (!success) return [];
  return getSearchSuggestions(query.slice(0, 100));
}

export async function toggleMyList(titleId: string) {
  const profile = await getCurrentProfile();
  const session = await verifySession();
  // The id comes from the browser: only a title this profile may see can be listed.
  if (!(await getAccessibleTitle(profile, titleId, { isAdmin: session.role === "ADMIN" }))) {
    return { inList: false };
  }

  const existing = await prisma.myListItem.findUnique({
    where: { profileId_titleId: { profileId: profile.id, titleId } },
  });

  if (existing) {
    await prisma.myListItem.delete({ where: { id: existing.id } });
  } else {
    await prisma.myListItem.create({
      data: { profileId: profile.id, titleId },
    });
  }

  revalidatePath("/browse");
  revalidatePath("/title", "layout");
  return { inList: !existing };
}

export async function updateWatchProgress(
  titleId: string,
  progressSeconds: number,
  episodeId?: string
) {
  const profile = await getCurrentProfile();
  const session = await verifySession();

  // Everything here is client-supplied: check the title is one this profile may
  // watch, the episode really belongs to it, and the number is sane.
  const title = await getAccessibleTitle(profile, titleId, { isAdmin: session.role === "ADMIN" });
  if (!title) return;
  if (typeof progressSeconds !== "number" || !Number.isFinite(progressSeconds)) return;
  progressSeconds = Math.min(Math.max(Math.floor(progressSeconds), 0), 24 * 60 * 60);
  if (episodeId !== undefined) {
    const episode = await prisma.episode.findFirst({
      where: { id: String(episodeId), titleId: title.id },
      select: { id: true },
    });
    if (!episode) return;
  }

  // Called straight from the browser, so the arguments are untrusted: reject
  // anything that isn't a sane whole number of seconds (NaN, negatives, or
  // values past Postgres' Int range would otherwise throw or store junk).
  if (
    typeof titleId !== "string" ||
    !Number.isInteger(progressSeconds) ||
    progressSeconds < 0 ||
    progressSeconds > 2_000_000_000 ||
    (episodeId !== undefined && typeof episodeId !== "string")
  ) {
    return;
  }

  // The episode must belong to this title, or history would point at an
  // episode from a different show.
  if (episodeId) {
    const episode = await prisma.episode.findFirst({
      where: { id: episodeId, titleId },
      select: { id: true },
    });
    if (!episode) return;
  }

  await prisma.watchHistory.upsert({
    where: { profileId_titleId: { profileId: profile.id, titleId } },
    create: {
      profileId: profile.id,
      titleId,
      episodeId: episodeId ?? null,
      progressSeconds,
    },
    update: {
      episodeId: episodeId ?? null,
      progressSeconds,
    },
  });
}
