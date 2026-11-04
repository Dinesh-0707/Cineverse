// Forcing HTTPS. Vercel already redirects http to https before a request ever
// reaches the app; this is the second lock for any other host or proxy, so the
// app never serves a page, a sign-in form or a cookie over plain HTTP.

export function httpsRedirectUrl(input: {
  // The X-Forwarded-Proto header a proxy or load balancer adds ("http" or "https",
  // sometimes a comma list when several proxies were involved).
  forwardedProto: string | null;
  host: string | null;
  pathname: string;
  search: string;
  production: boolean;
}): string | null {
  if (!input.production) return null; // local development runs on http
  if (!input.host) return null;

  // Next's own server stamps every request "http" when nothing sits in front
  // of it, and a local address has no certificate to redirect to. Leave local
  // runs alone (including a production build on localhost, as CI does).
  const hostname = input.host.replace(/:\d+$/, "").replace(/^\[|\]$/g, "").toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1" || hostname === "::1") {
    return null;
  }

  // Only act when a proxy says the ORIGINAL request was plain http. A direct
  // connection (no header, e.g. \`next start\` on localhost) is left alone.
  const original = input.forwardedProto?.split(",")[0]?.trim().toLowerCase();
  if (original !== "http") return null;

  return `https://${input.host}${input.pathname}${input.search}`;
}
