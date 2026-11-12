import "server-only";
import { Redis } from "@upstash/redis";
import { reportError } from "@/lib/monitoring";

// Signing out has to do more than delete the cookie: anyone who copied it
// (malware, a shared computer) could otherwise keep using it until it expires.
// Every session token carries a random id (jti); signing out records it here
// for as long as the token would have lived, and verifySession refuses it.
//
// Stored in Upstash Redis when configured (shared across serverless
// instances). Without Redis it falls back to this process's memory, which is
// enough for local development and tests but NOT for production on Vercel, so
// the startup check warns when Upstash is missing.

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

const memory = new Map<string, number>(); // jti -> expiry (ms)
const key = (jti: string) => `cineverse:revoked:${jti}`;

export async function revokeSession(jti: string, ttlSeconds: number): Promise<void> {
  const ttl = Math.max(1, Math.ceil(ttlSeconds));
  if (!redis) {
    memory.set(jti, Date.now() + ttl * 1000);
    return;
  }
  try {
    await redis.set(key(jti), 1, { ex: ttl });
  } catch (err) {
    // Signing out must never fail; the cookie is still deleted either way.
    reportError(err, { flow: "session.revoke" });
  }
}

export async function isSessionRevoked(jti: string): Promise<boolean> {
  if (!redis) {
    const until = memory.get(jti);
    if (until === undefined) return false;
    if (until < Date.now()) {
      memory.delete(jti);
      return false;
    }
    return true;
  }
  try {
    return (await redis.exists(key(jti))) === 1;
  } catch (err) {
    // A Redis outage must not lock everyone out.
    reportError(err, { flow: "session.revoked-check" });
    return false;
  }
}
