import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: {
    // Runs against the production build (CI builds it in an earlier step,
    // reused here) so E2E exercises the same code path that's actually
    // deployed, rather than dev-mode-only behavior.
    //
    // Upstash secrets are deliberately not forwarded here, so the auth rate
    // limiter fails open during the run — a suite that logs in/out repeatedly
    // would otherwise trip it and fail for reasons unrelated to the app.
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    // Blank, not absent: Next would otherwise fill them in from .env.local, so a
    // local run would hit the real limiter (signup is capped per hour) and fail
    // for reasons unrelated to the app.
    env: {
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      // Scripted tests fill forms instantly; the "too fast" check would refuse them.
      BOT_MIN_FILL_MS: "0",
      // Never run the CAPTCHA in tests.
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
    },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "auth",
      testMatch: /auth\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "user",
      testMatch: /(?<!auth|admin)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" },
    },
    {
      name: "admin",
      testMatch: /admin\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/admin.json" },
    },
  ],
});
