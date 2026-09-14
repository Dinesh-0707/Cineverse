import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role, SubscriptionStatus } from "@/generated/prisma/client";

const secretKey = process.env.SESSION_SECRET!;
const encodedKey = new TextEncoder().encode(secretKey);

export type SessionPayload = {
  userId: string;
  role: Role;
  subscriptionStatus: SubscriptionStatus;
  sessionVersion: number;
};

async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(encodedKey);
}

async function decrypt(session: string | undefined = "") {
  try {
    const { payload } = await jwtVerify(session, encodedKey, {
      algorithms: ["HS256"],
    });
    return payload as SessionPayload & { exp: number; iat: number };
  } catch {
    return null;
  }
}

export async function createSession(payload: SessionPayload) {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const session = await encrypt(payload);
  const cookieStore = await cookies();
  cookieStore.set("session", session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;
  return decrypt(session);
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  cookieStore.delete("profileId");
}

export async function setProfileId(profileId: string) {
  const cookieStore = await cookies();
  cookieStore.set("profileId", profileId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Deliberately no maxAge/expires — this should live only for the current
    // browser session. The login itself is remembered for 30 days, but which
    // profile was active should not be: closing the browser and coming back
    // should land on "Who's watching?" again, not skip straight to a
    // previously chosen profile's home page.
  });
}

export async function getProfileId() {
  const cookieStore = await cookies();
  return cookieStore.get("profileId")?.value ?? null;
}

export async function clearProfileId() {
  const cookieStore = await cookies();
  cookieStore.delete("profileId");
}
