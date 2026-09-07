import "server-only";
import { prisma } from "@/lib/prisma";

export const REFERRAL_DISCOUNT_PERCENT = 20;

function randomSuffix() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function getMyReferralCode(userId: string) {
  return prisma.promoCode.findFirst({ where: { ownerUserId: userId } });
}

export async function ensureReferralCode(userId: string, userEmail: string) {
  const existing = await getMyReferralCode(userId);
  if (existing) return existing;

  const code = `REF-${randomSuffix()}`;
  return prisma.promoCode.create({
    data: {
      code,
      discountPercent: REFERRAL_DISCOUNT_PERCENT,
      active: true,
      ownerUserId: userId,
      ownerEmail: userEmail,
    },
  });
}
