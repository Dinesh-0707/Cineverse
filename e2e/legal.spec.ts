import { test, expect } from "@playwright/test";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

test.describe("legal pages", () => {
  test.use(SIGNED_OUT);

  test("the privacy policy is public, specific, and not marked as a template", async ({ page }) => {
    const res = await page.goto("/privacy");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();

    // Says what the app really does.
    for (const topic of ["What we collect", "Cookies and similar storage", "Who we share it with", "How long we keep it", "Your choices and rights"]) {
      await expect(page.getByRole("heading", { name: new RegExp(topic) })).toBeVisible();
    }
    for (const provider of ["Vercel", "Neon", "Upstash", "Resend", "Sentry"]) {
      await expect(page.getByText(new RegExp(`^${provider}:`))).toBeVisible();
    }

    // No leftover draft notice, and the date is fixed (not today's date).
    await expect(page.getByText(/template starting point/i)).toHaveCount(0);
    await expect(page.getByText(/Last updated: \d{1,2} [A-Z][a-z]+ \d{4}/)).toBeVisible();
  });

  test("the terms page has the same fixes and links to the privacy policy", async ({ page }) => {
    await page.goto("/terms");
    await expect(page.getByRole("heading", { level: 1, name: "Terms of Service" })).toBeVisible();
    await expect(page.getByText(/template starting point/i)).toHaveCount(0);
    await expect(page.getByText(/Last updated: \d{1,2} [A-Z][a-z]+ \d{4}/)).toBeVisible();
    for (const topic of ["Who can use Cineverse", "Subscriptions", "Cineverse Theatre", "Using the service", "Suspension and ending your account"]) {
      await expect(page.getByRole("heading", { name: new RegExp(topic) })).toBeVisible();
    }
    await page.getByRole("navigation", { name: "Legal pages" }).getByRole("link", { name: "Privacy Policy" }).click();
    await expect(page).toHaveURL(/\/privacy$/);
  });

  test("signup links to both policies", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    await expect(page.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
  });
});

test("the cancellation promise in the terms matches what the app does", async ({ browser }) => {
  // The terms say cancelling ends access straight away. Prove the product does
  // exactly that, with a throwaway account, so the two can't drift apart.
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());

  await page.goto("/terms");
  await expect(page.getByText(/Cancelling ends your access to the service straight away/)).toBeVisible();

  await page.goto("/signup");
  await page.getByPlaceholder("Full name").fill("Cancel Promise Test");
  await page.getByPlaceholder("Email").fill(`e2e-cancel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Password").fill("originalPass123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL(/\/profiles/);
  await page.goto("/plans");
  await page.getByRole("button", { name: "Choose Mobile" }).click();
  await page.waitForURL(/\/profiles/);
  await page.getByRole("button", { name: /Add Profile/ }).click();
  await page.getByPlaceholder("Profile name").fill("Tester");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("button", { name: "T", exact: true }).click();
  await page.waitForURL(/\/browse/);

  await page.goto("/account");
  await page.getByRole("button", { name: "Cancel Membership" }).click();
  await expect(page.getByRole("button", { name: "Reactivate" })).toBeVisible();

  // Browsing still works, but watching asks for a plan again.
  await page.goto("/browse");
  await expect(page).toHaveURL(/\/browse/);
  await page.goto("/watch/anything");
  await expect(page).toHaveURL(/\/plans/);
  await ctx.close();
});
