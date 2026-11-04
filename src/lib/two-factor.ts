import "server-only";
import { createHmac, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
import { verifyTotp } from "@/lib/totp";
import { decryptField, encryptField } from "@/lib/field-crypto";

// Keys are derived from a master secret with one HMAC per purpose. The master
// is ENCRYPTION_KEY when set, otherwise SESSION_SECRET (see field-crypto.ts).
function deriveKey(purpose: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  return createHmac("sha256", secret).update(`cineverse:${purpose}`).digest();
}

// ---- secret at rest (AES-256-GCM, see field-crypto.ts) ---------------------

export function encryptSecret(plain: string): string {
  return encryptField(plain, "2fa-secret");
}

export function decryptSecret(stored: string): string {
  return decryptField(stored, "2fa-secret");
}

// ---- the "password was right, now the code" step --------------------------

import { SECURE_COOKIES, cookieName, expiredCookieOptions } from "@/lib/cookie-policy";

const PENDING_COOKIE = cookieName("twofa_pending");
const PENDING_SECONDS = 5 * 60;

export async function setPendingLogin(userId: string, sessionVersion: number) {
  const token = await new SignJWT({ purpose: "2fa-login", sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${PENDING_SECONDS}s`)
    .sign(deriveKey("2fa-pending"));
  const store = await cookies();
  store.set(PENDING_COOKIE, token, {
    httpOnly: true,
    secure: SECURE_COOKIES,
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_SECONDS,
  });
}

export async function readPendingLogin(): Promise<{ userId: string; sessionVersion: number } | null> {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, deriveKey("2fa-pending"), { algorithms: ["HS256"] });
    if (payload.purpose !== "2fa-login" || typeof payload.sub !== "string" || typeof payload.sv !== "number") {
      return null;
    }
    return { userId: payload.sub, sessionVersion: payload.sv };
  } catch {
    return null;
  }
}

export async function clearPendingLogin() {
  (await cookies()).set({ name: PENDING_COOKIE, ...expiredCookieOptions() });
}

// ---- backup codes ----------------------------------------------------------

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const BACKUP_CODE_COUNT = 8;

function hashBackupCode(code: string): string {
  return createHmac("sha256", deriveKey("2fa-backup")).update(normalizeBackupCode(code)).digest("hex");
}

export function normalizeBackupCode(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

export function looksLikeBackupCode(input: string): boolean {
  return normalizeBackupCode(input).length === 10 && !/^\d{6}$/.test(input.replace(/\s/g, ""));
}

function randomBackupCode(): string {
  let raw = "";
  for (let i = 0; i < 10; i++) raw += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

// Replaces any existing codes and returns the new ones in plain text: this is
// the only time they are ever shown.
export async function generateBackupCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: BACKUP_CODE_COUNT }, randomBackupCode);
  await prisma.$transaction([
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
    prisma.twoFactorBackupCode.createMany({
      data: codes.map((c) => ({ userId, codeHash: hashBackupCode(c) })),
    }),
  ]);
  return codes;
}

// ---- checking a code -------------------------------------------------------

type TwoFactorUser = {
  id: string;
  twoFactorSecret: string | null;
  twoFactorLastStep: number | null;
};

// True when `input` is a valid authenticator code (not used before) or an
// unused backup code. A backup code is burned on use.
export async function checkSecondFactor(user: TwoFactorUser, input: string): Promise<boolean> {
  if (!user.twoFactorSecret) return false;

  if (looksLikeBackupCode(input)) {
    const used = await prisma.twoFactorBackupCode.updateMany({
      where: { userId: user.id, codeHash: hashBackupCode(input), usedAt: null },
      data: { usedAt: new Date() },
    });
    return used.count === 1;
  }

  const step = verifyTotp(decryptSecret(user.twoFactorSecret), input, {
    lastStep: user.twoFactorLastStep,
  });
  if (step === null) return false;

  // Claim the step atomically so the same code can't be accepted twice,
  // even by two requests racing each other.
  const claimed = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [{ twoFactorLastStep: null }, { twoFactorLastStep: { lt: step } }],
    },
    data: { twoFactorLastStep: step },
  });
  return claimed.count === 1;
}

export function isAdminTwoFactorRequired(): boolean {
  return process.env.ADMIN_2FA_REQUIRED === "true";
}


