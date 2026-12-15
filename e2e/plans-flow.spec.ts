import { test, expect, type Page } from "@playwright/test";
import { safeReturnPath } from "../src/lib/return-to";
import { createTestUser, deleteUserByEmail, playableMovieSlug } from "./db";

// Every test here signs in inside its own fresh context. Signing in ends the
// session that was there before, so these must never touch the shared
// e2e/.auth/user.json session other specs rely on.
const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };
const PASSWORD = "originalPass123";

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/profiles/);
}

async function pickProfile(page: Page, name = "Main") {
  await page.locator("form").filter({ hasText: name }).first().getByRole("button").click();
  await page.waitForURL(/\/browse/);
}

test.describe("signing in and choosing a plan", () => {
  test.use(SIGNED_OUT);

  test("the login page stays reachable while signed in, so you can switch accounts", async ({ browser }) => {
    const email = `e2e-switch-${Date.now()}@example.com`;
    await createTestUser({ email, password: PASSWORD, role: "USER", name: "Switch Test" });
    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    try {
      await signIn(page, "demo@cineverse.com", "demo1234");

      await page.goto("/login");
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("button", { name: "Sign In" })).toBeVisible();

      await signIn(page, email);
      await pickProfile(page); // signing in clears the chosen profile, and /account needs one
      await page.goto("/account");
      await expect(page.getByText(email)).toBeVisible();
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });

  test("without a plan you can browse; watching asks for a plan and then plays the title", async ({ browser }) => {
    const email = `e2e-noplan-${Date.now()}@example.com`;
    await createTestUser({ email, password: PASSWORD, role: "USER", name: "No Plan", status: "NONE" });
    const slug = await playableMovieSlug();
    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    try {
      await signIn(page, email);
      await pickProfile(page);
      await expect(page).toHaveURL(/\/browse/);

      await page.goto(`/title/${slug}`);
      await expect(page).toHaveURL(new RegExp(`/title/${slug}`));

      await page.goto(`/watch/${slug}`);
      await expect(page).toHaveURL(/\/plans\?next=/);
      await expect(page.getByRole("heading", { name: "Choose a plan to start watching" })).toBeVisible();

      await page.getByRole("button", { name: "Choose Mobile" }).click();
      await page.waitForURL(new RegExp(`/watch/${slug}$`));
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });

  test("an account that never had a plan is offered the plans, not a free 'Reactivate'", async ({ browser }) => {
    const email = `e2e-never-${Date.now()}@example.com`;
    await createTestUser({ email, password: PASSWORD, role: "USER", name: "Never Subscribed", status: "NONE" });
    const ctx = await browser.newContext(SIGNED_OUT);
    const page = await ctx.newPage();
    try {
      await signIn(page, email);
      await pickProfile(page); // /account needs a chosen profile
      await page.goto("/account");
      await expect(page.getByRole("link", { name: "Choose a plan" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Reactivate" })).toHaveCount(0);
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });
});

test.describe("the return address after choosing a plan", () => {
  test("only accepts this app's watch and theatre pages", () => {
    expect(safeReturnPath("/watch/some-film")).toBe("/watch/some-film");
    expect(safeReturnPath("/watch/show?ep=abc")).toBe("/watch/show?ep=abc");
    expect(safeReturnPath("/theatre/premiere/tickets")).toBe("/theatre/premiere/tickets");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "/watch//evil.com", "/admin", "/account", "", null, 42]) {
      expect(safeReturnPath(bad), String(bad)).toBeNull();
    }
  });
});
