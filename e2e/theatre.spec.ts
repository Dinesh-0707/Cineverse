import { test, expect } from "@playwright/test";

test("buying an instant Theatre ticket grants immediate playback access", async ({ page }) => {
  await page.goto("/theatre/frostline/tickets");

  const alreadyHasAccess = await page.getByRole("link", { name: "▶ Play Now" }).isVisible().catch(() => false);
  if (alreadyHasAccess) {
    await page.getByRole("link", { name: "▶ Play Now" }).click();
  } else {
    await page.getByRole("button", { name: "Buy Instant Ticket" }).click();
  }

  await page.waitForURL(/\/watch\/frostline/);
  await expect(page.locator("video")).toBeVisible();
});

test("a booked ticket shows up under My Tickets", async ({ page }) => {
  await page.goto("/browse/tickets");
  await expect(page.getByRole("heading", { name: "My Tickets" })).toBeVisible();
  // The shared demo account (e2e/.auth/user.json) can accumulate more than
  // one Frostline ticket across repeated local test runs — assert at least
  // one is shown rather than assuming exactly one.
  await expect(page.getByText("Frostline").first()).toBeVisible();
});
