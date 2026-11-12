import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { hashPollToken } from "@/lib/device-code";
import { getClientIp } from "@/lib/client-ip";
import { checkPollRateLimit } from "@/lib/rate-limit";

// Polled by the TV while it shows its pairing code. Unauthenticated by
// design — the 256-bit poll token *is* the credential, and only its hash is
// stored — so unlike the login actions this isn't IP rate-limited (a 3s poll
// interval would trip any sane per-minute limit). Once a phone has approved
// the code, the next poll atomically flips it to CONSUMED and issues the
// session cookie, so a token can be redeemed exactly once.
//
// NOTE: src/proxy.ts's matcher excludes "/api/*", so nothing there guards
// this route — the token check below is the only gate.
export async function POST(request: Request) {
  // Generous (a TV polls every few seconds, and several can share one
  // home or office IP) but not unlimited. Answering "pending" keeps the TV
  // polling instead of showing an error.
  const { success } = await checkPollRateLimit(`device-poll:${await getClientIp()}`);
  if (!success) {
    return NextResponse.json({ status: "pending" }, { status: 429, headers: { "Retry-After": "10" } });
  }

  let pollToken: unknown;
  try {
    pollToken = (await request.json())?.pollToken;
  } catch {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }
  if (typeof pollToken !== "string" || pollToken.length < 20 || pollToken.length > 100) {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  const login = await prisma.deviceLogin.findUnique({
    where: { pollTokenHash: hashPollToken(pollToken) },
  });

  if (!login || login.status === "CONSUMED" || login.expiresAt < new Date()) {
    return NextResponse.json({ status: "expired" }, { status: 410 });
  }
  if (login.status === "PENDING" || !login.userId) {
    return NextResponse.json({ status: "pending" });
  }

  const claimed = await prisma.deviceLogin.updateMany({
    where: { id: login.id, status: "APPROVED" },
    data: { status: "CONSUMED" },
  });
  if (claimed.count !== 1) {
    return NextResponse.json({ status: "expired" }, { status: 410 });
  }

  const user = await prisma.user.findUnique({ where: { id: login.userId } });
  if (!user || user.suspended) {
    return NextResponse.json({ status: "expired" }, { status: 410 });
  }

  await createSession({
    userId: user.id,
    role: user.role,
    subscriptionStatus: user.subscriptionStatus,
    sessionVersion: user.sessionVersion,
  });

  return NextResponse.json({ status: "approved" });
}
