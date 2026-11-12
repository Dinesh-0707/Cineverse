import * as Sentry from "@sentry/nextjs";
import { checkEnvironment } from "@/lib/env";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // A production server must not start with a missing or weak session
    // secret or no database; other gaps are logged so they show up in the
    // deployment logs instead of being discovered by a customer.
    if (process.env.NODE_ENV === "production") {
      const { errors, warnings } = checkEnvironment(process.env);
      for (const w of warnings) console.warn(`[env] ${w}`);
      if (errors.length > 0) {
        throw new Error(`Refusing to start, bad environment: ${errors.join(" ")}`);
      }
    }

    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Hands every otherwise-uncaught error from Server Components, Route
// Handlers, Server Actions, and proxy.ts to Sentry — this is what covers
// "unhandled errors in Server Actions / API routes" without needing a
// try/catch at every call site.
export const onRequestError = Sentry.captureRequestError;
