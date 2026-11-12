import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession, getProfileId } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isSessionRevoked } from "@/lib/session-revocation";

export const verifySession = cache(async () => {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }

  // Signed out earlier (the cookie was copied before then): refuse it.
  if (session.jti && (await isSessionRevoked(session.jti))) {
    redirect("/session-error");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { sessionVersion: true, role: true, subscriptionStatus: true, suspended: true },
  });

  // The JWT's role/subscription claims are a snapshot from when it was
  // issued, and requireAdmin()/proxy.ts trust them. If either has since
  // changed in the database (e.g. an admin demoted/promoted this user) the
  // token is stale — treat it as revoked so the next sign-in issues one
  // with the current values. The
  // app's own flows that change these (subscribe/cancel/reactivate) re-issue
  // the cookie in the same request, so they never trip this.
  if (
    user &&
    (user.role !== session.role || user.subscriptionStatus !== session.subscriptionStatus)
  ) {
    redirect("/session-error");
  }

  // A missing user (deleted) or a sessionVersion that no longer matches the
  // token's claim (password changed, forgot-password reset completed, or an
  // admin forced this session out) both mean the same thing: this JWT no
  // longer represents a valid session, even though its signature still
  // verifies fine. Route through /session-error (not redirect("/login")
  // directly) so the stale cookie is cleared first — otherwise proxy.ts
  // would see a still-well-formed JWT and immediately bounce the visitor
  // from /login right back into the app using the same revoked session.
  if (!user || user.sessionVersion !== session.sessionVersion) {
    redirect("/session-error");
  }

  // Suspended by an admin — no access at all until it's lifted. Login and
  // TV pairing refuse to issue new sessions too (see actions/auth.ts and
  // api/device/poll).
  if (user.suspended) {
    redirect("/session-error");
  }

  // Trust the database over the cookie's snapshot of role/subscription.
  return {
    ...session,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
  };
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

// Every admin page, action and API route.
export async function requireAdmin() {
  const session = await verifySession();
  if (session.role !== "ADMIN") {
    redirect("/browse");
  }
  return session;
}
