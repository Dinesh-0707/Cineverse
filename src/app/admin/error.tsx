"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Keeps an admin failure inside the admin layout (sidebar stays usable) and
// says what to do, instead of dropping to the viewer-facing error screen.
export default function AdminError({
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
    <div role="alert" className="max-w-md">
      <h1 className="text-xl font-semibold">That didn&apos;t work</h1>
      <p className="mt-2 text-sm text-[var(--admin-text-secondary)]">
        Something went wrong loading or saving this page. Nothing you didn&apos;t confirm was
        changed. Try again, and if it keeps happening, send support the reference below.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-[var(--admin-text-secondary)]">
          Reference: {error.digest}
        </p>
      )}
      <button
        onClick={reset}
        className="mt-4 rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
      >
        Try again
      </button>
    </div>
  );
}
