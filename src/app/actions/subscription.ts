"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { createSession, getSession } from "@/lib/session";
import { findPlan } from "@/lib/plans";
import { findValidPromo } from "@/lib/promo";
import { ensureReferralCode } from "@/lib/referral";
import { createNotification } from "@/lib/notifications";
import { withErrorReporting } from "@/lib/monitoring";

export async function generateReferralCode() {
  const session = await verifySession();
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) throw new Error("User not found.");
  await ensureReferralCode(user.id, user.email);
  revalidatePath("/account");
}

export async function validatePromoCode(code: string) {
  const promo = await findValidPromo(code);
  // Your own referral code is for other people — subscribe() ignores it, so
  // don't advertise it as valid here either.
  const session = await getSession();
  if (!promo || (session?.userId && promo.ownerUserId === session.userId)) {
    return { valid: false as const, message: "That code isn't valid or has expired." };
  }
  return { valid: true as const, code: promo.code, discountPercent: promo.discountPercent };
}

export const subscribe = withErrorReporting("subscription.subscribe", async function subscribe(
  formData: FormData
) {
  const session = await verifySession();
  const planId = formData.get("plan");
  const cycle = formData.get("cycle") === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const promoInput = formData.get("promoCode");

  const plan = typeof planId === "string" ? findPlan(planId) : undefined;
  if (!plan) {
    throw new Error("Invalid plan selected.");
  }

  let promo =
    typeof promoInput === "string" && promoInput.trim() ? await findValidPromo(promoInput) : null;

  // Self-referral doesn't count.
  if (promo && promo.ownerUserId === session.userId) promo = null;

  if (promo) {
    // Claim the redemption atomically: the WHERE re-checks the limit at
    // update time, so two people checking out at once can't both take the
    // last remaining use (a read-then-increment could let both through).
    const claimed = await prisma.promoCode.updateMany({
      where: {
        id: promo.id,
        active: true,
        ...(promo.maxRedemptions ? { redemptionCount: { lt: promo.maxRedemptions } } : {}),
      },
      data: { redemptionCount: { increment: 1 } },
    });
    if (claimed.count !== 1) promo = null;
  }

  let planLabel = cycle === "ANNUAL" ? `${plan.name} — Annual` : plan.name;
  if (promo) {
    planLabel += ` (${promo.code}: -${promo.discountPercent}%)`;
    if (promo.ownerUserId && promo.ownerUserId !== session.userId) {
      await createNotification(
        promo.ownerUserId,
        "REFERRAL",
        "Your referral code was used! 🎉",
        `Someone just subscribed using ${promo.code}. Thanks for spreading the word.`,
        "/account"
      );
    }
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: {
      subscriptionStatus: "ACTIVE",
      subscriptionPlan: planLabel,
      appliedPromoCode: promo?.code ?? undefined,
    },
  });

  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  redirect("/profiles");
});

export const cancelSubscription = withErrorReporting(
  "subscription.cancel",
  async function cancelSubscription() {
    const session = await verifySession();

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { subscriptionStatus: "CANCELED" },
    });

    await createSession({
      userId: user.id,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus,
      sessionVersion: user.sessionVersion,
    });

    revalidatePath("/account");
  }
);

export const reactivateSubscription = withErrorReporting(
  "subscription.reactivate",
  async function reactivateSubscription() {
  const session = await verifySession();

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) throw new Error("User not found.");

  const updated = await prisma.user.update({
    where: { id: session.userId },
    data: { subscriptionStatus: "ACTIVE" },
  });

  await createSession({
    userId: updated.id,
    role: updated.role,
    subscriptionStatus: updated.subscriptionStatus,
    sessionVersion: updated.sessionVersion,
  });

  revalidatePath("/account");
  }
);
