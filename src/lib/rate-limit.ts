import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { reportError } from "@/lib/monitoring";

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

if (!redis && process.env.VERCEL_ENV === "production") {
  console.error("Rate limiting is OFF in production: UPSTASH_REDIS_REST_URL/TOKEN are not set.");
}

function limiter(prefix: string, tokens: number, window: `${number} ${"s" | "m" | "h"}`) {
  return redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(tokens, window),
        prefix: `cineverse:${prefix}`,
      })
    : null;
}

// Sensitive per-IP actions (login, signup, reset, device pairing): 5 a minute.
const authRatelimit = limiter("auth", 5, "60 s");
// Per-account guards, so a password can't be guessed by spreading attempts
// across many IPs: a short burst limit plus a longer ceiling.
const accountBurst = limiter("account-burst", 5, "60 s");
const accountLong = limiter("account-long", 15, "15 m");
// Mass sign-ups from one address.
const signupHourly = limiter("signup-hourly", 20, "1 h");
// Anonymous endpoints that hit the database (search suggestions, promo
// check) and the TV pairing poll, which legitimately fires every ~3 seconds.
const publicRatelimit = limiter("public", 60, "60 s");
const pollRatelimit = limiter("poll", 120, "60 s");

type Outcome = { success: boolean };

// Limits are protection, not a dependency: if Redis is unconfigured or
// briefly down, let the request through (and report it) rather than taking
// login and every other action down with it.
async function check(rl: Ratelimit | null, identifier: string): Promise<Outcome> {
  if (!rl) return { success: true };
  try {
    return await rl.limit(identifier);
  } catch (err) {
    reportError(err, { flow: "rate-limit" });
    return { success: true };
  }
}

export function checkAuthRateLimit(identifier: string) {
  return check(authRatelimit, identifier);
}

export async function checkAccountRateLimit(email: string): Promise<Outcome> {
  const id = email.toLowerCase();
  const [burst, long] = await Promise.all([
    check(accountBurst, `login:${id}`),
    check(accountLong, `login:${id}`),
  ]);
  return { success: burst.success && long.success };
}

export function checkSignupHourlyRateLimit(ip: string) {
  return check(signupHourly, ip);
}

export function checkPublicRateLimit(identifier: string) {
  return check(publicRatelimit, identifier);
}

export function checkPollRateLimit(identifier: string) {
  return check(pollRatelimit, identifier);
}
