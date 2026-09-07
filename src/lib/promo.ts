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
