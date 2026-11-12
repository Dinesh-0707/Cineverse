import "server-only";
import { Redis } from "@upstash/redis";
import { reportError } from "@/lib/monitoring";

// Counts events per key over a window (here: failed sign-ins per address), so
// the app can ask for a CAPTCHA only after someone has failed a few times.
// Redis when configured (shared by all servers), otherwise in this process.
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
    : null;

const memory = new Map<string, { count: number; until: number }>();
const k = (key: string) => `cineverse:attempts:${key}`;

export async function bumpAttempts(key: string, windowSeconds: number): Promise<number> {
  if (!redis) {
    const now = Date.now();
    const cur = memory.get(key);
    const next = !cur || cur.until < now ? { count: 1, until: now + windowSeconds * 1000 } : { ...cur, count: cur.count + 1 };
    memory.set(key, next);
    return next.count;
  }
  try {
    const n = await redis.incr(k(key));
    if (n === 1) await redis.expire(k(key), windowSeconds);
    return n;
  } catch (err) {
    reportError(err, { flow: "attempts.bump" });
    return 0;
  }
}

export async function getAttempts(key: string): Promise<number> {
  if (!redis) {
    const cur = memory.get(key);
    return cur && cur.until >= Date.now() ? cur.count : 0;
  }
  try {
    return Number((await redis.get(k(key))) ?? 0);
  } catch (err) {
    reportError(err, { flow: "attempts.get" });
    return 0;
  }
}

export async function clearAttempts(key: string): Promise<void> {
  if (!redis) {
    memory.delete(key);
    return;
  }
  try {
    await redis.del(k(key));
  } catch (err) {
    reportError(err, { flow: "attempts.clear" });
  }
}
