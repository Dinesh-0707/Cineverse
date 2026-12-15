import { test, expect, type Page } from "@playwright/test";
import { ProfileFormSchema } from "../src/lib/definitions";
import { appliedPromo, createPromo, createTestUser, deletePromo, deleteUserByEmail, promoRedemptions } from "./db";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };
const PASSWORD = "originalPass123";
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();

async function signInToPlans(page: Page, email: string) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/profiles/);
  await page.goto("/plans");
  // Let the page finish hydrating: React resets a hidden input's value when it
  // hydrates, which would wipe the code a test writes straight into the field.
  await page.waitForLoadState("networkidle");
}

async function subscribeWith(page: Page, code: string) {
  await page.getByPlaceholder("Have a promo code?").fill(code);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText(/^Applied /)).toBeVisible();
  await page.getByRole("button", { name: "Choose Mobile" }).click();
  await page.waitForURL(/\/profiles/);
}

test.describe("promo codes can't be abused from the form", () => {
  test.use(SIGNED_OUT);

  test("your own referral code, a second code, and re-submitting don't earn discounts", async ({ browser }) => {
    const code = `E2E-OWN-${stamp()}`;
    const other = `E2E-OTH-${stamp()}`;
    const email = `e2e-promo-${Date.now()}@example.com`;
    const userId = await createTestUser({ email, password: PASSWORD, role: "USER", status: "NONE" });
    await createPromo({ code, ownerUserId: userId });
    await createPromo({ code: other });
    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    try {
      await signInToPlans(page, email);

      // 1. Your own referral code is refused when you apply it, and subscribing
      //    with it still typed in gives nothing.
      await page.getByPlaceholder("Have a promo code?").fill(code);
      await page.getByRole("button", { name: "Apply" }).click();
      await expect(page.getByText("That code isn't valid or has expired.")).toBeVisible();
      await page.getByRole("button", { name: "Choose Mobile" }).click();
      await page.waitForURL(/\/profiles/);
      expect(await promoRedemptions(code)).toBe(0);
      expect(await appliedPromo(email)).toBeNull();

      // 2. A genuine code works once...
      await page.goto("/plans");
      await subscribeWith(page, other);
      expect(await promoRedemptions(other)).toBe(1);
      expect(await appliedPromo(email)).toBe(other);

      // 3. ...and submitting the form again doesn't use it up a second time.
      await page.goto("/plans");
      await subscribeWith(page, other);
      expect(await promoRedemptions(other)).toBe(1);
    } finally {
      await ctx.close();
      await deletePromo(code);
      await deletePromo(other);
      await deleteUserByEmail(email);
    }
  });

  test("a code with a limit of one can't be redeemed by two accounts", async ({ browser }) => {
    const code = `E2E-ONE-${stamp()}`;
    const emails = [`e2e-limit-a-${Date.now()}@example.com`, `e2e-limit-b-${Date.now()}@example.com`];
    await createPromo({ code, maxRedemptions: 1 });
    try {
      for (const email of emails) {
        await createTestUser({ email, password: PASSWORD, role: "USER", status: "NONE" });
        const ctx = await browser.newContext(SIGNED_OUT);
        const page = await ctx.newPage();
        await signInToPlans(page, email);
        // Skip the Apply button (the second person would be told the code is used up)
        // and write the code straight into the hidden field, as someone tampering would.
        await page.locator('input[name="promoCode"]').first().evaluate((el, c) => ((el as HTMLInputElement).value = c), code);
        await page.getByRole("button", { name: "Choose Mobile" }).click();
        await page.waitForURL(/\/profiles/);
        await ctx.close();
      }
      expect(await promoRedemptions(code)).toBe(1);
      const applied = [await appliedPromo(emails[0]), await appliedPromo(emails[1])];
      expect(applied.filter((c) => c === code)).toHaveLength(1);
    } finally {
      await deletePromo(code);
      for (const email of emails) await deleteUserByEmail(email);
    }
  });
});

test.describe("profile values are checked", () => {
  test("only the offered avatar colours are accepted", () => {
    const base = { name: "Sam", isKids: false };
    expect(ProfileFormSchema.safeParse({ ...base, avatarColor: "#e8b923" }).success).toBe(true);
    expect(ProfileFormSchema.safeParse({ ...base, avatarColor: "#7c3aed" }).success).toBe(false); // not one of ours
    expect(ProfileFormSchema.safeParse({ ...base, avatarColor: "red; background:url(x)" }).success).toBe(false);
    expect(ProfileFormSchema.safeParse({ ...base, avatarColor: "" }).success).toBe(false);
  });
});
