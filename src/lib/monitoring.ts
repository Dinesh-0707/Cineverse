import "server-only";
import { unstable_rethrow } from "next/navigation";
import * as Sentry from "@sentry/nextjs";

// Server Actions in this app often catch an error only to turn it into a
// friendly redirect/form-error state (see e.g. bookShowtimeTicket's
// seat-taken case) — Sentry's automatic instrumentation (src/instrumentation.ts)
// never sees those because the error never propagates uncaught. This is for
// exactly that gap: call it from inside a catch block to report before
// handling/rethrowing.
//
// unstable_rethrow lets Next's own control-flow "errors" (redirect,
// notFound, forbidden, unauthorized) continue through untouched instead of
// being reported as real failures.
export function reportError(err: unknown, context: { flow: string } & Record<string, unknown>): void {
  unstable_rethrow(err);
  const { flow, ...extra } = context;
  Sentry.captureException(err, { tags: { flow }, extra });
}

// Wraps a whole Server Action so any error it doesn't already handle itself
// is reported before propagating — the common case for actions with no
// pre-existing try/catch at all.
export function withErrorReporting<Args extends unknown[], R>(
  flow: string,
  fn: (...args: Args) => Promise<R>
): (...args: Args) => Promise<R> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (err) {
      reportError(err, { flow });
      throw err;
    }
  };
}

// An expected, user-facing failure ("that genre is still in use"). Unlike an
// ordinary Error it is not a bug, so it isn't reported to Sentry — and,
// crucially, in production Next replaces a thrown message with a generic one,
// so withActionResult below hands it back as a return value instead.
export class ActionError extends Error {}

export type ActionFailure = { error: string };

// Like withErrorReporting, for button-style actions (ConfirmForm): an
// ActionError becomes { error } for the page to show inline, and everything
// else is reported and rethrown as before.
export function withActionResult<Args extends unknown[]>(
  flow: string,
  fn: (...args: Args) => Promise<void>
): (...args: Args) => Promise<ActionFailure | void> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ActionError) return { error: err.message };
      reportError(err, { flow });
      throw err;
    }
  };
}
