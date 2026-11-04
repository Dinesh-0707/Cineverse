// Startup check of the environment variables the app depends on. Pure (takes
// the environment as an argument) so it can be tested without touching the
// real one.

type Env = Record<string, string | undefined>;

export type EnvReport = { errors: string[]; warnings: string[] };

const MIN_SECRET_LENGTH = 32;

export function checkEnvironment(env: Env): EnvReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const has = (name: string) => !!env[name]?.trim();

  // Without these the app cannot run safely at all.
  if (!has("DATABASE_URL")) errors.push("DATABASE_URL is not set.");
  if (!has("SESSION_SECRET")) {
    errors.push("SESSION_SECRET is not set.");
  } else if (env.SESSION_SECRET!.length < MIN_SECRET_LENGTH) {
    errors.push(`SESSION_SECRET is too short (use at least ${MIN_SECRET_LENGTH} random characters).`);
  }

  // The app runs without these, but a feature is silently off.
  if (!has("UPSTASH_REDIS_REST_URL") || !has("UPSTASH_REDIS_REST_TOKEN")) {
    warnings.push("UPSTASH_REDIS_REST_URL / _TOKEN missing: sign-in and other rate limits are OFF, and signing out cannot revoke a copied session across servers.");
  }
  if (!has("RESEND_API_KEY")) {
    warnings.push("RESEND_API_KEY missing: password reset and account emails are not sent.");
  }
  if (!has("BLOB_READ_WRITE_TOKEN")) {
    warnings.push("BLOB_READ_WRITE_TOKEN missing: admin uploads cannot be stored on Vercel.");
  }
  if (!has("SENTRY_DSN") || !has("NEXT_PUBLIC_SENTRY_DSN")) {
    warnings.push("SENTRY_DSN / NEXT_PUBLIC_SENTRY_DSN missing: errors are not being tracked.");
  }
  if (!has("NEXT_PUBLIC_TURNSTILE_SITE_KEY") || !has("TURNSTILE_SECRET_KEY")) {
    warnings.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY missing: no CAPTCHA on sign-up, sign-in or password reset.");
  }
  if (!has("NEXT_PUBLIC_SUPPORT_EMAIL")) {
    warnings.push("NEXT_PUBLIC_SUPPORT_EMAIL missing: legal pages show no contact address.");
  }
  if (has("ADMIN_HOSTNAME") !== has("MAIN_HOSTNAME")) {
    warnings.push("Set both ADMIN_HOSTNAME and MAIN_HOSTNAME, or neither (admin subdomain is half-configured).");
  }
  if (!has("ENCRYPTION_KEY")) {
    warnings.push("ENCRYPTION_KEY missing: 2FA secrets are encrypted with a key derived from SESSION_SECRET instead.");
  } else if (env.ENCRYPTION_KEY!.length < MIN_SECRET_LENGTH) {
    errors.push(`ENCRYPTION_KEY is too short (use at least ${MIN_SECRET_LENGTH} random characters).`);
  }
  if (env.ADMIN_2FA_REQUIRED !== "true") {
    warnings.push("ADMIN_2FA_REQUIRED is not \"true\": administrators can sign in without two-factor.");
  }
  if (env.ADMIN_SUBDOMAIN_BYPASS === "true" && env.VERCEL_ENV === "production") {
    warnings.push("ADMIN_SUBDOMAIN_BYPASS is true in production; it is ignored there, remove it.");
  }

  return { errors, warnings };
}
