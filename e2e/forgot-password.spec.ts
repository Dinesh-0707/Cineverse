import { test, expect } from "@playwright/test";

test("rejects an invalid email format", async ({ page }) => {
  await page.goto("/forgot-password");
  // The email input's native browser validation would otherwise block
  // submission before our server-side check ever runs.
  await page.evaluate(() => {
    document.querySelector("form")?.setAttribute("novalidate", "true");
  });
  await page.getByPlaceholder("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Send Code" }).click();

  await expect(page.getByText(/valid email address/i)).toBeVisible();
});

test("requesting a code shows the generic confirmation and moves to the code step", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByPlaceholder("Email").fill("demo@cineverse.com");
  await page.getByRole("button", { name: "Send Code" }).click();

  await expect(page.getByText(/If an account exists for that email/i)).toBeVisible({
    timeout: 15000,
  });
  // The request round-trips through a real Resend API call, so give it more
  // room than the default timeout before treating it as stuck.
  await expect(page.getByPlaceholder("6-digit code")).toBeVisible({ timeout: 15000 });
});

test("requesting a code for an unregistered email shows the same generic message", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByPlaceholder("Email").fill("definitely-not-a-real-account@example.com");
  await page.getByRole("button", { name: "Send Code" }).click();

  // Same message regardless of whether the account exists — this endpoint
  // must not reveal which emails have accounts on Cineverse.
  await expect(page.getByText(/If an account exists for that email/i)).toBeVisible({
    timeout: 15000,
  });
});

test("rejects an incorrect code", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByPlaceholder("Email").fill("demo@cineverse.com");
  await page.getByRole("button", { name: "Send Code" }).click();
  // The request round-trips through a real Resend API call, so give it more
  // room than the default timeout before treating it as stuck.
  await expect(page.getByPlaceholder("6-digit code")).toBeVisible({ timeout: 15000 });

  await page.getByPlaceholder("6-digit code").fill("000000");
  await page.getByPlaceholder("New password").fill("whatever123");
  await page.getByRole("button", { name: "Reset Password" }).click();

  await expect(page.getByText("Invalid or expired code.")).toBeVisible();
});
