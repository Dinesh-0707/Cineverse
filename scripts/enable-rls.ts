import "dotenv/config";
import pg from "pg";

// Turns on Row Level Security for every table in the public schema.
//
//   npx tsx scripts/enable-rls.ts           apply (safe to re-run)
//   npx tsx scripts/enable-rls.ts --check   only report; exit 1 if any table is missing it
//
// With RLS on and no policies, any database role other than the app's own
// owner role sees ZERO rows (default-deny), even if someone later grants it
// SELECT. The app is unaffected: it connects as the table owner, which
// bypasses RLS (Neon's owner role has BYPASSRLS), so there is deliberately no
// FORCE ROW LEVEL SECURITY and no policy for it.
//
// Prisma knows nothing about RLS, and `prisma db push` creates new tables
// without it, so `npm run db:push` runs this afterwards and CI runs --check.
const checkOnly = process.argv.includes("--check");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const quote = (id: string) => `"${id.replace(/"/g, '""')}"`;

async function main() {
  const { rows } = await pool.query<{ relname: string; relrowsecurity: boolean }>(
    `SELECT c.relname, c.relrowsecurity
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
      ORDER BY c.relname`
  );
  const missing = rows.filter((r) => !r.relrowsecurity).map((r) => r.relname);

  if (checkOnly) {
    if (missing.length) {
      console.error(`Row Level Security is OFF on ${missing.length} table(s): ${missing.join(", ")}`);
      console.error("Run: npx tsx scripts/enable-rls.ts");
      process.exit(1);
    }
    console.log(`Row Level Security is on for all ${rows.length} tables.`);
    return;
  }

  for (const table of missing) {
    await pool.query(`ALTER TABLE public.${quote(table)} ENABLE ROW LEVEL SECURITY`);
  }
  console.log(
    missing.length
      ? `Enabled Row Level Security on ${missing.length} table(s): ${missing.join(", ")}`
      : "Row Level Security was already on for every table."
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
