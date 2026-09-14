"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import "./globals.css";

// Only triggers if the root layout itself throws while rendering — rare,
// but Next.js requires this file to have a fallback for that case, and it
// has to render its own <html>/<body> since the real layout never mounted.
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="max-w-md text-sm text-foreground/70">
          This has been reported. Please refresh the page.
        </p>
      </body>
    </html>
  );
}
