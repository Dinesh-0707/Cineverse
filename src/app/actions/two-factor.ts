"use server";

import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireAdminAllowingSetup } from "@/lib/dal";
import { createSession } from "@/lib/session";
import { checkAccountRateLimit, checkAuthRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { logAdminAction } from "@/lib/audit";
import { withErrorReporting } from "@/lib/monitoring";
import { verifyPassword } from "@/lib/passwords";
import { generateSecret, otpauthUri, verifyTotp } from "@/lib/totp";
import {
  checkSecondFactor,
  decryptSecret,
  encryptSecret,
  generateBackupCodes,
  isAdminTwoFactorRequired,
} from "@/lib/two-factor";
import { TwoFactorCodeSchema, type TwoFactorSetupState } from "@/lib/definitions";

const RATE_MESSAGE = "Too many attempts. Please wait a minute and try again.";

async function limited(userId: string) {
  const ip = await getClientIp();
  const [byIp, byUser] = await Promise.all([
    checkAuthRateLimit(`2fa-settings:${ip}`),
    checkAccountRateLimit(`2fa-settings:${userId}`),
  ]);
  return !byIp.success || !byUser.success;
}

async function currentUser(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      sessionVersion: true,
      role: true,
      subscriptionStatus: true,
      twoFactorSecret: true,
      twoFactorEnabledAt: true,
      twoFactorLastStep: true,
    },
  });
}

// Signs out every OTHER session of this user (their sessionVersion moves on)
// while keeping the browser they are using signed in.
async function rotateSessions(userId: string) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { sessionVersion: { increment: 1 } },
    select: { id: true, role: true, subscriptionStatus: true, sessionVersion: true },
  });
  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });
}

// Step 1: make a secret and show it as a QR code. Nothing is switched on
// until step 2 proves the user's authenticator app produces matching codes.
export const beginTwoFactorSetup = withErrorReporting(
  "admin.2fa.begin",
  async function beginTwoFactorSetup(): Promise<TwoFactorSetupState> {
    const session = await requireAdminAllowingSetup();
    if (await limited(session.userId)) return { message: RATE_MESSAGE };

    const user = await currentUser(session.userId);
    if (user.twoFactorEnabledAt) return { message: "Two-factor sign-in is already on." };

    const secret = generateSecret();
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: encryptSecret(secret), twoFactorLastStep: null },
    });

    const qr = await QRCode.toDataURL(otpauthUri(secret, user.email), { margin: 1, width: 220 });
    return { step: "scan", secret, qr };
  }
);

// Step 2: the first code from the app turns 2FA on and hands out backup codes.
export const confirmTwoFactorSetup = withErrorReporting(
  "admin.2fa.confirm",
  async function confirmTwoFactorSetup(
    prev: TwoFactorSetupState,
    formData: FormData
  ): Promise<TwoFactorSetupState> {
    const session = await requireAdminAllowingSetup();
    if (await limited(session.userId)) return { ...prev, message: RATE_MESSAGE };

    const parsed = TwoFactorCodeSchema.safeParse({ code: formData.get("code") });
    if (!parsed.success) return { ...prev, errors: parsed.error.flatten().fieldErrors };

    const user = await currentUser(session.userId);
    if (user.twoFactorEnabledAt) return { message: "Two-factor sign-in is already on." };
    if (!user.twoFactorSecret) return { message: "Start the setup again." };

    const step = verifyTotp(decryptSecret(user.twoFactorSecret), parsed.data.code);
    if (step === null) {
      return { ...prev, errors: { code: ["That code isn't right. Check the time on your phone and try the next one."] } };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabledAt: new Date(), twoFactorLastStep: step },
    });
    const backupCodes = await generateBackupCodes(user.id);
    await rotateSessions(user.id);
    await logAdminAction(session, "2fa.enable", `Turned on two-factor sign-in for ${user.email}`);

    revalidatePath("/admin/security");
    return { step: "done", backupCodes };
  }
);

// Needs the password AND a current code, so someone at an unlocked laptop
// can't quietly switch it off. Not allowed while 2FA is mandatory.
export const disableTwoFactor = withErrorReporting(
  "admin.2fa.disable",
  async function disableTwoFactor(
    _prev: TwoFactorSetupState,
    formData: FormData
  ): Promise<TwoFactorSetupState> {
    const session = await requireAdminAllowingSetup();
    if (isAdminTwoFactorRequired()) {
      return { message: "Two-factor sign-in is required for administrators and can't be turned off." };
    }
    if (await limited(session.userId)) return { message: RATE_MESSAGE };

    const parsed = TwoFactorCodeSchema.safeParse({ code: formData.get("code") });
    const password = String(formData.get("password") ?? "");
    if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors };
    if (!password) return { errors: { password: ["Enter your password."] } };

    const user = await currentUser(session.userId);
    if (!user.twoFactorEnabledAt) return { message: "Two-factor sign-in is already off." };
    if (!(await verifyPassword(password, user.passwordHash))) {
      return { errors: { password: ["That password is incorrect."] } };
    }
    if (!(await checkSecondFactor(user, parsed.data.code))) {
      return { errors: { code: ["That code isn't right."] } };
    }

    await prisma.$transaction([
      prisma.twoFactorBackupCode.deleteMany({ where: { userId: user.id } }),
      prisma.user.update({
        where: { id: user.id },
        data: { twoFactorSecret: null, twoFactorEnabledAt: null, twoFactorLastStep: null },
      }),
    ]);
    await rotateSessions(user.id);
    await logAdminAction(session, "2fa.disable", `Turned off two-factor sign-in for ${user.email}`);

    revalidatePath("/admin/security");
    return { message: "Two-factor sign-in is now off." };
  }
);

export const regenerateBackupCodes = withErrorReporting(
  "admin.2fa.regenerate",
  async function regenerateBackupCodes(
    _prev: TwoFactorSetupState,
    formData: FormData
  ): Promise<TwoFactorSetupState> {
    const session = await requireAdminAllowingSetup();
    if (await limited(session.userId)) return { message: RATE_MESSAGE };

    const parsed = TwoFactorCodeSchema.safeParse({ code: formData.get("code") });
    if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors };

    const user = await currentUser(session.userId);
    if (!user.twoFactorEnabledAt) return { message: "Turn on two-factor sign-in first." };
    if (!(await checkSecondFactor(user, parsed.data.code))) {
      return { errors: { code: ["That code isn't right."] } };
    }

    const backupCodes = await generateBackupCodes(user.id);
    await logAdminAction(session, "2fa.backupCodes", `Generated new backup codes for ${user.email}`);
    return { step: "done", backupCodes };
  }
);
