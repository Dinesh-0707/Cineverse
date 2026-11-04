import { test, expect } from "@playwright/test";
import { rowsVisibleToOtherRoles, tablesWithoutRls } from "./db";

// Row Level Security is a second lock behind the app's own access checks: any
// database role other than the app's owner role must see nothing.
test.describe("row level security", () => {
  test("every table in the database has it switched on", async () => {
    // A failure here means a new table was added without it: run
    // `npm run db:rls` (and use `npm run db:push`, which does it for you).
    expect(await tablesWithoutRls()).toEqual([]);
  });

  test("a role that was granted read access still sees no rows", async () => {
    const sensitive = ["User", "PasswordResetToken", "TwoFactorBackupCode", "Profile", "WatchHistory", "Ticket", "AdminAuditLog", "DeviceLogin"];
    const seen = await rowsVisibleToOtherRoles(sensitive);
    for (const table of sensitive) expect(seen[table], table).toBe(0);
  });
});
