import "dotenv/config";
import { Pool } from "pg";

// Prisma's generated client (src/generated/prisma) is ESM-only and trips
// over Playwright's CJS-targeting test bundler ("Cannot use 'import.meta'
// outside a module"), unlike tsx (used by scripts/check-db.ts and
// prisma/seed.ts), which handles it fine. These tests only need two simple
// lookups, so talk to Postgres directly instead.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function findUserIdByEmail(email: string): Promise<string> {
  const { rows } = await pool.query('SELECT id FROM "User" WHERE email = $1', [email]);
  if (!rows[0]) throw new Error(`No user found for ${email}`);
  return rows[0].id as string;
}

export async function setLatestResetTokenHash(userId: string, otpHash: string): Promise<void> {
  await pool.query(
    'UPDATE "PasswordResetToken" SET "otpHash" = $1 WHERE "userId" = $2 AND used = false',
    [otpHash, userId]
  );
}

export async function userExists(email: string): Promise<boolean> {
  const { rows } = await pool.query('SELECT 1 FROM "User" WHERE email = $1', [email]);
  return rows.length > 0;
}

export async function countRows(table: "Profile" | "PromoCode", userColumn: string, userId: string): Promise<number> {
  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM "${table}" WHERE "${userColumn}" = $1`, [userId]);
  return rows[0].n as number;
}

export async function deleteUserByEmail(email: string): Promise<void> {
  await pool.query('DELETE FROM "User" WHERE email = $1', [email]);
}

// A ready-to-use account (active subscription, one profile) created straight
// in the database, for tests that need a specific role or state.
export async function createTestUser(opts: { email: string; password: string; role: "USER" | "ADMIN"; name?: string; status?: "ACTIVE" | "NONE" }) {
  // Deliberately an OLD-style bcrypt hash, like accounts made before the move to
  // scrypt, so tests can prove those still sign in and get upgraded.
  const bcrypt = (await import("bcryptjs")).default;
  const hash = await bcrypt.hash(opts.password, 10);
  const id = `e2e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  await pool.query(
    `INSERT INTO "User" (id, email, "passwordHash", name, role, "subscriptionStatus", "subscriptionPlan")
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, opts.email, hash, opts.name ?? "E2E Admin", opts.role, opts.status ?? "ACTIVE", opts.status === "NONE" ? null : "Premium"]
  );
  await pool.query(
    `INSERT INTO "Profile" (id, "userId", name, "avatarColor") VALUES ($1, $2, 'Main', '#e8b923')`,
    [`${id}-p`, id]
  );
  return id;
}

export async function tablesWithoutRls(): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity ORDER BY 1`
  );
  return rows.map((r) => r.relname as string);
}

// What a database role that has been granted SELECT on everything can read,
// run inside a transaction that is always rolled back (nothing is created).
export async function rowsVisibleToOtherRoles(tables: string[]): Promise<Record<string, number>> {
  const client = await pool.connect();
  const seen: Record<string, number> = {};
  try {
    await client.query("BEGIN");
    await client.query("CREATE ROLE rls_probe_e2e NOLOGIN");
    await client.query("GRANT USAGE ON SCHEMA public TO rls_probe_e2e");
    await client.query("GRANT SELECT ON ALL TABLES IN SCHEMA public TO rls_probe_e2e");
    await client.query("GRANT rls_probe_e2e TO current_user");
    await client.query("SET LOCAL ROLE rls_probe_e2e");
    for (const t of tables) {
      const { rows } = await client.query(`SELECT count(*)::int AS n FROM public."${t}"`);
      seen[t] = rows[0].n as number;
    }
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
  return seen;
}

export async function getPasswordHash(email: string): Promise<string> {
  const { rows } = await pool.query('SELECT "passwordHash" FROM "User" WHERE email = $1', [email]);
  return rows[0].passwordHash as string;
}

export async function kidsTitleSlug(): Promise<string> {
  const { rows } = await pool.query(
    `SELECT t.slug FROM "Title" t
       JOIN "TitleGenre" tg ON tg."titleId" = t.id
       JOIN "Genre" g ON g.id = tg."genreId" AND g.name = 'Kids'
      WHERE t.status = 'PUBLISHED' AND t."releaseAt" <= now() ORDER BY t.slug LIMIT 1`
  );
  if (!rows[0]) throw new Error("No published Kids title in the database.");
  return rows[0].slug as string;
}

export async function titleIdBySlug(slug: string): Promise<string> {
  const { rows } = await pool.query('SELECT id FROM "Title" WHERE slug = $1', [slug]);
  return rows[0].id as string;
}

export async function playableMovieSlug(): Promise<string> {
  const { rows } = await pool.query(
    `SELECT slug FROM "Title" WHERE type = 'MOVIE' AND "theatreRelease" = false AND status = 'PUBLISHED' AND "releaseAt" <= now() ORDER BY slug LIMIT 1`
  );
  if (!rows[0]) throw new Error("No playable movie in the database.");
  return rows[0].slug as string;
}

export async function liveTheatreSlug(): Promise<string> {
  const { rows } = await pool.query(
    `SELECT t.slug FROM "Title" t WHERE t."theatreRelease" = true AND t.status = 'PUBLISHED' AND t."releaseAt" <= now() ORDER BY t.slug LIMIT 1`
  );
  if (!rows[0]) throw new Error("No live Theatre title.");
  return rows[0].slug as string;
}

export async function ticketCount(userId: string): Promise<number> {
  const { rows } = await pool.query(
    'SELECT count(*)::int AS n FROM "Ticket" tk JOIN "Profile" p ON p.id = tk."profileId" WHERE p."userId" = $1',
    [userId]
  );
  return rows[0].n as number;
}

export async function createPromo(opts: { code: string; ownerUserId?: string; maxRedemptions?: number }) {
  await pool.query(
    `INSERT INTO "PromoCode" (id, code, "discountPercent", active, "maxRedemptions", "ownerUserId")
     VALUES ($1, $2, 20, true, $3, $4)`,
    [`e2ep${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, opts.code, opts.maxRedemptions ?? null, opts.ownerUserId ?? null]
  );
}

export async function promoRedemptions(code: string): Promise<number> {
  const { rows } = await pool.query('SELECT "redemptionCount" AS n FROM "PromoCode" WHERE code = $1', [code]);
  return rows[0].n as number;
}

export async function appliedPromo(email: string): Promise<string | null> {
  const { rows } = await pool.query('SELECT "appliedPromoCode" AS c FROM "User" WHERE email = $1', [email]);
  return rows[0].c as string | null;
}

export async function deletePromo(code: string): Promise<void> {
  await pool.query('DELETE FROM "PromoCode" WHERE code = $1', [code]);
}
