// Shared by src/proxy.ts (edge runtime), Node-runtime Server
// Components/Actions, and e2e/admin-routing.spec.ts (plain Node, no Next.js
// bundler) — keep this file free of anything that isn't edge/plain-Node
// compatible: no "server-only" (Next aliases it internally at build time;
// outside that pipeline — e.g. Playwright's test loader — it doesn't
// resolve at all, since the real package isn't installed), no next/headers,
// no DB/Node-only imports.

// Set on the internal request when proxy.ts rewrites an admin-subdomain
// request into the /admin/* tree, so downstream Server Components/Actions
// (see src/lib/admin-path.ts) know to build links/redirects without the
// /admin prefix.
export const ADMIN_SUBDOMAIN_HEADER = "x-cineverse-admin-subdomain";

export function getAdminHostname(): string | undefined {
  return process.env.ADMIN_HOSTNAME || undefined;
}

export function getMainHostname(): string | undefined {
  return process.env.MAIN_HOSTNAME || undefined;
}

// The admin-subdomain feature (rewrite, main-domain 404, shared session
// cookie) is entirely opt-in: with either var unset, everything behaves
// exactly as it did before this feature existed — /admin served directly
// on whatever domain the app is already running on.
export function isAdminSubdomainConfigured(): boolean {
  return !!getAdminHostname() && !!getMainHostname();
}

// Lets local dev and Vercel preview deployments reach /admin/* directly,
// since neither has a real admin subdomain to point at. Gated on VERCEL_ENV
// rather than NODE_ENV: Vercel runs `next build` (NODE_ENV=production) for
// preview deployments too, so NODE_ENV alone can't tell preview apart from
// production and would leave this silently enabled there.
export function isAdminSubdomainBypassEnabled(): boolean {
  return process.env.ADMIN_SUBDOMAIN_BYPASS === "true" && process.env.VERCEL_ENV !== "production";
}

// For links *into* the admin section from regular consumer-app pages (e.g.
// Navbar's "Admin" link), which need a cross-origin absolute URL once the
// subdomain is live, rather than a same-origin relative path.
export function getAdminEntryHref(): string {
  if (!isAdminSubdomainConfigured() || isAdminSubdomainBypassEnabled()) {
    return "/admin";
  }
  return `https://${getAdminHostname()}/`;
}

// Reachable identically regardless of hostname — it only clears a stale
// cookie and bounces to /login, so it must never get admin-prefixed by the
// subdomain rewrite. dal.ts's verifySession() redirects here on a revoked
// session from code that has no idea which hostname served it, so rewriting
// this to /admin/session-error (a route that doesn't exist) would break
// that flow specifically for admin-subdomain visitors.
export const ADMIN_SUBDOMAIN_REWRITE_EXCLUDE = ["/session-error"];

export type AdminRoutingDecision =
  | { kind: "blocked" }
  | { kind: "rewrite"; pathname: string }
  | { kind: "pass"; pathname: string };

// The pure hostname/path decision proxy.ts's rewrite is built on, pulled out
// so it's testable without constructing a real NextRequest/edge runtime.
// Takes every input explicitly rather than reading env/headers itself.
export function resolveAdminRouting(params: {
  hostname: string;
  pathname: string;
  adminHostname: string | undefined;
  mainHostname: string | undefined;
  bypassEnabled: boolean;
}): AdminRoutingDecision {
  const { hostname, pathname, adminHostname, mainHostname, bypassEnabled } = params;
  const subdomainConfigured = !!adminHostname && !!mainHostname;
  const onAdminHost = subdomainConfigured && hostname === adminHostname;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!onAdminHost && isAdminPath && subdomainConfigured && !bypassEnabled) {
    return { kind: "blocked" };
  }

  if (onAdminHost && !ADMIN_SUBDOMAIN_REWRITE_EXCLUDE.includes(pathname)) {
    return { kind: "rewrite", pathname: pathname === "/" ? "/admin" : `/admin${pathname}` };
  }

  return { kind: "pass", pathname };
}
