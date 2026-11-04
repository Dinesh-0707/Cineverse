import * as Sentry from "@sentry/nextjs";
import { sentryEnvironment, sentryIgnoreErrors, sentryRelease } from "@/lib/sentry-options";
import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry-scrub";

// Used by src/proxy.ts (the edge-runtime request gate) and any route
// segment that opts into the edge runtime.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: !!process.env.SENTRY_DSN,
  environment: sentryEnvironment,
  release: sentryRelease,
  ignoreErrors: sentryIgnoreErrors,
  tracesSampleRate: 0.1,
  sendDefaultPii: false,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
});
