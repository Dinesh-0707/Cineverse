"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { checkAuthRateLimit } from "@/lib/rate-limit";
import {
  LoginFormSchema,
  LoginFormState,
  SignupFormSchema,
  SignupFormState,
} from "@/lib/definitions";

async function getClientIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

const RATE_LIMIT_MESSAGE = "Too many attempts. Please wait a minute and try again.";

export async function signup(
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
  });

  redirect("/plans");
}

export async function login(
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
  });

  if (user.subscriptionStatus !== "ACTIVE") {
    redirect("/plans");
  }

  redirect("/profiles");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
