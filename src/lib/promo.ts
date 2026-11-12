import "server-only";
import { prisma } from "@/lib/prisma";

export async function findValidPromo(codeInput: string) {
  const code = codeInput.trim().toUpperCase();
  if (!code) return null;

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo) return null;
  if (!promo.active) return null;
  if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) return null;
  if (promo.maxRedemptions && promo.redemptionCount >= promo.maxRedemptions) return null;

  return promo;
}

// Uses up one redemption, atomically. Checking the limit and then adding one in
// two steps lets two people race past maxRedemptions; here the database only
// increments while the code is still active, unexpired and under its limit, and
// reports whether it did.
export async function redeemPromo(promoId: string): Promise<boolean> {
  const now = new Date();
  const result = await prisma.promoCode.updateMany({
    where: {
      id: promoId,
      active: true,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ maxRedemptions: null }, { redemptionCount: { lt: prisma.promoCode.fields.maxRedemptions } }] },
      ],
    },
    data: { redemptionCount: { increment: 1 } },
  });
  return result.count === 1;
}
