import { test, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { ADMIN_SESSION_SECONDS, VIEWER_SESSION_SECONDS, cookieNameFor, sessionLifetimeSeconds } from "../src/lib/cookie-policy";
import { createTestUser, deleteUserByEmail } from "./db";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };
const PASSWORD = "originalPass123";

test.describe("cookie policy", () => {
  test("production cookies get the __Secure- prefix, local ones don't", () => {
    expect(cookieNameFor("session", true)).toBe("__Secure-session");
    expect(cookieNameFor("profileId", true)).toBe("__Secure-profileId");
    expect(cookieNameFor("session", false)).toBe("session");
  });

  test("an administrator's session is much shorter than a viewer's", () => {
    expect(sessionLifetimeSeconds("USER")).toBe(VIEWER_SESSION_SECONDS);
    expect(sessionLifetimeSeconds("ADMIN")).toBe(ADMIN_SESSION_SECONDS);
    expect(ADMIN_SESSION_SECONDS).toBeLessThan(VIEWER_SESSION_SECONDS / 20);
  });
});

async function signIn(ctx: BrowserContext, email: string): Promise<Page> {
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/profiles/);
  return page;
}

async function sessionCookie(ctx: BrowserContext) {
  // Works against a dev server ("session") and a production build ("__Secure-session").
  const cookie = (await ctx.cookies()).find((c) => c.name === cookieNameFor("session", false) || c.name === cookieNameFor("session", true));
  expect(cookie, "session cookie").toBeTruthy();
  return cookie!;
}

async function withUser<T>(browser: Browser, role: "USER" | "ADMIN", fn: (ctx: BrowserContext, email: string) => Promise<T>) {
  const email = `e2e-cookie-${role.toLowerCase()}-${Date.now()}@example.com`;
  await createTestUser({ email, password: PASSWORD, role });
  const ctx = await browser.newContext(SIGNED_OUT);
  try {
    return await fn(ctx, email);
  } finally {
    await ctx.close();
    await deleteUserByEmail(email);
  }
}

test.describe("the login cookie", () => {
  test.use(SIGNED_OUT);

  test("is hidden from scripts, same-site, and expires on schedule (viewer 30 days, admin 12 hours)", async ({ browser }) => {
    for (const [role, seconds] of [["USER", VIEWER_SESSION_SECONDS], ["ADMIN", ADMIN_SESSION_SECONDS]] as const) {
      await withUser(browser, role, async (ctx, email) => {
        await signIn(ctx, email);
        const c = await sessionCookie(ctx);
        expect(c.httpOnly, `${role} httpOnly`).toBe(true);
        expect(c.sameSite, `${role} sameSite`).toBe("Lax");
        expect(c.path).toBe("/");
        const remaining = c.expires - Date.now() / 1000;
        expect(remaining, `${role} lifetime`).toBeGreaterThan(seconds - 120);
        expect(remaining, `${role} lifetime`).toBeLessThanOrEqual(seconds + 5);
      });
    }
  });

  test("signing out ends the session for good: a copied cookie stops working", async ({ browser }) => {
    await withUser(browser, "USER", async (ctx, email) => {
      const page = await signIn(ctx, email);
      await page.getByRole("button", { name: "M", exact: true }).click();
      await page.waitForURL(/\/browse/);
      const copied = await ctx.cookies(); // what malware or a shared computer could have kept

      // Before signing out, the copy works in another browser.
      const thief = await browser.newContext(SIGNED_OUT);
      await thief.addCookies(copied);
      const stolen = await thief.newPage();
      await stolen.goto("/browse");
      await expect(stolen).toHaveURL(/\/browse/);
      await thief.close();

      // Sign out in the real browser.
      await page.getByRole("button", { name: "Sign out" }).first().click();
      await page.waitForURL((u) => u.pathname === "/");

      // The browser's own cookies are really gone (a cookie the browser keeps would
      // trap the next visit in a redirect loop; this is what a missing Secure
      // attribute on the deleting header causes for __Secure- cookies).
      const left = (await ctx.cookies()).filter((c) => /session|profileId/.test(c.name));
      expect(left.map((c) => c.name)).toEqual([]);

      // The same copied cookie is now refused.
      const thief2 = await browser.newContext(SIGNED_OUT);
      await thief2.addCookies(copied);
      const replay = await thief2.newPage();
      await replay.goto("/browse");
      await expect(replay).toHaveURL(/\/login/);
      await thief2.close();
    });
  });
});
