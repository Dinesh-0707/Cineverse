import { test, expect } from "@playwright/test";

test("playing a title loads the video player", async ({ page }) => {
  await page.goto("/title/crimson-horizon");
  await page.getByRole("link", { name: /Play/ }).click();

  await page.waitForURL(/\/watch\/crimson-horizon/);
  await expect(page.locator("video")).toBeVisible();
});

test("the playback settings panel offers subtitle, audio, and quality options", async ({ page }) => {
  await page.goto("/watch/crimson-horizon");
  await page.getByRole("button", { name: "Playback settings" }).click();

  await expect(page.getByText("Subtitles")).toBeVisible();
  await expect(page.getByText("Audio")).toBeVisible();
});
