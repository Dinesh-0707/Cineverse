import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession, getProfileId } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const verifySession = cache(async () => {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }
  return session;
});

export const getCurrentUser = cache(async () => {
  const session = await verifySession();
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      subscriptionStatus: true,
      subscriptionPlan: true,
      profiles: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!user) {
    // Session cookie is well-formed but the user is gone (e.g. deleted).
    // Route through /session-error to clear the stale cookie instead of
    // redirecting straight to /login, which proxy.ts would otherwise bounce
    // right back to a protected route using the same dead session.
    redirect("/session-error");
  }
  return user;
});

export const getCurrentProfile = cache(async () => {
  const user = await getCurrentUser();
  const profileId = await getProfileId();
  const profile = user.profiles.find((p) => p.id === profileId);
  if (!profile) {
    redirect("/profiles");
  }
  return profile;
});

export async function requireAdmin() {
  const session = await verifySession();
  if (session.role !== "ADMIN") {
    redirect("/browse");
  }
  return session;
}
