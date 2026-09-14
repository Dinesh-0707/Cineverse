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
