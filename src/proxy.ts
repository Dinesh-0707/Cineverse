import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSession, getProfileId } from "@/lib/session";

const AUTH_ONLY_ROUTES = ["/plans"];
const SUBSCRIPTION_ROUTES = ["/profiles", "/account"];
const PROFILE_REQUIRED_PREFIXES = ["/browse", "/watch", "/theatre"];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await getSession();

  const isAdminRoute = pathname.startsWith("/admin");
  const isProfileRequired = PROFILE_REQUIRED_PREFIXES.some((p) =>
    pathname.startsWith(p)
  );
  const isSubscriptionRoute =
    SUBSCRIPTION_ROUTES.includes(pathname) || isProfileRequired;
  const isAuthOnlyRoute = AUTH_ONLY_ROUTES.includes(pathname);
  const isAuthPage = AUTH_PAGES.includes(pathname);

  const needsAuth =
    isAdminRoute || isSubscriptionRoute || isAuthOnlyRoute;

  if (needsAuth && !session?.userId) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAdminRoute && session?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/browse", request.url));
  }

  if (
    isSubscriptionRoute &&
    !isAdminRoute &&
    session?.subscriptionStatus !== "ACTIVE"
  ) {
    return NextResponse.redirect(new URL("/plans", request.url));
  }

  if (isProfileRequired) {
    const profileId = await getProfileId();
    if (!profileId) {
      return NextResponse.redirect(new URL("/profiles", request.url));
    }
  }

  if (isAuthPage && session?.userId) {
    return NextResponse.redirect(new URL("/browse", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp)$).*)",
  ],
};
