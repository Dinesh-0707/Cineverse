import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession, getProfileId } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isAdminTwoFactorRequired } from "@/lib/two-factor";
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
    select: { sessionVersion: true, role: true, subscriptionStatus: true, twoFactorEnabledAt: true },
  });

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

  // The cookie's role and subscription status were true when it was issued.
  // Trust the database instead, so a demoted admin or a suspended account
  // loses access immediately rather than when the cookie finally expires.
  return {
    ...session,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    twoFactorEnabled: !!user.twoFactorEnabledAt,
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

// Admin, but without insisting on 2FA: used only by the layout and the
// Security page itself, so an admin who still has to enrol can reach the page
// that lets them do it.
export async function requireAdminAllowingSetup() {
  const session = await verifySession();
  if (session.role !== "ADMIN") {
    redirect("/browse");
  }
  return session;
}

// Every admin page, action and API route. When ADMIN_2FA_REQUIRED=true an
// admin without 2FA is sent to set it up instead of getting any access.
export async function requireAdmin() {
  const session = await requireAdminAllowingSetup();
  if (isAdminTwoFactorRequired() && !session.twoFactorEnabled) {
    redirect("/admin/security");
  }
  return session;
}
