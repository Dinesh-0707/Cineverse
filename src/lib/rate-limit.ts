import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import * as Sentry from "@sentry/nextjs";

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

// 5 attempts per 60s per identifier (IP, or IP+email for extra precision).
// Shared across login and signup — both are brute-force/spam surfaces.
const authRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "60 s"),
      prefix: "cineverse:auth",
    })
  : null;

let warnedUnconfigured = false;

// Failing open is fine for local dev and CI, but in production it means
// login/signup/password-reset have no brute-force protection at all — so
// say so loudly (server logs + Sentry), once per server instance. Gated on
// VERCEL_ENV like src/lib/admin-routing.ts, since NODE_ENV is "production"
// for preview builds and CI's `next start` too.
function warnIfUnconfiguredInProduction() {
  if (warnedUnconfigured || process.env.VERCEL_ENV !== "production") return;
  warnedUnconfigured = true;
  const message =
    "Auth rate limiting is DISABLED in production: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set. Login, signup and password reset have no brute-force protection.";
  console.error(message);
  Sentry.captureMessage(message, "error");
}

export async function checkAuthRateLimit(identifier: string) {
  // No Redis configured (e.g. local dev without Upstash env vars) — fail
  // open rather than block auth entirely.
  if (!authRatelimit) {
    warnIfUnconfiguredInProduction();
    return { success: true as const };
  }

  return authRatelimit.limit(identifier);
}
