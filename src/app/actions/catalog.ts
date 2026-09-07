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
