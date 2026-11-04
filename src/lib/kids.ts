import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getProfileId } from "@/lib/session";
import { verifySession } from "@/lib/dal";

// A Kids profile may only see titles in the "Kids" genre (the same rule that
// fills its browse page). Everything below enforces that on the SERVER, because
// hiding a link is not protection: anyone can type an address.

export const KIDS_GENRE = "Kids";

export function isKidsSafeTitle(title: { genres: { genre: { name: string } }[] }): boolean {
  return title.genres.some((g) => g.genre.name === KIDS_GENRE);
}

export async function titleIsKidsSafeById(titleId: string): Promise<boolean> {
  const n = await prisma.titleGenre.count({
    where: { titleId, genre: { name: KIDS_GENRE } },
  });
  return n > 0;
}

// Is the profile currently chosen in this browser a Kids profile? False when
// none is chosen yet (e.g. while still picking a plan). Always checked against
// the database and the signed-in account, never trusted from the cookie alone.
export const getActiveProfileIsKids = cache(async (): Promise<boolean> => {
  const profileId = await getProfileId();
  if (!profileId) return false;
  const session = await verifySession();
  const profile = await prisma.profile.findFirst({
    where: { id: profileId, userId: session.userId },
    select: { isKids: true },
  });
  return !!profile?.isKids;
});

// For pages and actions a child must never reach (account, plans, TV linking,
// payments, reviews): sends a Kids profile back to its own browse page.
export async function blockKidsProfile(to = "/browse") {
  if (await getActiveProfileIsKids()) redirect(to);
}
