import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/session";
import { getAdminHostname, getMainHostname, isAdminSubdomainConfigured } from "@/lib/admin-routing";

// Reached when a session cookie decrypts successfully but is no longer
// valid — the account was deleted, or its sessionVersion has been bumped by
// a password change/reset or an admin force-logout. Clears the stale
// cookies before sending the visitor back to /login, so proxy.ts doesn't
// bounce them straight back to a protected route using the same dead
// session.
export async function GET(request: Request) {
  await deleteSession();

  const requestUrl = new URL(request.url);
  // Deliberately the Host header, not requestUrl.hostname — the latter
  // reflects the server's own address, not the virtual host the client
  // actually requested (see the identical fix/comment in src/proxy.ts).
  const hostname = (request.headers.get("host") ?? "").split(":")[0];
  const onAdminHost = isAdminSubdomainConfigured() && hostname === getAdminHostname();
  // /login doesn't exist under the admin subdomain's rewritten /admin/*
  // tree — bounce those visitors straight to the main app instead of
  // relying on proxy.ts to catch and re-redirect it on the next hop.
  const loginUrl = onAdminHost
    ? new URL("/login", `${requestUrl.protocol}//${getMainHostname()}`)
    : new URL("/login", requestUrl);

  return NextResponse.redirect(loginUrl);
}
