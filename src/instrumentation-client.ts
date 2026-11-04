import * as Sentry from "@sentry/nextjs";
import { sentryEnvironment, sentryIgnoreErrors, sentryRelease } from "@/lib/sentry-options";
import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry-scrub";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: sentryEnvironment,
  release: sentryRelease,
  ignoreErrors: sentryIgnoreErrors,
  tracesSampleRate: 0.1,
  // Default is already false, set explicitly so this never silently starts
  // attaching cookies/IPs to events on an SDK upgrade.
  sendDefaultPii: false,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
