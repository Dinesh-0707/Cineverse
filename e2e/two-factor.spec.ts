import { test, expect, type Page } from "@playwright/test";
import { codeForStep, stepAt } from "../src/lib/totp";
import { createTestUser, deleteUserByEmail, twoFactorState } from "./db";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };
const PASSWORD = "adminPass12345";

// Sign-out lives in the admin top bar, so go somewhere that has one first
// (the profile picker, where a fresh sign-in lands, has no sign-out button).
async function signOut(page: Page) {
  await page.goto("/admin/security");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await page.waitForURL((u) => u.pathname === "/");
}

// Signs in, waiting out the (deliberate) sign-in rate limit if a fast test run
// trips it, rather than failing for a reason unrelated to what is tested.
async function signIn(page: Page, email: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto("/login");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign In" }).click();
    const tooMany = page.getByText("Too many attempts");
    const moved = page.waitForURL((u) => u.pathname !== "/login", { timeout: 20_000 }).then(() => "ok");
    const blocked = tooMany.waitFor({ timeout: 20_000 }).then(() => "limited");
    if ((await Promise.race([moved, blocked])) === "ok") return;
    await page.waitForTimeout(30_000);
  }
  throw new Error("Could not sign in: still rate limited.");
}

test.describe("admin two-factor sign-in", () => {
  test.use(SIGNED_OUT);

  test("set up, sign in with a code, replay refused, backup codes work once, turn off", async ({ browser }) => {
    test.setTimeout(240_000);
    const email = `e2e-2fa-${Date.now()}@example.com`;
    await createTestUser({ email, password: PASSWORD, role: "ADMIN" });

    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    page.on("dialog", (d) => d.accept());

    try {
      // --- set up -----------------------------------------------------------
      await signIn(page, email);
      await page.waitForURL(/\/profiles/);
      await page.goto("/admin/security");
      await expect(page.getByText("Two-factor sign-in is", { exact: false }).first()).toBeVisible();
      await page.getByRole("button", { name: "Set up two-factor sign-in" }).click();

      await expect(page.getByAltText("QR code for your authenticator app")).toBeVisible();
      const secret = (await page.locator("code").first().innerText()).trim();
      expect(secret).toMatch(/^[A-Z2-7]{32}$/);

      // A wrong code does not turn it on.
      await page.getByLabel("6-digit code").fill("000000");
      await page.getByRole("button", { name: "Turn on" }).click();
      await expect(page.getByText("That code isn't right")).toBeVisible();
      expect((await twoFactorState(email))?.enabled).toBe(false);

      // The real code does, and backup codes appear once.
      const setupStep = stepAt(Date.now());
      await page.getByLabel("6-digit code").fill(codeForStep(secret, setupStep));
      await page.getByRole("button", { name: "Turn on" }).click();
      await expect(page.getByText("Two-factor sign-in is now on.")).toBeVisible();
      const codes = (await page.getByTestId("backup-codes").locator("li").allInnerTexts()).map((t) => t.trim());
      expect(codes).toHaveLength(8);
      expect(codes[0]).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
      expect((await twoFactorState(email))?.enabled).toBe(true);
      // The secret is not stored in the clear.
      expect((await twoFactorState(email))?.secret).not.toContain(secret);

      // --- signing in now needs the code -------------------------------------
      await signOut(page);
      await signIn(page, email);
      await page.waitForURL(/\/login\/verify/);
      await expect(page.getByRole("heading", { name: "Two-step verification" })).toBeVisible();

      // No session yet: the admin area is still locked.
      await page.goto("/admin/genres");
      await expect(page).toHaveURL(/\/login/);
      // (the password step is remembered for five minutes, so go straight back)
      await page.goto("/login/verify");

      // The code used during setup can't be used again (replay).
      await page.getByLabel("6-digit code").fill(codeForStep(secret, setupStep));
      await page.getByRole("button", { name: "Verify" }).click();
      await expect(page.getByText("That code isn't right")).toBeVisible();

      // The next valid code gets in.
      await page.getByLabel("6-digit code").fill(codeForStep(secret, setupStep + 1));
      await page.getByRole("button", { name: "Verify" }).click();
      await page.waitForURL(/\/profiles/);
      await page.goto("/admin/genres");
      await expect(page.getByRole("heading", { name: "Genres" })).toBeVisible();

      // --- a backup code works once ------------------------------------------
      await signOut(page);
      await signIn(page, email);
      await page.waitForURL(/\/login\/verify/);
      await page.getByRole("button", { name: "Use a backup code instead" }).click();
      await page.getByLabel("Backup code").fill(codes[0]);
      await page.getByRole("button", { name: "Verify" }).click();
      await page.waitForURL(/\/profiles/);

      await signOut(page);
      await signIn(page, email);
      await page.waitForURL(/\/login\/verify/);
      await page.getByRole("button", { name: "Use a backup code instead" }).click();
      await page.getByLabel("Backup code").fill(codes[0]);
      await page.getByRole("button", { name: "Verify" }).click();
      await expect(page.getByText("That code isn't right")).toBeVisible();

      // --- turn it off (a second backup code stands in for a fresh code) ----
      await page.getByLabel("Backup code").fill(codes[1]);
      await page.getByRole("button", { name: "Verify" }).click();
      await page.waitForURL(/\/profiles/);
      await page.goto("/admin/security");
      await page.getByRole("button", { name: "Turn off" }).click();
      await page.getByLabel("Your password").fill("definitely-wrong");
      await page.getByLabel("Current code").fill(codes[2]);
      await page.getByRole("button", { name: "Turn off two-factor sign-in" }).click();
      await expect(page.getByText("That password is incorrect.")).toBeVisible();
      expect((await twoFactorState(email))?.enabled).toBe(true);

      await page.getByLabel("Your password").fill(PASSWORD);
      await page.getByLabel("Current code").fill(codes[2]);
      await page.getByRole("button", { name: "Turn off two-factor sign-in" }).click();
      await expect(page.getByText("Two-factor sign-in is now off.")).toBeVisible();
      expect((await twoFactorState(email))?.enabled).toBe(false);
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });

  test("the code page is not reachable without a correct password first", async ({ page }) => {
    await page.goto("/login/verify");
    await expect(page).toHaveURL(/\/login$/);
  });
});
