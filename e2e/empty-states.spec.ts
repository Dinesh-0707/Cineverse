import { test, expect } from "@playwright/test";

test("a search with no matches explains itself and offers a way out", async ({ page }) => {
  await page.goto("/browse/search?q=zzzxqv-no-such-title");
  await expect(page.getByText("0 results")).toBeVisible();
  await expect(page.getByText(/Nothing found for/)).toBeVisible();
  await page.getByRole("link", { name: "Browse everything" }).click();
  await expect(page).toHaveURL(/\/browse$/);
});

test("an unknown address shows the branded 404 with a sensible way back", async ({ page, browser }) => {
  // Signed in: back to Browse.
  const res = await page.goto("/title/definitely-not-a-title");
  expect(res?.status()).toBeLessThan(500);
  await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Browse" })).toHaveAttribute("href", "/browse");

  // Signed out: the front page, not a login bounce.
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const anon = await ctx.newPage();
  const anonRes = await anon.goto("/no/such/page");
  expect(anonRes?.status()).toBe(404);
  await expect(anon.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  await expect(anon.getByRole("link", { name: "Go to Cineverse" })).toHaveAttribute("href", "/");
  await ctx.close();
});

test("title and person pages require sign-in instead of showing a blank shell", async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const anon = await ctx.newPage();
  for (const path of ["/title/crimson-horizon", "/person/anyone"]) {
    await anon.goto(path);
    await expect(anon).toHaveURL(/\/login/);
  }
  await ctx.close();
});

test("a regular viewer cannot use the error-tracking check", async ({ request }) => {
  const res = await request.get("/api/admin/sentry-test", { maxRedirects: 0 });
  expect((res.headers()["content-type"] ?? "")).not.toContain("application/json");
});
