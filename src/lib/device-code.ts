import { createHash, randomBytes, randomInt } from "crypto";

// No 0/O/1/I/L — a code read off a TV across the room and typed on a phone
// shouldn't depend on telling look-alike characters apart.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export const DEVICE_CODE_TTL_MS = 10 * 60 * 1000;

export function generateUserCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

export function formatUserCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// Accepts whatever a person types ("abcd 2345", "ABCD-2345") and returns the
// canonical stored form, or null if it can't possibly be a valid code.
export function normalizeUserCode(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned.length !== CODE_LENGTH) return null;
  for (const ch of cleaned) {
    if (!CODE_ALPHABET.includes(ch)) return null;
  }
  return cleaned;
}

// The secret the TV polls with. Only its hash is stored, so a database leak
// doesn't hand out tokens that can be redeemed for a session.
export function generatePollToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashPollToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function deviceLabelFromUserAgent(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/Tizen/i.test(ua)) return "Samsung TV";
  if (/Web0S|webOS/i.test(ua)) return "LG TV";
  if (/AFT[A-Z]|FireTV/i.test(ua)) return "Fire TV";
  if (/Android/i.test(ua) && /TV|Television/i.test(ua)) return "Android TV";
  if (/AppleTV|tvOS/i.test(ua)) return "Apple TV";
  if (/SMART-TV|SmartTV|HbbTV/i.test(ua)) return "Smart TV";
  if (/iPhone|iPad/i.test(ua)) return "iPhone or iPad";
  if (/Android/i.test(ua)) return "Android device";
  return "Web browser";
}
