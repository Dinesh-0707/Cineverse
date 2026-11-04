import { test, expect, type Page } from "@playwright/test";

// Phone-width regression sweep: no page may scroll sideways, and nothing may
// be clipped off the right edge. Run at a very small (320) and a common (375)
// width, for the viewer pages and for the admin screens.

const VIEWER_ROUTES = [
  "/browse",
  "/browse/search",
  "/browse/search?q=zzzxqv-none",
  "/browse/history",
  "/browse/tickets",
  "/browse/wrapped",
  "/title/crimson-horizon",
  "/theatre",
  "/account",
  "/plans",
  "/profiles",
  "/activate",
];
const ADMIN_ROUTES = [
  "/admin/contents",
  "/admin/contents/movies",
  "/admin/upload",
  "/admin/analytics",
  "/admin/genres",
  "/admin/users",
  "/admin/promos",
  "/admin/collections",
  "/admin/audit",
];
const PUBLIC_ROUTES = ["/login", "/signup", "/forgot-password", "/tv", "/privacy", "/terms"];

async function sideways(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const offenders = [...document.querySelectorAll("body *")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.right <= vw + 1) return false;
        // Allowed when a scroll container or fixed layer owns the overflow.
        for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) return false;
          if (cs.position === "fixed") return false;
        }
        return true;
      })
      .slice(0, 3)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
    return { scrollWidth: document.documentElement.scrollWidth, vw, offenders };
  });
}

for (const width of [320, 375]) {
  test.describe(`${width}px wide`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

    for (const route of VIEWER_ROUTES) {
      test(`viewer ${route} does not scroll sideways`, async ({ page }) => {
        await page.goto(route);
        const r = await sideways(page);
        expect(r.scrollWidth, JSON.stringify(r.offenders)).toBeLessThanOrEqual(r.vw);
        expect(r.offenders, "elements wider than the screen").toEqual([]);
      });
    }

    for (const route of PUBLIC_ROUTES) {
      test(`public ${route} does not scroll sideways`, async ({ browser }) => {
        const ctx = await browser.newContext({
          storageState: { cookies: [], origins: [] },
          viewport: { width, height: 740 },
          hasTouch: true,
          isMobile: true,
        });
        const page = await ctx.newPage();
        await page.goto(route);
        const r = await sideways(page);
        await ctx.close();
        expect(r.scrollWidth, JSON.stringify(r.offenders)).toBeLessThanOrEqual(r.vw);
        expect(r.offenders, "elements wider than the screen").toEqual([]);
      });
    }

    for (const route of ADMIN_ROUTES) {
      test(`admin ${route} does not scroll sideways`, async ({ browser }) => {
        const ctx = await browser.newContext({
          storageState: "e2e/.auth/admin.json",
          viewport: { width, height: 740 },
          hasTouch: true,
          isMobile: true,
        });
        const page = await ctx.newPage();
        await page.goto(route);
        const r = await sideways(page);
        await ctx.close();
        expect(r.scrollWidth, JSON.stringify(r.offenders)).toBeLessThanOrEqual(r.vw);
        expect(r.offenders, "elements wider than the screen").toEqual([]);
      });
    }
  });
}

test.describe("phone menu", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

  test("the menu reaches every page the desktop nav does, plus account and sign-out", async ({ page }) => {
    await page.goto("/browse");
    const nav = page.getByRole("navigation", { name: "Main menu" });
    await expect(nav).toHaveCount(0);

    await page.getByRole("button", { name: "Open menu" }).click();
    for (const label of ["Home", "Theatre", "Recently Watched", "Wrapped", "My Tickets", "Account", "Switch profile"]) {
      await expect(nav.getByRole("link", { name: new RegExp(label) })).toBeVisible();
    }
    await expect(nav.getByRole("button", { name: "Sign out" })).toBeVisible();

    // Choosing a link goes there and closes the menu.
    await nav.getByRole("link", { name: "Theatre" }).click();
    await expect(page).toHaveURL(/\/theatre$/);
    await expect(page.getByRole("navigation", { name: "Main menu" })).toHaveCount(0);

    // Escape closes it too.
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("navigation", { name: "Main menu" })).toHaveCount(0);
  });

  test("an admin sees the Admin link in the phone menu", async ({ browser }) => {
    const ctx = await browser.newContext({
      storageState: "e2e/.auth/admin.json",
      viewport: { width: 375, height: 740 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    await page.goto("/browse");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: "Admin" })).toBeVisible();
    await ctx.close();
  });
});
