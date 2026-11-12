import "server-only";
import { headers } from "next/headers";
import { getClientIp } from "@/lib/client-ip";
import {
  HONEYPOT_FIELD,
  MIN_FILL_MS,
  STARTED_AT_FIELD,
  checkBotSignals,
} from "@/lib/bot-signals";
import { TURNSTILE_RESPONSE_FIELD, isTurnstileConfigured, verifyTurnstile } from "@/lib/turnstile";
import { reportError } from "@/lib/monitoring";

export type BotCheckResult =
  | { ok: true }
  | { ok: false; message: string; challenge?: boolean };

// Deliberately vague: telling a script WHICH check it tripped teaches it what
// to fake.
const GENERIC = "Something went wrong. Please reload the page and try again.";

// Lowering this to 0 is only for automated tests that fill forms instantly.
function minFillMs(): number {
  const raw = process.env.BOT_MIN_FILL_MS;
  const n = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : MIN_FILL_MS;
}

export async function checkForBots(
  formData: FormData,
  options: { requireCaptcha: boolean }
): Promise<BotCheckResult> {
  const userAgent = (await headers()).get("user-agent");
  const verdict = checkBotSignals({
    honeypot: formData.get(HONEYPOT_FIELD),
    startedAt: formData.get(STARTED_AT_FIELD),
    userAgent,
    minFillMs: minFillMs(),
  });
  if (!verdict.ok) return { ok: false, message: GENERIC };

  if (options.requireCaptcha && isTurnstileConfigured()) {
    const result = await verifyTurnstile(formData.get(TURNSTILE_RESPONSE_FIELD), await getClientIp());
    if (result === "failed") {
      return { ok: false, message: "Please complete the security check and try again.", challenge: true };
    }
    if (result === "unavailable") {
      reportError(new Error("Turnstile verification unavailable; letting the request through"), { flow: "bot.turnstile" });
    }
  }
  return { ok: true };
}
