import { test, expect } from "@playwright/test";
import { checkEnvironment } from "../src/lib/env";

const GOOD = {
  DATABASE_URL: "postgresql://u:p@h/db",
  SESSION_SECRET: "x".repeat(40),
  UPSTASH_REDIS_REST_URL: "https://u",
  UPSTASH_REDIS_REST_TOKEN: "t",
  RESEND_API_KEY: "re_x",
  BLOB_READ_WRITE_TOKEN: "b",
  SENTRY_DSN: "d",
  NEXT_PUBLIC_SENTRY_DSN: "d",
  NEXT_PUBLIC_SUPPORT_EMAIL: "s@example.com",
  ADMIN_2FA_REQUIRED: "true",
  ENCRYPTION_KEY: "k".repeat(40),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site",
  TURNSTILE_SECRET_KEY: "secret",
};

test.describe("environment check", () => {
  test("a complete environment has no errors or warnings", () => {
    expect(checkEnvironment(GOOD)).toEqual({ errors: [], warnings: [] });
  });

  test("a missing or weak session secret, or no database, is a hard error", () => {
    expect(checkEnvironment({ ...GOOD, SESSION_SECRET: undefined }).errors).toContain("SESSION_SECRET is not set.");
    expect(checkEnvironment({ ...GOOD, SESSION_SECRET: "short" }).errors[0]).toMatch(/too short/);
    expect(checkEnvironment({ ...GOOD, DATABASE_URL: "  " }).errors).toContain("DATABASE_URL is not set.");
  });

  test("missing optional services only warn, naming what is off", () => {
    const r = checkEnvironment({ DATABASE_URL: GOOD.DATABASE_URL, SESSION_SECRET: GOOD.SESSION_SECRET });
    expect(r.errors).toEqual([]);
    const text = r.warnings.join("\n");
    for (const needle of ["rate limits are OFF", "emails are not sent", "uploads", "not being tracked", "contact address", "ADMIN_2FA_REQUIRED", "ENCRYPTION_KEY missing", "no CAPTCHA"]) {
      expect(text).toContain(needle);
    }
  });

  test("a short ENCRYPTION_KEY is a hard error", () => {
    expect(checkEnvironment({ ...GOOD, ENCRYPTION_KEY: "short" }).errors[0]).toMatch(/ENCRYPTION_KEY is too short/);
  });

  test("a half-configured admin subdomain is flagged", () => {
    expect(checkEnvironment({ ...GOOD, ADMIN_HOSTNAME: "admin.example.com" }).warnings.join()).toMatch(/both ADMIN_HOSTNAME and MAIN_HOSTNAME/);
  });
});
