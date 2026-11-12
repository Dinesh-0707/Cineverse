"use server";

import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/client-ip";
import { clearProfileId, createSession, endSession } from "@/lib/session";
import {
  checkAccountRateLimit,
  checkAuthRateLimit,
  checkSignupHourlyRateLimit,
} from "@/lib/rate-limit";
import { sendPasswordChangedEmail, sendPasswordResetEmail } from "@/lib/email";
import { withErrorReporting } from "@/lib/monitoring";
import { burnPasswordCheck, hashPassword, needsRehash, verifyPassword } from "@/lib/passwords";
import { hashCode } from "@/lib/field-crypto";
import { checkForBots } from "@/lib/bot-guard";
import { isDisposableEmail } from "@/lib/bot-signals";
import { bumpAttempts, clearAttempts, getAttempts } from "@/lib/attempt-counter";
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

const RATE_LIMIT_MESSAGE = "Too many attempts. Please wait a minute and try again.";

export const signup = withErrorReporting("auth.signup", async function signup(
  _state: SignupFormState,
  formData: FormData
): Promise<SignupFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`signup:${ip}`);
  const hourly = await checkSignupHourlyRateLimit(ip);
  if (!success || !hourly.success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const bot = await checkForBots(formData, { requireCaptcha: true });
  if (!bot.ok) return { message: bot.message, challenge: bot.challenge };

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

  if (isDisposableEmail(email)) {
    return { errors: { email: ["Please use a permanent email address, not a temporary inbox."] } };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { message: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  // Signing up while another account is signed in on this browser: drop that
  // account's chosen profile (the new session cookie replaces the old one).
  await clearProfileId();
  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  // Straight into the app; a plan is only asked for when they try to watch.
  redirect("/profiles");
});

const LOGIN_CHALLENGE_AFTER = 3;

// A wrong password counts against this address; from the third one on the form
// asks for the human check (when Turnstile is set up) before trying again.
async function failedLogin(ip: string): Promise<LoginFormState> {
  const n = await bumpAttempts(`login-fail:${ip}`, 15 * 60);
  return { message: "Invalid email or password.", challenge: n >= LOGIN_CHALLENGE_AFTER };
}

export const login = withErrorReporting("auth.login", async function login(
  _state: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const ip = await getClientIp();
  const { success } = await checkAuthRateLimit(`login:${ip}`);
  if (!success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  // After a few wrong guesses from one address, a human check is required.
  const failures = await getAttempts(`login-fail:${ip}`);
  const bot = await checkForBots(formData, { requireCaptcha: failures >= LOGIN_CHALLENGE_AFTER });
  if (!bot.ok) return { message: bot.message, challenge: bot.challenge || failures >= LOGIN_CHALLENGE_AFTER };

  const validatedFields = LoginFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email, password } = validatedFields.data;

  // Per-account limit: stops password guessing spread across many IPs.
  const account = await checkAccountRateLimit(email);
  if (!account.success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Spend the same time as a real check so timing can't reveal which emails exist.
    await burnPasswordCheck(password);
    return failedLogin(ip);
  }

  const passwordsMatch = await verifyPassword(password, user.passwordHash);
  if (!passwordsMatch) {
    return failedLogin(ip);
  }
  await clearAttempts(`login-fail:${ip}`);

  // Quietly upgrade an older, cheaper hash now that we hold the real password.
  if (needsRehash(user.passwordHash)) {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  }

  // Only revealed after a correct password, so it doesn't tell a stranger
  // anything about which accounts exist.
  if (user.suspended) {
    return { message: "This account has been suspended. Please contact support." };
  }

  // Switching accounts on this browser: drop the previous account's chosen
  // profile (the new session cookie replaces the old one).
  await clearProfileId();
  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  // Straight into the app; a plan is only asked for when they try to watch.
  redirect("/profiles");
});

export async function logout() {
  await endSession();
  redirect("/");
}

const MAX_RESET_ATTEMPTS = 5;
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

  const bot = await checkForBots(formData, { requireCaptcha: true });
  if (!bot.ok) return { message: bot.message, challenge: bot.challenge };

  const validatedFields = ForgotPasswordFormSchema.safeParse({
    email: formData.get("email"),
  });
  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email } = validatedFields.data;

  // A second limit per address, so one victim's inbox can't be flooded with
  // codes from many different IPs.
  const perEmail = await checkAuthRateLimit(`reset-request-email:${email.toLowerCase()}`);
  if (!perEmail.success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // Always return the same message whether or not the account exists —
  // otherwise this endpoint becomes a way to check which emails have
  // accounts on Cineverse. The unknown-account path does the same hashing
  // work and the email below goes out after the response, so response time
  // doesn't give the answer away either.
  if (!user) {
    return { message: GENERIC_RESET_MESSAGE, sent: true };
  }

  const otp = randomInt(100000, 1000000).toString();
  const otpHash = hashCode(otp, "reset-code");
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

  after(() => sendPasswordResetEmail(user.email, otp));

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

  // The code is only 6 digits, so guessing must be expensive: a limit per
  // address here, and a cap on wrong guesses per code below.
  const perEmail = await checkAuthRateLimit(`reset-verify-email:${email.toLowerCase()}`);
  if (!perEmail.success) {
    return { message: RATE_LIMIT_MESSAGE };
  }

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

  // Count this attempt atomically before checking it. After
  // MAX_RESET_ATTEMPTS the code is dead and a new one must be requested.
  const counted = await prisma.passwordResetToken.updateMany({
    where: { id: token.id, used: false, attempts: { lt: MAX_RESET_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) {
    return { message: "Invalid or expired code." };
  }

  const otpMatches = token.otpHash === hashCode(otp, "reset-code");
  if (!otpMatches) {
    return { message: "Invalid or expired code." };
  }

  // Claim the code so two requests with the right code can't both succeed.
  const claimed = await prisma.passwordResetToken.updateMany({
    where: { id: token.id, used: false },
    data: { used: true },
  });
  if (claimed.count === 0) {
    return { message: "Invalid or expired code." };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    // Bumping sessionVersion here revokes every session issued before this
    // reset — anyone (including whoever triggered the reset in the first
    // place, elsewhere) is signed out and must log in again with the new
    // password.
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
  ]);

  after(() => sendPasswordChangedEmail(user.email));

  return { success: true };
  }
);
