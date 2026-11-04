import { test, expect, type Page } from "@playwright/test";
import { createTestUser, deleteUserByEmail, kidsTitleSlug, liveTheatreSlug, ticketCount, titleIdBySlug } from "./db";
import { isValidSeatLabel, seatLabels } from "../src/lib/seats";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

async function switchToKidsProfile(page: Page) {
  await page.goto("/profiles");
  await page.getByRole("button", { name: "J", exact: true }).click(); // the demo account's Kids profile
  await page.waitForURL(/\/browse/);
}

test.describe("a Kids profile is locked out on the server, not just hidden", () => {
  test("pages meant for the account holder send a child back to browse", async ({ page }) => {
    await switchToKidsProfile(page);
    for (const path of ["/account", "/plans", "/activate", "/browse/history", "/browse/tickets", "/theatre", "/browse/search", "/browse/wrapped"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/browse$/);
    }
  });

  test("a title outside Kids can't be opened or played by typing its address", async ({ page }) => {
    await switchToKidsProfile(page);
    for (const path of ["/title/crimson-horizon", "/watch/crimson-horizon"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "This page could not be found." }), path).toBeVisible();
    }
    // A Kids title still works.
    const slug = await kidsTitleSlug();
    await page.goto(`/title/${slug}`);
    await expect(page.getByRole("heading", { name: "This page could not be found." })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("an adult profile on the same account still reaches the adult pages", async ({ page }) => {
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Account", exact: true })).toBeVisible();
    await page.goto("/title/crimson-horizon");
    await expect(page.getByRole("heading", { name: "Crimson Horizon" })).toBeVisible();
  });
});

test.describe("values sent by the browser are not trusted", () => {
  test.use(SIGNED_OUT);

  test("an instant ticket can't be bought for a title that isn't a live Theatre release", async ({ browser }) => {
    const email = `e2e-tamper-${Date.now()}@example.com`;
    const password = "originalPass123";
    const userId = await createTestUser({ email, password, role: "USER" });
    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    try {
      await page.goto("/login");
      await page.getByPlaceholder("Email").fill(email);
      await page.getByPlaceholder("Password").fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await page.waitForURL(/\/profiles/);
      await page.getByRole("button", { name: "M", exact: true }).click();
      await page.waitForURL(/\/browse/);

      const slug = await liveTheatreSlug();
      await page.goto(`/theatre/${slug}/tickets`);
      const buy = page.getByRole("button", { name: "Buy Instant Ticket" });
      await expect(buy).toBeVisible();

      // Point the hidden title id at an ordinary (non-Theatre) title and submit.
      const otherId = await titleIdBySlug("crimson-horizon");
      await page.locator('input[name="titleId"]').evaluate((el, id) => ((el as HTMLInputElement).value = id), otherId);
      await buy.click();
      await page.waitForTimeout(2500);
      expect(await ticketCount(userId)).toBe(0);

      // The honest purchase for the real title still works.
      await page.goto(`/theatre/${slug}/tickets`);
      await page.getByRole("button", { name: "Buy Instant Ticket" }).click();
      await page.waitForURL(new RegExp(`/watch/${slug}`));
      expect(await ticketCount(userId)).toBe(1);
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });
});

test.describe("seat labels", () => {
  test("only seats that exist on the screen are valid", () => {
    expect(seatLabels(25)).toHaveLength(25);
    expect(isValidSeatLabel(25, "A1")).toBe(true);
    expect(isValidSeatLabel(25, "C5")).toBe(true);
    expect(isValidSeatLabel(25, "C6")).toBe(false); // row C has 5 seats on a 25-seat screen
    expect(isValidSeatLabel(25, "D1")).toBe(false);
    expect(isValidSeatLabel(25, "Z99")).toBe(false);
    expect(isValidSeatLabel(25, "A1; DROP TABLE")).toBe(false);
    expect(isValidSeatLabel(25, "")).toBe(false);
  });
});
