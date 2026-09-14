import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

const REDACTED = "[Filtered]";

// Matches field/header names that must never leave this app in an event:
// session JWTs, raw/hashed passwords, and OTP codes (forgot-password flow).
const SENSITIVE_KEY_PATTERN =
  /pass(word)?|token|jwt|secret|otp|authorization|cookie|session/i;

function scrubKeys<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj };
  for (const key of Object.keys(out)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      out[key as keyof T] = REDACTED as T[keyof T];
    }
  }
  return out;
}

function scrubHeaders(headers: unknown): unknown {
  if (!headers || typeof headers !== "object") return headers;
  return scrubKeys(headers as Record<string, unknown>);
}

function scrubRequestData(data: unknown): unknown {
  if (typeof data === "string") {
    // Form-encoded bodies (password/newPassword/otp fields from our auth forms).
    return data.replace(/([?&](?:[^=&]*pass[^=&]*|otp|token)=)[^&]*/gi, `$1${REDACTED}`);
  }
  if (data && typeof data === "object") {
    return scrubKeys(data as Record<string, unknown>);
  }
  return data;
}

// Shared by client/server/edge Sentry.init() configs so an event never
// leaves this app carrying a session JWT, a password, or an OTP — whether
// that would come from default request/cookie capture or from our own
// manual Sentry.captureException(err, { extra }) calls elsewhere.
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    if (event.request.headers) {
      event.request.headers = scrubHeaders(event.request.headers) as Record<string, string>;
    }
    if (event.request.cookies) {
      event.request.cookies = REDACTED as unknown as Record<string, string>;
    }
    if (event.request.data !== undefined) {
      event.request.data = scrubRequestData(event.request.data);
    }
  }

  if (event.extra) {
    event.extra = scrubKeys(event.extra);
  }

  if (event.contexts) {
    for (const key of Object.keys(event.contexts)) {
      const ctx = event.contexts[key];
      if (ctx && typeof ctx === "object") {
        event.contexts[key] = scrubKeys(ctx as Record<string, unknown>);
      }
    }
  }

  return event;
}

export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.data) {
    breadcrumb.data = scrubKeys(breadcrumb.data);
  }
  // Console breadcrumbs occasionally mirror a full log line (e.g. an error
  // object dump) that could embed something sensitive by accident — strip
  // rather than try to pattern-match arbitrary free text.
  if (breadcrumb.category === "console" && typeof breadcrumb.message === "string") {
    if (SENSITIVE_KEY_PATTERN.test(breadcrumb.message)) {
      breadcrumb.message = REDACTED;
    }
  }
  return breadcrumb;
}
