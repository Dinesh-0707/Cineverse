// Options shared by the client, server and edge Sentry.init() calls, so all
// three label events the same way. Read at build/run time from Vercel's
// system variables; locally they're simply undefined.
export const sentryEnvironment = process.env.VERCEL_ENV ?? process.env.NODE_ENV;

// Which deployment an error came from — lets Sentry say "first seen in
// release abc123" and match source maps. Falls back to nothing locally.
export const sentryRelease = process.env.VERCEL_GIT_COMMIT_SHA;

// Browser noise that is never an app bug.
export const sentryIgnoreErrors = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
  /^Load failed$/,
  /^Failed to fetch$/,
  /^NetworkError/,
];
