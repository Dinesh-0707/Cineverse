"use server";

import { headers } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { checkAuthRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { withErrorReporting } from "@/lib/monitoring";
import { getActiveProfileIsKids } from "@/lib/kids";
import {
  DEVICE_CODE_TTL_MS,
  deviceLabelFromUserAgent,
  formatUserCode,
  generatePollToken,
  generateUserCode,
  hashPollToken,
  normalizeUserCode,
} from "@/lib/device-code";

const RATE_LIMIT_MESSAGE = "Too many attempts. Please wait a minute and try again.";

export type StartDeviceLoginResult =
  | { userCode: string; pollToken: string; expiresAt: number }
  | { error: string };

// Called by the TV/device on /tv. Unauthenticated by design — the caller has
// no account yet — so it's IP rate-limited, and every code expires fast.
export const startDeviceLogin = withErrorReporting(
  "device.start",
  async function startDeviceLogin(): Promise<StartDeviceLoginResult> {
    const ip = await getClientIp();
    const { success } = await checkAuthRateLimit(`device-start:${ip}`);
    if (!success) return { error: RATE_LIMIT_MESSAGE };

    // Opportunistic cleanup so abandoned pairing attempts don't pile up.
    await prisma.deviceLogin.deleteMany({
      where: { expiresAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } },
    });

    const deviceLabel = deviceLabelFromUserAgent((await headers()).get("user-agent"));
    const pollToken = generatePollToken();
    const expiresAt = new Date(Date.now() + DEVICE_CODE_TTL_MS);

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateUserCode();
      try {
        await prisma.deviceLogin.create({
          data: {
            userCode: code,
            pollTokenHash: hashPollToken(pollToken),
            deviceLabel,
            expiresAt,
          },
        });
        return { userCode: formatUserCode(code), pollToken, expiresAt: expiresAt.getTime() };
      } catch (err) {
        // Two live codes collided (32^8 space, so vanishingly rare) — pick again.
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
        throw err;
      }
    }
    return { error: "Couldn't generate a code. Please try again." };
  }
);

export type DeviceActivateState =
  | { step: "confirm"; code: string; deviceLabel: string }
  | { step: "done"; deviceLabel: string }
  | { step: "enter"; error: string }
  | undefined;

// Step 1 on the phone: look the code up and show what's being signed in,
// without approving anything yet.
async function checkDeviceCode(formData: FormData): Promise<DeviceActivateState> {
  const session = await verifySession();
  // Linking a TV signs it into the whole account: not for a Kids profile.
  if (await getActiveProfileIsKids()) return { step: "enter", error: "Ask a grown-up to link a TV." };
  const { success } = await checkAuthRateLimit(`device-check:${session.userId}`);
  if (!success) return { step: "enter", error: RATE_LIMIT_MESSAGE };

  const code = normalizeUserCode(String(formData.get("code") ?? ""));
  if (!code) {
    return { step: "enter", error: "That doesn't look like a valid code. It's 8 letters and numbers." };
  }

  const login = await prisma.deviceLogin.findUnique({ where: { userCode: code } });
  if (!login || login.status !== "PENDING" || login.expiresAt < new Date()) {
    return { step: "enter", error: "That code wasn't found or has expired. Get a new one on your TV." };
  }

  return { step: "confirm", code, deviceLabel: login.deviceLabel };
}

// Step 2: the signed-in user explicitly approves. The TV's next poll turns
// this into a session for *this* user — hence the explicit confirmation,
// since anyone can show a victim a code of their own and ask them to type it.
async function approveDeviceLogin(formData: FormData): Promise<DeviceActivateState> {
  const session = await verifySession();
  // Linking a TV signs it into the whole account: not for a Kids profile.
  if (await getActiveProfileIsKids()) return { step: "enter", error: "Ask a grown-up to link a TV." };
  const { success } = await checkAuthRateLimit(`device-approve:${session.userId}`);
  if (!success) return { step: "enter", error: RATE_LIMIT_MESSAGE };

  const code = normalizeUserCode(String(formData.get("code") ?? ""));
  if (!code) return { step: "enter", error: "That code isn't valid. Try again." };

  const login = await prisma.deviceLogin.findUnique({ where: { userCode: code } });
  const claimed = await prisma.deviceLogin.updateMany({
    where: { userCode: code, status: "PENDING", expiresAt: { gt: new Date() } },
    data: { status: "APPROVED", userId: session.userId },
  });
  if (claimed.count !== 1 || !login) {
    return { step: "enter", error: "That code expired before it was approved. Get a new one on your TV." };
  }

  return { step: "done", deviceLabel: login.deviceLabel };
}

// One action for both steps so the form's useActionState always reflects the
// latest step — "intent" says whether this submit is a lookup or the approval.
export const activateDevice = withErrorReporting(
  "device.activate",
  async function activateDevice(
    _state: DeviceActivateState,
    formData: FormData
  ): Promise<DeviceActivateState> {
    return formData.get("intent") === "approve"
      ? approveDeviceLogin(formData)
      : checkDeviceCode(formData);
  }
);
