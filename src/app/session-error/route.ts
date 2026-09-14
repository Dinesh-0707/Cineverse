import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/session";

// Reached when a session cookie decrypts successfully but is no longer
// valid — the account was deleted, or its sessionVersion has been bumped by
// a password change/reset or an admin force-logout. Clears the stale
// cookies before sending the visitor back to /login, so proxy.ts doesn't
// bounce them straight back to a protected route using the same dead
// session.
export async function GET(request: Request) {
  await deleteSession();
  return NextResponse.redirect(new URL("/login", request.url));
}
