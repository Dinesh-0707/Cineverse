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
    // Deliberately `next dev`, not a production build: production mode hides
    // real server error messages/stacks behind an opaque digest hash, which
    // makes any server-side failure during E2E runs impossible to diagnose
    // from CI logs. The production build itself is already verified by its
    // own separate CI step — this only needs to exercise the same app code.
    //
    // Upstash secrets are deliberately not forwarded here, so the auth rate
    // limiter fails open during the run — a suite that logs in/out repeatedly
    // would otherwise trip it and fail for reasons unrelated to the app.
    command: "npm run dev",
    url: "http://localhost:3000",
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
