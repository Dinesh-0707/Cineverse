"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { createSession, getSession } from "@/lib/session";
import { findPlan } from "@/lib/plans";
import { findValidPromo, redeemPromo } from "@/lib/promo";
import { ensureReferralCode } from "@/lib/referral";
import { createNotification } from "@/lib/notifications";
import { withErrorReporting } from "@/lib/monitoring";
import { blockKidsProfile } from "@/lib/kids";
import { getClientIp } from "@/lib/client-ip";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { safeReturnPath } from "@/lib/return-to";

export async function generateReferralCode() {
  const session = await verifySession();
  // Plans, billing and referrals belong to the account holder, never a Kids profile.
  await blockKidsProfile();
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) throw new Error("User not found.");
  await ensureReferralCode(user.id, user.email);
  revalidatePath("/account");
}

export async function validatePromoCode(code: string) {
  if (typeof code !== "string" || code.length > 40) {
    return { valid: false as const, message: "That code isn't valid or has expired." };
  }
  // Callable by anyone, and a valid answer reveals a real discount code, so
  // guessing codes has to be slow.
  const { success } = await checkPublicRateLimit(`promo:${await getClientIp()}`);
  if (!success) {
    return { valid: false as const, message: "Too many attempts. Please wait a minute and try again." };
  }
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
  // Plans, billing and referrals belong to the account holder, never a Kids profile.
  await blockKidsProfile();
  const planId = formData.get("plan");
  const cycle = formData.get("cycle") === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const promoInput = formData.get("promoCode");

  const plan = typeof planId === "string" ? findPlan(planId) : undefined;
  if (!plan) {
    throw new Error("Invalid plan selected.");
  }

  let promo =
    typeof promoInput === "string" && promoInput.trim().length <= 40 && promoInput.trim()
      ? await findValidPromo(promoInput)
      : null;

  // A promo code is a one-time discount for someone else's referral: you can't
  // use your own code, can't stack a second code on an account that already used
  // one, and can't re-submit this form to keep using it up.
  if (promo) {
    const me = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { appliedPromoCode: true },
    });
    if (promo.ownerUserId === session.userId || me?.appliedPromoCode) promo = null;
  }
  // Take the redemption atomically; if the limit was just reached, no discount.
  if (promo && !(await redeemPromo(promo.id))) promo = null;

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

  // Back to the title they were trying to watch, if that's how they got here.
  redirect(safeReturnPath(formData.get("next")) ?? "/profiles");
});

export const cancelSubscription = withErrorReporting(
  "subscription.cancel",
  async function cancelSubscription() {
    const session = await verifySession();
    // Plans, billing and referrals belong to the account holder, never a Kids profile.
    await blockKidsProfile();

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
  // Plans, billing and referrals belong to the account holder, never a Kids profile.
  await blockKidsProfile();

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) throw new Error("User not found.");
  // Only resumes a plan this account already had. Someone who never chose
  // one picks it on the plans page instead of getting a free "active" status.
  if (user.subscriptionStatus !== "CANCELED" || !user.subscriptionPlan) {
    redirect("/plans");
  }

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
