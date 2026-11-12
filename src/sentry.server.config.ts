import * as Sentry from "@sentry/nextjs";
import { sentryEnvironment, sentryIgnoreErrors, sentryRelease } from "@/lib/sentry-options";
import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry-scrub";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: !!process.env.SENTRY_DSN,
  environment: sentryEnvironment,
  release: sentryRelease,
  ignoreErrors: sentryIgnoreErrors,
  tracesSampleRate: 0.1,
  // Default is already false, set explicitly so this never silently starts
  // attaching cookies/request bodies to events on an SDK upgrade — that's
  // exactly where a session JWT or a submitted password/OTP would leak in.
  sendDefaultPii: false,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
});
