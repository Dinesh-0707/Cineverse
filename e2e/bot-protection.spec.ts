import { test, expect } from "@playwright/test";
import { MIN_FILL_MS, checkBotSignals, isDisposableEmail, looksAutomated } from "../src/lib/bot-signals";
import { isTurnstileConfigured, verifyTurnstile } from "../src/lib/turnstile";

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const NOW = 1_800_000_000_000;

test.describe("bot signals", () => {
  test("ordinary browsers pass, script clients and missing agents don't", () => {
    expect(looksAutomated(BROWSER)).toBe(false);
    expect(looksAutomated("Mozilla/5.0 HeadlessChrome/126.0 Safari/537.36")).toBe(false); // real browser engine
    for (const bot of ["curl/8.4.0", "python-requests/2.31.0", "Go-http-client/1.1", "Wget/1.21", "axios/1.6.0", "node-fetch/3.0", "", null, undefined, "x"]) {
      expect(looksAutomated(bot as string | null), String(bot)).toBe(true);
    }
  });

  test("a filled-in trap field, a missing or instant timer all fail; a human-speed submit passes", () => {
    const base = { honeypot: "", userAgent: BROWSER, now: NOW };
    expect(checkBotSignals({ ...base, startedAt: String(NOW - 4000) })).toEqual({ ok: true });
    expect(checkBotSignals({ ...base, honeypot: "http://spam.example", startedAt: String(NOW - 4000) })).toEqual({ ok: false, reason: "honeypot" });
    expect(checkBotSignals({ ...base, startedAt: String(NOW - (MIN_FILL_MS - 200)) })).toEqual({ ok: false, reason: "too-fast" });
    expect(checkBotSignals({ ...base, startedAt: null })).toEqual({ ok: false, reason: "missing-timer" });
    expect(checkBotSignals({ ...base, startedAt: "abc" })).toEqual({ ok: false, reason: "missing-timer" });
    expect(checkBotSignals({ ...base, startedAt: String(NOW - 7 * 60 * 60 * 1000) })).toEqual({ ok: false, reason: "too-slow" });
    expect(checkBotSignals({ ...base, userAgent: "curl/8.4.0", startedAt: String(NOW - 4000) })).toEqual({ ok: false, reason: "automated-client" });
  });

  test("throwaway email domains are recognised, ordinary ones are not", () => {
    for (const e of ["a@mailinator.com", "B@YOPMAIL.com", "x@anything.mailinator.com", "me@10minutemail.com"]) {
      expect(isDisposableEmail(e), e).toBe(true);
    }
    for (const e of ["me@gmail.com", "me@example.com", "me@mailinator.example.org", "not-an-email", ""]) {
      expect(isDisposableEmail(e), e).toBe(false);
    }
  });
});

test.describe("Turnstile", () => {
  test("is only on when both keys are set", () => {
    expect(isTurnstileConfigured({})).toBe(false);
    expect(isTurnstileConfigured({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "s" })).toBe(false);
    expect(isTurnstileConfigured({ TURNSTILE_SECRET_KEY: "k" })).toBe(false);
    expect(isTurnstileConfigured({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "s", TURNSTILE_SECRET_KEY: "k" })).toBe(true);
  });

  const env = { TURNSTILE_SECRET_KEY: "secret-key" };
  const answer = (ok: boolean, success: boolean) =>
    (async () => ({ ok, json: async () => ({ success }) }) as unknown as Response) as unknown as typeof fetch;

  test("passes only when Cloudflare says success", async () => {
    expect(await verifyTurnstile("token", "1.2.3.4", { env, fetchImpl: answer(true, true) })).toBe("passed");
    expect(await verifyTurnstile("token", "1.2.3.4", { env, fetchImpl: answer(true, false) })).toBe("failed");
  });

  test("a missing or absurd token fails without asking Cloudflare", async () => {
    let called = false;
    const spy = (async () => { called = true; return { ok: true, json: async () => ({ success: true }) } as unknown as Response; }) as unknown as typeof fetch;
    for (const bad of [undefined, null, "", 123, "x".repeat(3000)]) {
      expect(await verifyTurnstile(bad, "1.2.3.4", { env, fetchImpl: spy })).toBe("failed");
    }
    expect(called).toBe(false);
  });

  test("a Cloudflare outage lets people through rather than locking everyone out", async () => {
    const down = (async () => { throw new Error("network down"); }) as unknown as typeof fetch;
    expect(await verifyTurnstile("token", null, { env, fetchImpl: down })).toBe("unavailable");
    expect(await verifyTurnstile("token", null, { env, fetchImpl: answer(false, false) })).toBe("unavailable");
  });

  test("sends the secret, the answer and the visitor's address", async () => {
    let sent: URLSearchParams | undefined;
    const spy = (async (_url: string, init: RequestInit) => { sent = init.body as URLSearchParams; return { ok: true, json: async () => ({ success: true }) } as unknown as Response; }) as unknown as typeof fetch;
    await verifyTurnstile("the-answer", "9.9.9.9", { env, fetchImpl: spy });
    expect(sent?.get("secret")).toBe("secret-key");
    expect(sent?.get("response")).toBe("the-answer");
    expect(sent?.get("remoteip")).toBe("9.9.9.9");
  });
});

// ---- the checks are wired into the real forms -----------------------------
import { userExists } from "./db";

test.describe("sign-up and sign-in refuse scripted submissions", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  async function fillSignup(page: import("@playwright/test").Page, email: string) {
    await page.goto("/signup");
    await page.getByPlaceholder("Full name").fill("Bot Test");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill("originalPass123");
    await page.getByRole("checkbox").check();
  }

  test("a filled-in trap field is refused and no account is made", async ({ page }) => {
    const email = `e2e-bot-honey-${Date.now()}@example.com`;
    await fillSignup(page, email);
    await page.locator('input[name="website"]').evaluate((el) => ((el as HTMLInputElement).value = "https://spam.example"));
    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page.getByText("Something went wrong. Please reload the page and try again.")).toBeVisible();
    expect(await userExists(email)).toBe(false);
  });

  test("a submit stamped in the future (clock faked) is refused", async ({ page }) => {
    const email = `e2e-bot-fast-${Date.now()}@example.com`;
    await fillSignup(page, email);
    await page.locator('input[name="formStartedAt"]').evaluate((el) => ((el as HTMLInputElement).value = String(Date.now() + 60_000)));
    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page.getByText("Something went wrong. Please reload the page and try again.")).toBeVisible();
    expect(await userExists(email)).toBe(false);
  });

  test("a form with the timer field removed is refused", async ({ page }) => {
    const email = `e2e-bot-notimer-${Date.now()}@example.com`;
    await fillSignup(page, email);
    await page.locator('input[name="formStartedAt"]').evaluate((el) => el.remove());
    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page.getByText("Something went wrong. Please reload the page and try again.")).toBeVisible();
    expect(await userExists(email)).toBe(false);
  });

  test("a throwaway email address is turned away with a clear message", async ({ page }) => {
    const email = `e2e-bot-${Date.now()}@mailinator.com`;
    await fillSignup(page, email);
    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page.getByText("Please use a permanent email address")).toBeVisible();
    expect(await userExists(email)).toBe(false);
  });

  test("the sign-in form refuses a filled-in trap field too", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Email").fill("demo@cineverse.com");
    await page.getByPlaceholder("Password").fill("demo1234");
    await page.locator('input[name="website"]').evaluate((el) => ((el as HTMLInputElement).value = "x"));
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText("Something went wrong. Please reload the page and try again.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("the timer survives typing, so a real person on the reset form is not mistaken for a bot", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByPlaceholder("Email").fill("someone@example.com");
    await page.getByPlaceholder("Email").pressSequentially("x");
    const started = await page.locator('input[name="formStartedAt"]').inputValue();
    expect(Number(started)).toBeGreaterThan(1_700_000_000_000);
    await page.getByRole("button", { name: "Send Code" }).click();
    await expect(page.getByText("Something went wrong. Please reload the page and try again.")).toHaveCount(0);
  });

  test("the hidden trap field really is invisible to people", async ({ page }) => {
    await page.goto("/signup");
    const box = await page.locator('input[name="website"]').boundingBox();
    expect(box === null || box.x < -1000).toBe(true);
    await expect(page.locator('input[name="website"]')).not.toBeInViewport();
  });
});
