import { chromium, type FullConfig } from "@playwright/test";
import path from "path";

async function loginAndPickProfile(
  baseURL: string,
  email: string,
  password: string,
  profileName: string,
  storagePath: string
) {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto(`${baseURL}/login`);
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();

  await page.waitForURL(/\/profiles|\/browse|\/plans/);

  if (page.url().includes("/profiles")) {
    const profileForm = page.locator("form").filter({ hasText: profileName }).first();
    await profileForm.getByRole("button").click();
    await page.waitForURL(/\/browse/);
  }

  await page.context().storageState({ path: storagePath });
  await browser.close();
}

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL || "http://localhost:3000";

  await loginAndPickProfile(
    baseURL,
    "demo@cineverse.com",
    "demo1234",
    "Alex",
    path.join(__dirname, ".auth/user.json")
  );

  await loginAndPickProfile(
    baseURL,
    "admin@cineverse.com",
    "admin1234",
    "Admin",
    path.join(__dirname, ".auth/admin.json")
  );
}
