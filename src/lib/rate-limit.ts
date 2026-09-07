import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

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

export async function checkAuthRateLimit(identifier: string) {
  // No Redis configured (e.g. local dev without Upstash env vars) — fail
  // open rather than block auth entirely.
  if (!authRatelimit) return { success: true as const };

  return authRatelimit.limit(identifier);
}
