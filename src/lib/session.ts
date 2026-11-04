import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role, SubscriptionStatus } from "@/generated/prisma/client";
import { getMainHostname, isAdminSubdomainConfigured } from "@/lib/admin-routing";
import { SECURE_COOKIES, cookieName, expiredCookieOptions, sessionLifetimeSeconds } from "@/lib/cookie-policy";
import { revokeSession } from "@/lib/session-revocation";

// Read when first needed rather than at import, so a build without the
// secret still works, but a running server can never sign or accept a session
// with a missing or weak one.
function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

// A cookie set on the main domain is host-only by default — the browser
// will not send it to admin.<domain> (a different origin), so the admin
// subdomain would look permanently logged out. Scoping it to the shared
// parent domain (".example.com") makes it visible to both. Only set when
// the subdomain feature is actually configured, so a plain single-domain
// deployment keeps today's exact (host-only) cookie behavior.
const COOKIE_DOMAIN = isAdminSubdomainConfigured() ? `.${getMainHostname()}` : undefined;

export type SessionPayload = {
  userId: string;
  role: Role;
  subscriptionStatus: SubscriptionStatus;
  sessionVersion: number;
};

async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID()) // lets this one session be revoked at sign-out
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetimeSeconds(payload.role)}s`)
    .sign(getKey());
}

async function decrypt(session: string | undefined = "") {
  try {
    const { payload } = await jwtVerify(session, getKey(), {
      algorithms: ["HS256"],
    });
    return payload as SessionPayload & { exp: number; iat: number; jti?: string };
  } catch {
    return null;
  }
}

export async function createSession(payload: SessionPayload) {
  const expiresAt = new Date(Date.now() + sessionLifetimeSeconds(payload.role) * 1000);
  const session = await encrypt(payload);
  const cookieStore = await cookies();
  cookieStore.set(cookieName("session"), session, {
    httpOnly: true,
    secure: SECURE_COOKIES,
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
    domain: COOKIE_DOMAIN,
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get(cookieName("session"))?.value;
  if (!session) return null;
  return decrypt(session);
}

// Sign-out: end THIS session for good (not just in the browser) and clear the
// cookies. Anyone replaying the old token is refused by verifySession.
export async function endSession() {
  const current = await getSession();
  if (current?.jti) {
    await revokeSession(current.jti, current.exp - Math.floor(Date.now() / 1000));
  }
  await deleteSession();
}

export async function deleteSession() {
  const cookieStore = await cookies();
  // A cookie's domain (and path) must match exactly how it was set, or the
  // browser won't recognize it as the same cookie to delete — plain
  // cookieStore.delete("session") only clears a host-only cookie.
  // Expire (rather than cookieStore.delete) so the header carries the same
  // Secure attribute as the cookie did: see expiredCookieOptions.
  for (const name of ["session", "profileId"]) {
    cookieStore.set({ name: cookieName(name), ...expiredCookieOptions(COOKIE_DOMAIN) });
  }
}

export async function setProfileId(profileId: string) {
  const cookieStore = await cookies();
  cookieStore.set(cookieName("profileId"), profileId, {
    httpOnly: true,
    secure: SECURE_COOKIES,
    sameSite: "lax",
    path: "/",
    domain: COOKIE_DOMAIN,
    // Deliberately no maxAge/expires — this should live only for the current
    // browser session. The login itself is remembered for 30 days, but which
    // profile was active should not be: closing the browser and coming back
    // should land on "Who's watching?" again, not skip straight to a
    // previously chosen profile's home page.
  });
}

export async function getProfileId() {
  const cookieStore = await cookies();
  return cookieStore.get(cookieName("profileId"))?.value ?? null;
}

export async function clearProfileId() {
  const cookieStore = await cookies();
  cookieStore.set({ name: cookieName("profileId"), ...expiredCookieOptions(COOKIE_DOMAIN) });
}
