import { Redis } from "@upstash/redis";

// One Redis client for rate limits, attempt counters and the session denylist.
// Redis is protection, not a dependency: every caller already lets the request
// through (or falls back to memory) when a call fails. The client's default is
// to retry network errors with backoff, so an unreachable database made each
// call hang for ~4s and a sign-in (four calls) take ~18s. Fail fast instead.
const REDIS_TIMEOUT_MS = 1500;

export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
        retry: false,
        signal: () => AbortSignal.timeout(REDIS_TIMEOUT_MS),
      })
    : null;
