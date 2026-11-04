// Cheap, dependency-free signals that a form submission came from a script and
// not a person. None of these stops a determined attacker (a CAPTCHA does that,
// see turnstile.ts); together they remove the large amount of lazy, automated
// abuse. Pure, so they are easy to test.

export const MIN_FILL_MS = 1500; // a person can't read and fill a form faster
export const MAX_FILL_MS = 6 * 60 * 60 * 1000;

// Names of the hidden fields BotTrap adds to a form.
export const HONEYPOT_FIELD = "website";
export const STARTED_AT_FIELD = "formStartedAt";

// Clients that identify themselves as scripts or libraries rather than browsers.
const AUTOMATED_AGENT = /\b(curl|wget|httpie|python-requests|python-urllib|aiohttp|httpx|go-http-client|java\/|okhttp|apache-httpclient|libwww|scrapy|node-fetch|axios|undici|postmanruntime|insomnia)\b/i;

export function looksAutomated(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 8) return true; // browsers always send a real one
  return AUTOMATED_AGENT.test(userAgent);
}

// Throwaway-inbox domains that exist almost only to sign up for things.
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "guerrillamailblock.com", "sharklasers.com",
  "grr.la", "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org", "temp-mail.io",
  "tempmailo.com", "throwawaymail.com", "yopmail.com", "yopmail.net", "trashmail.com", "trashmail.net",
  "getnada.com", "dispostable.com", "maildrop.cc", "fakeinbox.com", "mailnesia.com", "mintemail.com",
  "spamgourmet.com", "mohmal.com", "emailondeck.com", "burnermail.io", "moakt.com", "tmpmail.org",
  "discard.email", "mytemp.email", "inboxkitten.com", "mail.tm", "tmail.ws", "minuteinbox.com",
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return false;
  // Also catch subdomains, e.g. anything.mailinator.com.
  return [...DISPOSABLE_DOMAINS].some((d) => domain === d || domain.endsWith(`.${d}`));
}

export type BotVerdict = { ok: true } | { ok: false; reason: "honeypot" | "too-fast" | "too-slow" | "missing-timer" | "automated-client" };

export function checkBotSignals(input: {
  honeypot: FormDataEntryValue | null;
  startedAt: FormDataEntryValue | null;
  userAgent: string | null | undefined;
  now?: number;
  minFillMs?: number;
}): BotVerdict {
  // Real people never see the trap field, so anything in it is a script.
  if (typeof input.honeypot === "string" && input.honeypot.trim() !== "") return { ok: false, reason: "honeypot" };
  if (looksAutomated(input.userAgent)) return { ok: false, reason: "automated-client" };

  const started = Number(input.startedAt);
  if (!Number.isFinite(started) || started <= 0) return { ok: false, reason: "missing-timer" };
  const elapsed = (input.now ?? Date.now()) - started;
  if (elapsed < (input.minFillMs ?? MIN_FILL_MS)) return { ok: false, reason: "too-fast" };
  if (elapsed > MAX_FILL_MS) return { ok: false, reason: "too-slow" };
  return { ok: true };
}
