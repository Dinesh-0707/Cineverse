import { test, expect } from "@playwright/test";
import { hashCode } from "../src/lib/field-crypto";
import { findUserIdByEmail, setLatestResetTokenHash } from "./db";

// Fresh, unauthenticated context for every test in this file — unlike most
// specs in this project, these deliberately create and invalidate real
// sessions, so they must never touch the demo/admin storageState files that
// every other spec reuses (revoking one of those would break unrelated
// tests running later in the same project).
test.use({ storageState: { cookies: [], origins: [] } });

test("a valid session keeps working when nothing has changed", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill("demo@cineverse.com");
  await page.getByPlaceholder("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/profiles|\/browse/);

  // Same cookie, a second protected navigation should still succeed.
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/plans/);
});

test("an old session is rejected after the user resets their password", async ({ page }) => {
  const email = `e2e-revoke-${Date.now()}@example.com`;

  // A disposable account, never the shared demo/admin ones whose sessions
  // other specs depend on.
  await page.goto("/signup");
  await page.getByPlaceholder("Full name").fill("Session Revoke Test");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill("originalPass123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL(/\/profiles/);

  // The session from signup works on a protected route before the reset.
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/plans/);

  await page.goto("/forgot-password");
  await page.evaluate(() => {
    document.querySelector("form")?.setAttribute("novalidate", "true");
  });
  await page.getByPlaceholder("Email").fill(email);
  await page.getByRole("button", { name: "Send Code" }).click();
  await expect(page.getByPlaceholder("6-digit code")).toBeVisible({ timeout: 15000 });

  // Resend is sandboxed to the developer's own inbox in this environment,
  // so there's no real code to receive here. requestPasswordReset already
  // created a real token above (the UI wouldn't have advanced otherwise) —
  // overwrite its hash with one this test knows, so the actual
  // resetPassword server action can be exercised end to end.
  const otp = "123456";
  const otpHash = hashCode(otp, "reset-code");
  const userId = await findUserIdByEmail(email);
  await setLatestResetTokenHash(userId, otpHash);

  await page.getByPlaceholder("6-digit code").fill(otp);
  await page.getByPlaceholder("New password").fill("brandNewPass456");
  await page.getByRole("button", { name: "Reset Password" }).click();
  await expect(page.getByText("Password reset")).toBeVisible();

  // The signup session's cookie is unchanged, but its sessionVersion claim
  // is now stale — the reset bumped the stored version, so the same
  // cookie must no longer grant access.
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/login/);
});

test("admin force-logout invalidates the target user's session", async ({ page, browser }) => {
  const email = `e2e-forcelogout-${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.getByPlaceholder("Full name").fill("Force Logout Test");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill("originalPass123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL(/\/profiles/);
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/plans/);

  // A separate browser context logged in as admin — must not reuse or
  // mutate the shared e2e/.auth/admin.json session.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto("/login");
  await adminPage.getByPlaceholder("Email").fill("admin@cineverse.com");
  await adminPage.getByPlaceholder("Password").fill("admin1234");
  await adminPage.getByRole("button", { name: "Sign In" }).click();
  await adminPage.waitForURL(/\/profiles|\/browse/);

  await adminPage.goto(`/admin/users?q=${encodeURIComponent(email)}`);
  await adminPage.getByRole("link", { name: "Open" }).click();
  await expect(adminPage.getByRole("heading", { name: "Force Logout Test" })).toBeVisible();

  // Force Logout is confirm()-gated (see ConfirmForm) — Playwright
  // auto-dismisses native dialogs unless a handler is registered, which
  // would silently cancel the submission and hang this test.
  adminPage.on("dialog", (dialog) => dialog.accept());

  // The page's own text doesn't change after this mutation, so wait for the
  // actual round-trip instead of an assertion that would pass either way.
  await Promise.all([
    adminPage.waitForResponse(
      (res) => res.url().includes("/admin/users") && res.request().method() === "POST"
    ),
    adminPage.getByRole("button", { name: "Force logout everywhere" }).click(),
  ]);
  await adminContext.close();

  // The target user's original session must now be rejected.
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/login/);
});

test("a suspended user is signed out and can't sign back in until the suspension is lifted", async ({
  page,
  browser,
}) => {
  const email = `e2e-suspend-${Date.now()}@example.com`;
  const password = "originalPass123";

  await page.goto("/signup");
  await page.getByPlaceholder("Full name").fill("Suspend Test");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL(/\/profiles/);

  // A separate admin context — never the shared e2e/.auth/admin.json one.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto("/login");
  await adminPage.getByPlaceholder("Email").fill("admin@cineverse.com");
  await adminPage.getByPlaceholder("Password").fill("admin1234");
  await adminPage.getByRole("button", { name: "Sign In" }).click();
  await adminPage.waitForURL(/\/profiles|\/browse/);
  adminPage.on("dialog", (dialog) => dialog.accept());

  const openUser = async () => {
    await adminPage.goto(`/admin/users?q=${encodeURIComponent(email)}`);
    await adminPage.getByRole("link", { name: "Open" }).click();
    await expect(adminPage.getByRole("heading", { name: "Suspend Test" })).toBeVisible();
  };

  await openUser();
  await adminPage.getByRole("button", { name: "Suspend account" }).click();
  await expect(adminPage.getByRole("button", { name: "Lift suspension" })).toBeVisible();

  // The existing session is rejected…
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/login/);

  // …and signing in again is refused, even with the right password.
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByText("This account has been suspended")).toBeVisible();

  // Lifting it lets them back in.
  await openUser();
  await adminPage.getByRole("button", { name: "Lift suspension" }).click();
  await expect(adminPage.getByRole("button", { name: "Suspend account" })).toBeVisible();
  await adminContext.close();

  // Re-enter both fields: React resets a form after its action runs.
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/profiles/);
});
