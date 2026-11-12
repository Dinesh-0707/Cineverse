import "server-only";
import { prisma } from "@/lib/prisma";
import { isKidsSafeTitle } from "@/lib/kids";

// Server-side gate for any action that takes a title id from the browser. An id
// is just a string anyone can send, so every use has to be checked: does it
// exist, is it live (published and released), and may THIS profile see it?
// Returns the title, or null when any answer is no.
export async function getAccessibleTitle(
  profile: { isKids: boolean },
  titleId: unknown,
  options: { isAdmin?: boolean } = {}
) {
  if (typeof titleId !== "string" || titleId.length === 0 || titleId.length > 40) return null;

  const title = await prisma.title.findUnique({
    where: { id: titleId },
    include: { genres: { include: { genre: true } } },
  });
  if (!title) return null;

  const live = title.status === "PUBLISHED" && title.releaseAt.getTime() <= Date.now();
  if (!live && !options.isAdmin) return null;
  if (profile.isKids && !isKidsSafeTitle(title)) return null;
  return title;
}
