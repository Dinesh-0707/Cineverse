"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Root error boundary — catches any rendering error in a nested page/layout
// that doesn't define its own more specific error.tsx. This is what makes
// an unhandled client-side render crash actually reach Sentry, since
// instrumentation.ts's onRequestError only covers the server side.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-md text-sm text-foreground/70">
        This has been reported. Try again, or head back to browsing.
      </p>
      {error.digest && (
        <p className="font-mono text-xs text-foreground/50">Reference: {error.digest}</p>
      )}
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-background hover:bg-accent-2"
        >
          Try again
        </button>
        <a
          href="/browse"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface"
        >
          Back to Browse
        </a>
      </div>
    </div>
  );
}
