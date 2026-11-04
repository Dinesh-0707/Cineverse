// Pure helpers for how login cookies are named and how long they live, shared
// by the code that sets them and the tests that check them.

// In production every cookie is Secure and carries the __Secure- prefix, which
// makes the browser refuse to accept or overwrite it over plain HTTP (so a
// network attacker or an insecure subdomain can't plant a fake one). The prefix
// requires Secure, which only works over HTTPS, so local development keeps the
// plain names.
export function cookieNameFor(name: string, production: boolean): string {
  return production ? `__Secure-${name}` : name;
}

export const SECURE_COOKIES = process.env.NODE_ENV === "production";
export const cookieName = (name: string) => cookieNameFor(name, SECURE_COOKIES);

// Viewers stay signed in for 30 days. An administrator's session is far more
// valuable to steal, so it expires after 12 hours.
export const VIEWER_SESSION_SECONDS = 30 * 24 * 60 * 60;
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

export function sessionLifetimeSeconds(role: string): number {
  return role === "ADMIN" ? ADMIN_SESSION_SECONDS : VIEWER_SESSION_SECONDS;
}

// To delete a cookie the browser must accept the deleting Set-Cookie header
// as if it were setting the cookie again. For a `__Secure-` cookie that means
// it has to carry the Secure attribute too, or the browser silently ignores the
// deletion and the "deleted" cookie lives on (signing out would do nothing).
export function expiredCookieOptions(domain?: string) {
  return {
    value: "",
    expires: new Date(0),
    maxAge: 0,
    path: "/",
    domain,
    httpOnly: true,
    secure: SECURE_COOKIES,
    sameSite: "lax" as const,
  };
}
