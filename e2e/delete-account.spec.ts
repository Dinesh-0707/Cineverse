import { test, expect } from "@playwright/test";
import { countRows, findUserIdByEmail, userExists } from "./db";

const SIGNED_OUT = { storageState: { cookies: [], origins: [] } };

test.describe("delete account", () => {
  test.use(SIGNED_OUT);

  test("needs the right password, then removes the account and its data", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    const email = `e2e-delete-${Date.now()}@example.com`;
    const password = "originalPass123";

    await page.goto("/signup");
    await page.getByPlaceholder("Full name").fill("Delete Me Test");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill(password);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Sign Up" }).click();
    await page.waitForURL(/\/profiles/);
    await page.goto("/plans");
    await page.getByRole("button", { name: "Choose Mobile" }).click();
    await page.waitForURL(/\/profiles/);
    await page.getByRole("button", { name: /Add Profile/ }).click();
    await page.getByPlaceholder("Profile name").fill("Tester");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await page.getByRole("button", { name: "T", exact: true }).click();
    await page.waitForURL(/\/browse/);

    const userId = await findUserIdByEmail(email);
    expect(await countRows("Profile", "userId", userId)).toBe(1);

    await page.goto("/account");
    await page.getByRole("button", { name: "Delete account" }).click();

    // Wrong password: refused, account untouched.
    await page.getByLabel("Your password").fill("definitely-wrong");
    await page.getByRole("button", { name: "Permanently delete my account" }).click();
    await expect(page.getByText("That password is incorrect.")).toBeVisible();
    expect(await userExists(email)).toBe(true);

    // Right password: gone, signed out, data removed.
    await page.getByLabel("Your password").fill(password);
    await page.getByRole("button", { name: "Permanently delete my account" }).click();
    await page.waitForURL(/\/goodbye$/);
    await expect(page.getByRole("heading", { name: "Your account has been deleted" })).toBeVisible();

    expect(await userExists(email)).toBe(false);
    expect(await countRows("Profile", "userId", userId)).toBe(0);

    // The old session is dead and the credentials no longer work.
    await page.goto("/browse");
    await expect(page).toHaveURL(/\/login/);
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill(password);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText("Invalid email or password.")).toBeVisible();
  });
});

test("the delete option shows on a normal profile and the account page is closed to a Kids profile", async ({ page }) => {
  await page.goto("/account");
  await expect(page.getByRole("heading", { name: "Delete account" })).toBeVisible();

  // Switch to the demo account's Kids profile (Junior).
  await page.goto("/profiles");
  await page.getByRole("button", { name: "J", exact: true }).click();
  await page.waitForURL(/\/browse/);
  // The whole account page is closed to a Kids profile, so there is nothing to delete from.
  await page.goto("/account");
  await expect(page).toHaveURL(/\/browse$/);
  await expect(page.getByRole("heading", { name: "Delete account" })).toHaveCount(0);
});
