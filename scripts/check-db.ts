import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import ws from "ws";
import { PrismaClient } from "../src/generated/prisma/client";

// Mirrors src/lib/prisma.ts's adapter choice, so this checks the exact code
// path the app actually uses in whatever environment it's run.
const adapter = process.env.VERCEL
  ? (() => {
      neonConfig.webSocketConstructor = ws;
      return new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
    })()
  : new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// A fast pre-flight gate: fail here in seconds on a DB/config problem
// instead of discovering it much later, mid-way through the build or
// Playwright run.
prisma.user
  .count()
  .then((count) => console.log(`DB connection OK — ${count} users`))
  .catch((err) => {
    console.error("DB connection FAILED:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
