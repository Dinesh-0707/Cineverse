import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import ws from "ws";
import { PrismaClient } from "../src/generated/prisma/client";

// Never logs the credential itself — just enough to tell "secret didn't
// arrive" apart from "secret arrived but the connection still failed".
const rawUrl = process.env.DATABASE_URL ?? "";
console.log(
  `DATABASE_URL: ${rawUrl ? `present, length=${rawUrl.length}, starts with "${rawUrl.slice(0, 13)}"` : "EMPTY / NOT SET"}`
);

// Mirrors src/lib/prisma.ts's adapter choice, so this checks the exact code
// path the app actually uses in whatever environment it's run.
const adapter = process.env.VERCEL
  ? (() => {
      neonConfig.webSocketConstructor = ws;
      return new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
    })()
  : new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const MAX_ATTEMPTS = 8;
const RETRY_DELAY_MS = 2000;

// Neon's free tier suspends the compute after a period of inactivity —
// CI runs are exactly the kind of infrequent access that triggers this. A
// raw TCP connection to a suspended compute can be refused outright on the
// first attempt while Neon wakes it back up, unlike the WebSocket/HTTP
// drivers which retry through this transparently. Retrying here both
// proves whether that's what's happening and doubles as a warm-up so the
// compute is already awake by the time the real Playwright run needs it.
async function main() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const start = Date.now();
    try {
      const count = await prisma.user.count();
      console.log(`DB connection OK (attempt ${attempt}) — ${count} users, ${Date.now() - start}ms`);
      return;
    } catch (err) {
      const e = err as { code?: string; message?: string };
      console.log(`Attempt ${attempt}/${MAX_ATTEMPTS} failed: ${e?.code ?? e?.message ?? err}`);
      if (attempt === MAX_ATTEMPTS) throw err;
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    }
  }
}

main()
  .catch((err) => {
    console.error("DB connection FAILED after all retries");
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
