import { test, expect } from "@playwright/test";
import { deleteUserByEmail } from "./db";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

const ADMIN_PAGES = [
  "/admin",
  "/admin/contents",
  "/admin/contents/movies",
  "/admin/upload",
  "/admin/analytics",
  "/admin/genres",
  "/admin/users",
  "/admin/promos",
  "/admin/collections",
  "/admin/audit",
  "/admin/titles",
];
const ADMIN_APIS = ["/api/admin/analytics/export?range=30&kind=titles", "/api/admin/sentry-test"];

test.describe("signed out", () => {
  test.use(SIGNED_OUT);

  for (const path of ADMIN_PAGES) {
    test(`${path} sends a visitor to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  for (const path of ADMIN_APIS) {
    test(`${path} gives a visitor nothing`, async ({ request }) => {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status()).not.toBe(200);
      expect(res.headers()["content-disposition"]).toBeUndefined();
    });
  }
});

test.describe("an ordinary viewer", () => {
  for (const path of ADMIN_PAGES) {
    test(`${path} bounces a non-admin back to browse`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/browse/);
    });
  }

  test("admin APIs refuse a non-admin", async ({ request }) => {
    for (const path of ADMIN_APIS) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect((res.headers()["content-type"] ?? "")).not.toContain("application/json");
      expect(res.headers()["content-disposition"]).toBeUndefined();
    }
    const upload = await request.post("/api/admin/uploads", { multipart: { kind: "image" }, maxRedirects: 0 });
    expect(upload.status()).not.toBe(200);
  });
});

test.describe("admin pages are not cacheable or indexable", () => {
  test("responses say no-store and noindex", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: "e2e/.auth/admin.json" });
    const res = await ctx.request.get("/admin/genres");
    expect(res.headers()["cache-control"]).toMatch(/no-store|no-cache|private/);
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    await ctx.close();
  });
});

test("a demoted admin loses access straight away, not when their cookie expires", async ({ browser }) => {
  test.setTimeout(120_000);
  const email = `e2e-demote-${Date.now()}@example.com`;
  const password = "originalPass123";

  const adminCtx = await browser.newContext({ storageState: "e2e/.auth/admin.json" });
  const admin = await adminCtx.newPage();
  admin.on("dialog", (d) => d.accept());
  const otherCtx = await browser.newContext(SIGNED_OUT);
  const other = await otherCtx.newPage();

  const setRole = async (button: "Make admin" | "Remove admin") => {
    await admin.goto(`/admin/users?q=${encodeURIComponent(email)}`);
    await admin.getByRole("link", { name: "Open" }).click();
    await admin.getByRole("button", { name: button }).click();
    await expect(admin.getByRole("button", { name: button === "Make admin" ? "Remove admin" : "Make admin" })).toBeVisible();
  };

  try {
    await other.goto("/signup");
    await other.getByPlaceholder("Full name").fill("Demote Test");
    await other.getByPlaceholder("Email").fill(email);
    await other.getByPlaceholder("Password").fill(password);
    await other.getByRole("checkbox").check();
    await other.getByRole("button", { name: "Sign Up" }).click();
    await other.waitForURL(/\/profiles/);

    // Not an admin yet.
    await other.goto("/admin/contents");
    await expect(other).not.toHaveURL(/\/admin/);

    // Promoted: their old session is retired, a fresh sign-in gets admin access.
    await setRole("Make admin");
    await other.goto("/login");
    // Their old session is dead, so /login bounces through a few redirects (and
    // clears the stale cookie) before the form appears: wait for it.
    await expect(other.getByPlaceholder("Email")).toBeVisible({ timeout: 30_000 });
    await other.getByPlaceholder("Email").fill(email);
    await other.getByPlaceholder("Password").fill(password);
    await other.getByRole("button", { name: "Sign In" }).click();
    await other.waitForURL((u) => !u.pathname.startsWith("/login"));
    await other.goto("/admin/contents");
    await expect(other.getByRole("heading", { name: "Access contents" })).toBeVisible();

    // Demoted: the very same browser session must stop working immediately.
    await setRole("Remove admin");
    await other.goto("/admin/contents");
    await expect(other.getByRole("heading", { name: "Access contents" })).toHaveCount(0);
    await expect(other).not.toHaveURL(/\/admin\/contents/);
    const api = await other.request.get("/api/admin/sentry-test", { maxRedirects: 0 });
    expect((api.headers()["content-type"] ?? "")).not.toContain("application/json");
  } finally {
    await adminCtx.close();
    await otherCtx.close();
    await deleteUserByEmail(email);
  }
});
