import { test, expect } from "@playwright/test";

test("admin can reach the titles backoffice and see the catalog", async ({ page }) => {
  await page.goto("/admin/titles");
  await expect(page.getByRole("heading", { name: "Titles" })).toBeVisible();
  await expect(page.getByText("Crimson Horizon")).toBeVisible();
});

test("admin dashboard links to every backoffice section", async ({ page }) => {
  await page.goto("/admin");
  for (const label of ["Analytics", "Titles", "Genres", "Collections", "Users", "Promo Codes", "Audit Log"]) {
    await expect(page.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
});
