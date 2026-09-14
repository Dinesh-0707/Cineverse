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

async function main() {
  const start = Date.now();
  const count = await prisma.user.count();
  console.log(`DB connection OK — ${count} users, ${Date.now() - start}ms`);
}

main()
  .catch((err) => {
    console.error("DB connection FAILED");
    console.error("name:", err?.name);
    console.error("message:", err?.message);
    console.error("code:", err?.code);
    console.error("clientVersion:", err?.clientVersion);
    console.error("errorCode:", err?.errorCode);
    console.error("cause:", err?.cause);
    console.error("all own properties:", JSON.stringify(err, Object.getOwnPropertyNames(err ?? {}), 2));
    console.error("stack:", err?.stack);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
