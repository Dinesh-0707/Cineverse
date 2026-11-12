import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSession, getProfileId } from "@/lib/session";
import { httpsRedirectUrl } from "@/lib/https";
import {
  ADMIN_SUBDOMAIN_HEADER,
  getAdminHostname,
  getMainHostname,
  isAdminSubdomainBypassEnabled,
  resolveAdminRouting,
} from "@/lib/admin-routing";

// Signed-in pages that work without a plan. Browsing the catalogue does too
// (PROFILE_REQUIRED_PREFIXES): the plan is only asked for when someone tries
// to watch or buy a theatre ticket (SUBSCRIPTION_PREFIXES).
const AUTH_ONLY_ROUTES = ["/plans", "/activate", "/profiles", "/account"];
const PROFILE_REQUIRED_PREFIXES = ["/browse", "/watch", "/theatre", "/title", "/person"];
// "/theatre/" with the slash: a title's ticket pages, not the /theatre listing.
const SUBSCRIPTION_PREFIXES = ["/watch", "/theatre/"];
// /tv is the signed-out device's pairing screen, so a device that's already
// signed in has no reason to be there. /login and /signup stay reachable
// while signed in, so someone can switch to a different account.
const AUTH_PAGES = ["/tv"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never serve anything over plain http: send it to the https address first.
  const secureUrl = httpsRedirectUrl({
    forwardedProto: request.headers.get("x-forwarded-proto"),
    host: request.headers.get("host"),
    pathname,
    search: request.nextUrl.search,
    production: process.env.NODE_ENV === "production",
  });
  if (secureUrl) return NextResponse.redirect(secureUrl, 308);

  // Deliberately the Host header, not request.nextUrl.hostname — the
  // latter reflects the server's own address (e.g. "localhost"), not the
  // virtual host the client actually requested, so it can never match a
  // configured subdomain.
  const hostname = (request.headers.get("host") ?? "").split(":")[0];
  const adminHostname = getAdminHostname();
  const mainHostname = getMainHostname();

  const routing = resolveAdminRouting({
    hostname,
    pathname,
    adminHostname,
    mainHostname,
    bypassEnabled: isAdminSubdomainBypassEnabled(),
  });

  if (routing.kind === "blocked") {
    // The subdomain is configured and this isn't a dev/preview bypass —
    // don't serve admin UI on the main domain at all.
    return new NextResponse(null, { status: 404 });
  }

  const onAdminHost = hostname === adminHostname && !!adminHostname;
  const effectivePathname = routing.pathname;

  // A redirect fired while serving the admin subdomain must never target a
  // relative "/login"-style path — pages like /login and /browse only exist
  // on the main app, not under the subdomain's rewritten /admin/* tree.
  const redirectUrl = (path: string) =>
    onAdminHost
      ? new URL(path, `${request.nextUrl.protocol}//${mainHostname}`)
      : new URL(path, request.url);

  const session = await getSession();

  const isAdminRoute = effectivePathname.startsWith("/admin");
  const isProfileRequired = PROFILE_REQUIRED_PREFIXES.some((p) =>
    effectivePathname.startsWith(p)
  );
  const isSubscriptionRoute = SUBSCRIPTION_PREFIXES.some((p) =>
    effectivePathname.startsWith(p)
  );
  const isAuthOnlyRoute = AUTH_ONLY_ROUTES.includes(effectivePathname);
  const isAuthPage = AUTH_PAGES.includes(effectivePathname);

  const needsAuth =
    isAdminRoute || isProfileRequired || isAuthOnlyRoute;

  if (needsAuth && !session?.userId) {
    return NextResponse.redirect(redirectUrl("/login"));
  }

  if (isAdminRoute && session?.role !== "ADMIN") {
    return NextResponse.redirect(redirectUrl("/browse"));
  }

  // Trying to watch without a plan: offer the plans, then come back here.
  if (isSubscriptionRoute && session?.subscriptionStatus !== "ACTIVE") {
    const plans = redirectUrl("/plans");
    plans.searchParams.set("next", effectivePathname + request.nextUrl.search);
    return NextResponse.redirect(plans);
  }

  if (isProfileRequired) {
    const profileId = await getProfileId();
    if (!profileId) {
      return NextResponse.redirect(redirectUrl("/profiles"));
    }
  }

  if (isAuthPage && session?.userId) {
    return NextResponse.redirect(redirectUrl("/browse"));
  }

  if (routing.kind === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = routing.pathname;
    const headers = new Headers(request.headers);
    headers.set(ADMIN_SUBDOMAIN_HEADER, "1");
    return NextResponse.rewrite(url, { request: { headers } });
  }

  return NextResponse.next();
}

// SECURITY NOTE: this matcher excludes "/api/*" entirely, so none of the
// auth/subscription/admin-role redirects or the admin-subdomain block above
// ever run for routes under src/app/api/. Any route added there (see
// src/app/api/admin/uploads/route.ts for the current example) MUST perform
// its own auth check (requireAdmin()/verifySession() from src/lib/dal.ts) —
// it will NOT inherit protection from this file.
export const config = {
  matcher: [
    "/((?!api|monitoring|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp)$).*)",
  ],
};
