import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/passwords";

// One-time launch step: the seed data ships a public admin login
// (admin@cineverse.com / admin1234). This creates (or updates) YOUR real admin
// and signs the seeded one out.
//
//   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD='a long passphrase' \
//     npx tsx scripts/secure-admin.ts
//
// Add DEMOTE_SEEDED_ADMIN=true to also turn the seeded admin@cineverse.com
// into a normal user (recommended). Note this makes the e2e admin tests fail
// until they are pointed at the new credentials, so only do it against the
// production database.
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD.");
if (password.length < 12) throw new Error("Use a password of at least 12 characters.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const passwordHash = await hashPassword(password!);
  const user = await prisma.user.upsert({
    where: { email: email! },
    update: { passwordHash, role: "ADMIN", sessionVersion: { increment: 1 } },
    create: {
      email: email!,
      name: "Admin",
      passwordHash,
      role: "ADMIN",
      subscriptionStatus: "ACTIVE",
      subscriptionPlan: "Premium",
    },
  });
  const hasProfile = await prisma.profile.count({ where: { userId: user.id } });
  if (!hasProfile) {
    await prisma.profile.create({
      data: { userId: user.id, name: "Admin", avatarColor: "#e8b923" },
    });
  }
  console.log(`Admin ready: ${user.email}`);

  if (process.env.DEMOTE_SEEDED_ADMIN === "true" && email !== "admin@cineverse.com") {
    const res = await prisma.user.updateMany({
      where: { email: "admin@cineverse.com" },
      data: { role: "USER", sessionVersion: { increment: 1 } },
    });
    console.log(`Seeded admin demoted: ${res.count} account(s).`);
  }
}

main().finally(() => prisma.$disconnect());
