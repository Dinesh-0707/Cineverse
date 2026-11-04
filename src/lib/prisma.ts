import "server-only";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import ws from "ws";
import { PrismaClient } from "@/generated/prisma/client";
import { withVerifiedTls } from "@/lib/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// The WebSocket-based Neon adapter exists to give Vercel's serverless
// functions connection pooling without exhausting Postgres' connection
// limit across many short-lived invocations. Outside Vercel (local dev, CI,
// tests) there's no such fleet of cold-starting functions — a single
// long-lived process — so it buys nothing there, while its WebSocket
// upgrade handshake is exactly the part that has proven unreliable in
// GitHub Actions specifically (confirmed via scripts/check-db.ts: queries
// failed inside @neondatabase/serverless's own WS handling with a blank
// error, every time, only in that environment). A plain TCP connection
// (@prisma/adapter-pg) has no such handshake and works everywhere normal
// Postgres egress works.
const adapter = process.env.VERCEL
  ? (() => {
      neonConfig.webSocketConstructor = ws;
      // Left exactly as configured: this driver talks over wss:// and is
      // verified separately, and changing it can't be tested outside Vercel.
      return new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
    })()
  : // Plain TCP Postgres: make the certificate check explicit (see database-url.ts).
    new PrismaPg({ connectionString: withVerifiedTls(process.env.DATABASE_URL!) });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
