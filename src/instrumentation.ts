import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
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
