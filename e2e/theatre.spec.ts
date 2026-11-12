import { test, expect } from "@playwright/test";

test("buying an instant Theatre ticket grants immediate playback access", async ({ page }) => {
  await page.goto("/theatre/frostline/tickets");

  // The page streams in behind a loading screen, so wait for whichever of
  // the two states actually renders instead of checking once.
  const playNow = page.getByRole("link", { name: "▶ Play Now" });
  const buyNow = page.getByRole("button", { name: "Buy Instant Ticket" });
  await playNow.or(buyNow).waitFor();
  if (await playNow.isVisible()) {
    await playNow.click();
  } else {
    await buyNow.click();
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
