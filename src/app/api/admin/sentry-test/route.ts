import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/dal";

// Admin-only check that error tracking is really connected: visit
// /api/admin/sentry-test while signed in as an admin, then look for the
// "Cineverse test event" in Sentry. `enabled: false` means the DSN
// environment variable isn't set on this deployment.
//
// NOTE: src/proxy.ts's matcher excludes "/api/*", so requireAdmin() below is
// the only gate.
export async function GET() {
  await requireAdmin();

  const enabled = !!process.env.SENTRY_DSN;
  if (enabled) {
    Sentry.captureMessage("Cineverse test event", "info");
    await Sentry.flush(2000);
  }
  return NextResponse.json({
    enabled,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  });
}
