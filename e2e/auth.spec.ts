import { test, expect } from "@playwright/test";

test.describe("signup", () => {
  test("blocks submission when Terms/Privacy consent is unchecked", async ({ page }) => {
    await page.goto("/signup");
    await page.getByPlaceholder("Full name").fill("E2E Tester");
    await page.getByPlaceholder("Email").fill(`e2e-${Date.now()}@example.com`);
    await page.getByPlaceholder("Password").fill("testpass123");
    await page.getByRole("button", { name: "Sign Up" }).click();

    await expect(page.getByText(/must agree to the Terms/i)).toBeVisible();
    await expect(page).toHaveURL(/\/signup/);
  });

  test("creates an account and goes straight into the app (no plan needed to browse)", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;
    await page.goto("/signup");
    await page.getByPlaceholder("Full name").fill("E2E Tester");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill("testpass123");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Sign Up" }).click();

    await expect(page).toHaveURL(/\/profiles/);
  });
});

test.describe("login", () => {
  test("shows an error for the wrong password", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Email").fill("admin@cineverse.com");
    await page.getByPlaceholder("Password").fill("definitely-wrong");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page.getByText("Invalid email or password.")).toBeVisible();
  });

  test("logs in successfully with the correct demo credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Email").fill("demo@cineverse.com");
    await page.getByPlaceholder("Password").fill("demo1234");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/profiles|\/browse/);
  });
});
