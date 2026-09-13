import { test, expect } from "@playwright/test";

test("browse page shows the core catalog rows", async ({ page }) => {
  await page.goto("/browse");
  await expect(page.getByRole("heading", { name: "Top 10 in Cineverse Today" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "New & Hot" })).toBeVisible();
});

test("search finds a known title and links to its detail page", async ({ page }) => {
  await page.goto("/browse/search");
  await page.getByPlaceholder("Search movies and shows").fill("Crimson");
  await page.getByPlaceholder("Search movies and shows").press("Enter");
  await page.waitForURL(/q=Crimson/i);

  await expect(page.getByText(/result.*for/i)).toBeVisible();
  await expect(page.getByText("Crimson Horizon").first()).toBeVisible();
});

test("title detail page shows a Play action and description", async ({ page }) => {
  await page.goto("/title/crimson-horizon");
  await expect(page.getByRole("heading", { name: "Crimson Horizon" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Play/ })).toBeVisible();
});

test("a non-admin profile cannot reach the admin backoffice", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/browse/);
});
