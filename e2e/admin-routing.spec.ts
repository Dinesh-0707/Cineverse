import { test, expect } from "@playwright/test";
import { resolveAdminRouting, isAdminSubdomainBypassEnabled } from "../src/lib/admin-routing";

// Hostname-based routing can't be driven through Playwright's browser
// navigation the way a raw HTTP client can — page.goto() doesn't let you
// spoof the Host header the way curl does, and that's the entire decision
// this logic makes. Testing the pure function directly (no NextRequest, no
// edge runtime, no browser) is what's actually practical here; the real
// wiring in src/proxy.ts was verified manually against a running server
// with ADMIN_HOSTNAME/MAIN_HOSTNAME set (redirect targets, the 404, and the
// rewrite were all confirmed via curl with a spoofed Host header).

const base = {
  adminHostname: "admin.example.com",
  mainHostname: "example.com",
  bypassEnabled: false,
};

test("subdomain not configured — everything passes through unchanged", () => {
  const decision = resolveAdminRouting({
    hostname: "example.com",
    pathname: "/admin/titles",
    adminHostname: undefined,
    mainHostname: undefined,
    bypassEnabled: false,
  });
  expect(decision).toEqual({ kind: "pass", pathname: "/admin/titles" });
});

test("main domain requesting /admin directly is blocked once the subdomain is configured", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "example.com",
    pathname: "/admin/titles",
  });
  expect(decision).toEqual({ kind: "blocked" });
});

test("main domain requesting /admin is NOT blocked when the dev/preview bypass is enabled", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "example.com",
    pathname: "/admin/titles",
    bypassEnabled: true,
  });
  expect(decision).toEqual({ kind: "pass", pathname: "/admin/titles" });
});

test("main domain requesting a non-admin path is never blocked", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "example.com",
    pathname: "/browse",
  });
  expect(decision).toEqual({ kind: "pass", pathname: "/browse" });
});

test("admin subdomain root rewrites to /admin", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "admin.example.com",
    pathname: "/",
  });
  expect(decision).toEqual({ kind: "rewrite", pathname: "/admin" });
});

test("admin subdomain sub-path rewrites under /admin", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "admin.example.com",
    pathname: "/titles/123/edit",
  });
  expect(decision).toEqual({ kind: "rewrite", pathname: "/admin/titles/123/edit" });
});

test("admin subdomain /session-error passes through unrewritten", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "admin.example.com",
    pathname: "/session-error",
  });
  expect(decision).toEqual({ kind: "pass", pathname: "/session-error" });
});

test("an unrelated hostname (e.g. a preview deployment URL) is left alone", () => {
  const decision = resolveAdminRouting({
    ...base,
    hostname: "cineverse-git-my-branch.vercel.app",
    pathname: "/admin/titles",
  });
  // Doesn't match the admin hostname, so isAdminPath+configured+!bypass
  // would normally block it — this is intentionally documenting that
  // behavior: any hostname that isn't the configured admin subdomain is
  // treated as "the main domain" once the subdomain feature is on.
  expect(decision).toEqual({ kind: "blocked" });
});

test.describe("isAdminSubdomainBypassEnabled — the actual production safety gate", () => {
  const original = {
    bypass: process.env.ADMIN_SUBDOMAIN_BYPASS,
    vercelEnv: process.env.VERCEL_ENV,
  };

  test.afterEach(() => {
    setEnv("ADMIN_SUBDOMAIN_BYPASS", original.bypass);
    setEnv("VERCEL_ENV", original.vercelEnv);
  });

  function setEnv(key: string, value: string | undefined) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  test("off by default", () => {
    setEnv("ADMIN_SUBDOMAIN_BYPASS", undefined);
    setEnv("VERCEL_ENV", undefined);
    expect(isAdminSubdomainBypassEnabled()).toBe(false);
  });

  test("enabled locally (no VERCEL_ENV) when the flag is set", () => {
    setEnv("ADMIN_SUBDOMAIN_BYPASS", "true");
    setEnv("VERCEL_ENV", undefined);
    expect(isAdminSubdomainBypassEnabled()).toBe(true);
  });

  test("enabled on a Vercel preview deployment when the flag is set", () => {
    setEnv("ADMIN_SUBDOMAIN_BYPASS", "true");
    setEnv("VERCEL_ENV", "preview");
    expect(isAdminSubdomainBypassEnabled()).toBe(true);
  });

  test("disabled in production even if the flag is left set — this is the guarantee that matters", () => {
    setEnv("ADMIN_SUBDOMAIN_BYPASS", "true");
    setEnv("VERCEL_ENV", "production");
    expect(isAdminSubdomainBypassEnabled()).toBe(false);
  });
});
