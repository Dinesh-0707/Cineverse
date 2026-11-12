import { test, expect } from "@playwright/test";

test("admin can reach the titles backoffice and see the catalog", async ({ page }) => {
  await page.goto("/admin/titles");
  await expect(page.getByRole("heading", { name: "Titles" })).toBeVisible();
  await expect(page.getByText("Crimson Horizon")).toBeVisible();
});

test("the admin sidebar offers only Access contents, Upload New, Analytics, Genres, Users, Promo codes, Collections, Audit log and Security", async ({ page }) => {
  // /admin itself lands on the first option.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/contents$/);

  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("link")).toHaveText(["Access contents", "Upload New", "Analytics", "Genres", "Users", "Promo codes", "Collections", "Audit log", "Security"]);
  for (const gone of ["Dashboard", "Titles"]) {
    await expect(nav.getByRole("link", { name: gone, exact: true })).toHaveCount(0);
  }
});

test("Access contents: hub, category list and detail screen follow the wireframe", async ({ page }) => {
  await page.goto("/admin/contents");
  await expect(page.getByRole("heading", { name: "Access contents" })).toBeVisible();
  for (const label of ["Movies", "Short Films", "Cartoons", "AI Clips"]) {
    await expect(page.getByRole("main").getByRole("link", { name: new RegExp(label) })).toBeVisible();
  }

  await page.getByRole("main").getByRole("link", { name: /^Movies/ }).click();
  await expect(page.getByRole("heading", { name: "Movies" })).toBeVisible();
  await expect(page.getByPlaceholder("Search")).toBeVisible();
  await expect(page.getByLabel("Filter by genre")).toBeVisible();

  await page.getByPlaceholder("Search").fill("Crimson Horizon");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("cell", { name: "Crimson Horizon" })).toBeVisible();

  await page.getByRole("link", { name: "Access", exact: true }).click();
  await expect(page.getByText("This movie is:")).toBeVisible();
  for (const label of ["Trailer", "Movie file", "Poster"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Save and Upload" })).toBeVisible();

  // The other categories use the same screens with their own wording.
  await page.goto("/admin/contents/ai-clips");
  await expect(page.getByRole("heading", { name: "AI Clips" })).toBeVisible();
});

test("Upload New: the form matches the wireframe and validates before saving", async ({ page }) => {
  await page.goto("/admin/upload");
  await expect(page.getByRole("heading", { name: "Upload New" })).toBeVisible();
  for (const label of ["Content type", "Title", "Cast", "Duration (minutes)", "Rating", "Languages available", "One-line story"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  for (const label of ["Trailer", "Movie file", "Poster"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }

  // Submitting an empty form shows the field errors and creates nothing.
  await page.getByRole("button", { name: "Save and upload" }).click();
  await expect(page.getByText("Title is required.")).toBeVisible();
  await expect(page.getByText("Select at least one genre.")).toBeVisible();
});

test("Analytics: filters narrow the numbers and the CSV export downloads", async ({ page }) => {
  await page.goto("/admin/analytics?range=90");
  await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
  for (const label of ["Views", "Unique viewers", "Est. watch time (hours)", "New accounts", "Active subscriptions", "Theatre tickets sold"]) {
    // "Views" is also a table column header, so take the first match.
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Top titles" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Crimson Horizon" })).toBeVisible();

  // Filtering to a content type with no views shows the empty state.
  await page.getByLabel("Content type").selectOption("SHORT_FILM");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/category=SHORT_FILM/);
  await expect(page.getByRole("cell", { name: "No views match these filters." })).toBeVisible();

  // Both exports are real CSV downloads for an admin.
  for (const kind of ["titles", "daily"]) {
    const res = await page.request.get(`/api/admin/analytics/export?range=90&kind=${kind}`);
    expect(res.ok()).toBe(true);
    expect(res.headers()["content-type"]).toContain("text/csv");
    expect(res.headers()["content-disposition"]).toContain(".csv");
  }
});

test("Publish and Unpublish: a throwaway title goes off and on for viewers", async ({ page, browser }) => {
  const name = `E2E status ${Date.now()}`;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  page.on("dialog", (d) => d.accept());

  // A real viewer (the regular demo user), to see what the admin's toggle does.
  const viewerContext = await browser.newContext({ storageState: "e2e/.auth/user.json" });
  const viewer = await viewerContext.newPage();
  const viewerSeesIt = async () => {
    await viewer.goto(`/title/${slug}`);
    // The page streams in behind a loading screen: wait until it has settled
    // into either the title or the 404, rather than checking once.
    const missing = viewer.getByRole("heading", { name: "This page could not be found." });
    const present = viewer.getByRole("heading", { name });
    await missing.or(present).first().waitFor();
    return present.isVisible();
  };

  let titleId = "";
  let deleted = false;
  try {
    await page.goto("/admin/upload");
    await page.locator('input[name="name"]').fill(name);
    await page.locator('input[name="genreIds"]').first().check();
    await page.locator('input[name="durationMinutes"]').fill("5");
    await page.locator('input[name="maturityRating"]').fill("U");
    await page.locator('input[name="description"]').fill("Throwaway title for the publish test.");
    await page.getByRole("button", { name: "Save and upload" }).click();
    await page.waitForURL(/\/admin\/contents\/movies\/[a-z0-9]+$/);
    titleId = page.url().split("/").pop()!;

    // New uploads start live.
    await expect(page.getByText("Published", { exact: true })).toBeVisible();
    expect(await viewerSeesIt()).toBe(true);

    await page.getByRole("button", { name: "Unpublish" }).click();
    await expect(page.getByText("Draft", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeVisible();
    expect(await viewerSeesIt()).toBe(false);

    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText("Published", { exact: true })).toBeVisible();
    expect(await viewerSeesIt()).toBe(true);

    // Delete is permanent and lands back on the list.
    await page.getByRole("button", { name: "Delete Movie" }).click();
    await page.waitForURL(/\/admin\/contents\/movies$/);
    deleted = true;
    expect(await viewerSeesIt()).toBe(false);
  } finally {
    if (titleId && !deleted) {
      await page.goto(`/admin/titles/${titleId}/edit`);
      await page.getByRole("button", { name: "Delete Title" }).click();
      // Deleting doesn't redirect — the edit page just re-renders as not found.
      // Wait for that, so ending the test (and closing the browser) can't cut
      // the delete off and leave the title behind.
      await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
    }
    await viewerContext.close();
  }
});

test("Genres: add, rename, duplicate check, and delete only when unused", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const stamp = Date.now().toString(36);
  const first = `E2E Genre ${stamp}`;
  const renamed = `E2E Renamed ${stamp}`;
  const row = (n: string) => page.getByRole("listitem").filter({ hasText: n });

  await page.goto("/admin/genres");
  await expect(page.getByRole("heading", { name: "Genres" })).toBeVisible();
  await expect(page.getByPlaceholder("New genre name")).toBeVisible();

  // A genre that titles use cannot be deleted.
  const used = page.getByRole("listitem").filter({ hasText: /[1-9]\d* titles?/ }).first();
  await expect(used.getByRole("button", { name: "Delete" })).toBeDisabled();

  try {
    await page.getByPlaceholder("New genre name").fill(first);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(row(first)).toContainText("0 titles");

    // Same name in a different case is a duplicate.
    await page.getByPlaceholder("New genre name").fill(first.toLowerCase());
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("A genre with that name already exists.")).toBeVisible();

    await row(first).getByRole("button", { name: "Rename" }).click();
    await page.getByLabel(`New name for ${first}`).fill(renamed);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(row(renamed)).toBeVisible();
    await expect(row(first)).toHaveCount(0);
  } finally {
    const target = (await row(renamed).count()) ? renamed : first;
    if (await row(target).count()) {
      await row(target).getByRole("button", { name: "Delete" }).click();
      await expect(row(target)).toHaveCount(0);
    }
  }
});

test("Users: search, status filter and the user detail actions", async ({ page }) => {
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();

  await page.getByPlaceholder("Search email").fill("demo@cineverse.com");
  await page.getByRole("button", { name: "Apply" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "demo@cineverse.com" });
  await expect(row).toHaveCount(1);

  await page.getByPlaceholder("Search email").fill("nobody-has-this-email");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("No users match that search.")).toBeVisible();

  // Another user's page offers all three actions.
  await page.goto("/admin/users?q=demo@cineverse.com");
  await row.getByRole("link", { name: "Open" }).click();
  await expect(page.getByRole("button", { name: /^(Suspend account|Lift suspension)$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Force logout everywhere" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Make|Remove) admin$/ })).toBeVisible();

  // Your own page can't suspend or demote you.
  await page.goto("/admin/users?q=admin@cineverse.com");
  await page.getByRole("link", { name: "Open" }).first().click();
  await expect(page.getByRole("button", { name: "Force logout everywhere" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Suspend account|Lift suspension|Make admin|Remove admin/ })).toHaveCount(0);
});

test("a failed admin action explains itself inline instead of crashing the page", async ({ page, context }) => {
  page.on("dialog", (d) => d.accept());
  const name = `E2E Stale ${Date.now().toString(36)}`;
  const row = (p: typeof page) => p.getByRole("listitem").filter({ hasText: name });

  await page.goto("/admin/genres");
  await page.getByPlaceholder("New genre name").fill(name);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(row(page)).toContainText("0 titles");

  // The same genre gets deleted from a second tab, so this page is now stale.
  const other = await context.newPage();
  other.on("dialog", (d) => d.accept());
  await other.goto("/admin/genres");
  await row(other).getByRole("button", { name: "Delete" }).click();
  await expect(row(other)).toHaveCount(0);
  await other.close();

  await row(page).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "refresh and try again" })).toBeVisible();
  // The page is still there, not replaced by the error screen.
  await expect(page.getByRole("heading", { name: "Genres" })).toBeVisible();
});

test("a missing page shows the friendly 404 with a way back", async ({ page }) => {
  await page.goto("/admin/contents/movies/does-not-exist");
  await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Access contents" })).toBeVisible();
});

test("the error-tracking check is admin-only and reports whether Sentry is connected", async ({ request }) => {
  const res = await request.get("/api/admin/sentry-test");
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(typeof body.enabled).toBe("boolean");
  expect(body).toHaveProperty("environment");
});
