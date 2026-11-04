"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile } from "@/lib/dal";
import { getSearchSuggestions } from "@/lib/catalog";

export async function fetchSearchSuggestions(query: string) {
  return getSearchSuggestions(query);
}

export async function toggleMyList(titleId: string) {
  const profile = await getCurrentProfile();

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
