"use server";

import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { checkAuthRateLimit } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/email";
import { withErrorReporting } from "@/lib/monitoring";
import {
  ForgotPasswordFormSchema,
  ForgotPasswordFormState,
  LoginFormSchema,
  LoginFormState,
  ResetPasswordFormSchema,
  ResetPasswordFormState,
  SignupFormSchema,
  SignupFormState,
} from "@/lib/definitions";

const OTP_VALID_MINUTES = 10;

// Used as the rate-limit key below, so this must actually be the
// connecting client's IP, not something a client could set themselves —
// otherwise sending a fresh spoofed value per request would get a fresh
// rate-limit bucket every time. Verified against Vercel's own docs
// (vercel.com/docs/headers/request-headers): "If you are trying to use
// Vercel behind a proxy, we currently overwrite the X-Forwarded-For
// header and do not forward external IPs" — it's always a single,
// Vercel-observed value here, never a client-supplied one, so the direct
// read below (no comma-list parsing needed) is safe on this deployment.
// This assumption breaks only if the app is ever run somewhere other than
// Vercel, or behind an additional untrusted proxy in front of Vercel.
async function getClientIp() {
  const h = await headers();
  return h.get("x-forwarded-for") || h.get("x-real-ip") || "unknown";
}

const RATE_LIMIT_MESSAGE = "Too many attempts. Please wait a minute and try again.";

export const signup = withErrorReporting("auth.signup", async function signup(
  _state: SignupFormState,
  formData: FormData
): Promise<SignupFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`signup:${ip}`);
  if (!success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const validatedFields = SignupFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    agreeToTerms: formData.get("agreeToTerms") ?? undefined,
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { name, email, password } = validatedFields.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { message: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  redirect("/plans");
});

export const login = withErrorReporting("auth.login", async function login(
  _state: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`login:${ip}`);
  if (!success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const validatedFields = LoginFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email, password } = validatedFields.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { message: "Invalid email or password." };
  }

  const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
  if (!passwordsMatch) {
    return { message: "Invalid email or password." };
  }

  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  if (user.subscriptionStatus !== "ACTIVE") {
    redirect("/plans");
  }

  redirect("/profiles");
});

export async function logout() {
  await deleteSession();
  redirect("/");
}

const GENERIC_RESET_MESSAGE =
  "If an account exists for that email, we've sent a 6-digit code to it.";

export const requestPasswordReset = withErrorReporting(
  "auth.requestPasswordReset",
  async function requestPasswordReset(
    _state: ForgotPasswordFormState,
    formData: FormData
  ): Promise<ForgotPasswordFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`reset-request:${ip}`);
  if (!success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const validatedFields = ForgotPasswordFormSchema.safeParse({
    email: formData.get("email"),
  });
  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email } = validatedFields.data;
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return the same message whether or not the account exists —
  // otherwise this endpoint becomes a way to check which emails have
  // accounts on Cineverse.
  if (!user) {
    return { message: GENERIC_RESET_MESSAGE, sent: true };
  }

  const otp = randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_VALID_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, otpHash, expiresAt },
    }),
  ]);

  await sendPasswordResetEmail(user.email, otp);

  return { message: GENERIC_RESET_MESSAGE, sent: true };
  }
);

export const resetPassword = withErrorReporting(
  "auth.resetPassword",
  async function resetPassword(
    _state: ResetPasswordFormState,
    formData: FormData
  ): Promise<ResetPasswordFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`reset-verify:${ip}`);
  if (!success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const validatedFields = ResetPasswordFormSchema.safeParse({
    email: formData.get("email"),
    otp: formData.get("otp"),
    newPassword: formData.get("newPassword"),
  });
  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email, otp, newPassword } = validatedFields.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { message: "Invalid or expired code." };
  }

  const token = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, used: false, expiresAt: { gte: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!token) {
    return { message: "Invalid or expired code." };
  }

  const otpMatches = await bcrypt.compare(otp, token.otpHash);
  if (!otpMatches) {
    return { message: "Invalid or expired code." };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    // Bumping sessionVersion here revokes every session issued before this
    // reset — anyone (including whoever triggered the reset in the first
    // place, elsewhere) is signed out and must log in again with the new
    // password.
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
    prisma.passwordResetToken.update({ where: { id: token.id }, data: { used: true } }),
  ]);

  return { success: true };
  }
);
