import { test, expect } from "@playwright/test";
import {
  deviceLabelFromUserAgent,
  formatUserCode,
  generatePollToken,
  generateUserCode,
  hashPollToken,
  normalizeUserCode,
} from "../src/lib/device-code";

// browser.newContext() inherits the project's signed-in storageState, so a
// context meant to be a signed-out TV has to explicitly opt out of it.
const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

test.describe("device code helpers", () => {
  test("generated codes are 8 characters from the unambiguous alphabet", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateUserCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/);
    }
  });

  test("normalizeUserCode accepts how people actually type a code", () => {
    expect(normalizeUserCode("abcd-2345")).toBe("ABCD2345");
    expect(normalizeUserCode(" ABCD 2345 ")).toBe("ABCD2345");
    expect(normalizeUserCode(formatUserCode("ABCD2345"))).toBe("ABCD2345");
  });

  test("normalizeUserCode rejects wrong lengths and look-alike characters", () => {
    expect(normalizeUserCode("ABCD234")).toBeNull();
    expect(normalizeUserCode("ABCD23456")).toBeNull();
    // 0, O, 1, I and L are deliberately not in the alphabet.
    expect(normalizeUserCode("ABCD2340")).toBeNull();
    expect(normalizeUserCode("ABCDO345")).toBeNull();
    expect(normalizeUserCode("")).toBeNull();
  });

  test("poll tokens are unique and hash deterministically without exposing the token", () => {
    const a = generatePollToken();
    const b = generatePollToken();
    expect(a).not.toBe(b);
    expect(hashPollToken(a)).toBe(hashPollToken(a));
    expect(hashPollToken(a)).not.toBe(hashPollToken(b));
    expect(hashPollToken(a)).not.toContain(a);
  });

  test("device labels are derived from the user agent", () => {
    expect(deviceLabelFromUserAgent("Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5)")).toBe("Samsung TV");
    expect(deviceLabelFromUserAgent("Mozilla/5.0 (Web0S; Linux/SmartTV)")).toBe("LG TV");
    expect(deviceLabelFromUserAgent("Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233)")).toBe("Fire TV");
    expect(deviceLabelFromUserAgent("Mozilla/5.0 (Linux; Android 12; Chromecast TV)")).toBe("Android TV");
    expect(deviceLabelFromUserAgent("Mozilla/5.0 Chrome/120 Safari/537.36")).toBe("Web browser");
    expect(deviceLabelFromUserAgent(null)).toBe("Web browser");
  });
});

test.describe("TV pairing flow", () => {
  test("a signed-in phone approves a code and the signed-out TV signs itself in", async ({
    page,
    browser,
  }) => {
    // The TV: a fresh, signed-out browser context.
    const tvContext = await browser.newContext(SIGNED_OUT);
    const tvPage = await tvContext.newPage();
    await tvPage.goto("/tv");

    const codeEl = tvPage.locator("[aria-label^='Your code is']");
    await expect(codeEl).toBeVisible();
    const shownCode = (await codeEl.textContent())?.trim() ?? "";
    expect(shownCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

    // The phone: the shared signed-in demo user.
    await page.goto("/activate");
    await page.getByPlaceholder("ABCD-2345").fill(shownCode.toLowerCase());
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/Only approve if you're looking at this exact code/)).toBeVisible();
    await page.getByRole("button", { name: "Yes, sign it in" }).click();
    await expect(page.getByRole("heading", { name: "You're all set" })).toBeVisible();

    // The TV polls every few seconds, then lands in the signed-in app
    // (/plans if this account has no active subscription).
    await tvPage.waitForURL(/\/profiles|\/plans/, { timeout: 20_000 });

    await tvContext.close();
  });

  test("an unknown code is rejected on the phone", async ({ page }) => {
    await page.goto("/activate");
    await page.getByPlaceholder("ABCD-2345").fill("ZZZZ-ZZZZ");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/wasn't found or has expired/)).toBeVisible();
  });

  test("/activate requires being signed in", async ({ browser }) => {
    const context = await browser.newContext(SIGNED_OUT);
    const anon = await context.newPage();
    await anon.goto("/activate");
    await expect(anon).toHaveURL(/\/login/);
    await context.close();
  });
});
