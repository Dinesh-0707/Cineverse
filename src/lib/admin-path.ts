import "server-only";
import { headers } from "next/headers";
import { ADMIN_SUBDOMAIN_HEADER } from "@/lib/admin-routing";

// Every internal admin route still lives under /admin/* regardless of how
// it was reached — proxy.ts rewrites admin.<domain>/titles to /admin/titles
// internally. That rewrite is invisible to the browser, so a redirect() or
// <Link href> built with a hardcoded "/admin/..." string is only correct
// when the visitor got here via the direct/bypass path; on the real
// subdomain it would double up ("admin.<domain>/admin/titles"). This is the
// one place that decision gets made, from the header proxy.ts sets on the
// rewritten request — every admin-to-admin link/redirect should be built
// with this instead of a literal "/admin/..." string.
export async function adminPath(path: string): Promise<string> {
  const h = await headers();
  const onAdminSubdomain = h.get(ADMIN_SUBDOMAIN_HEADER) === "1";
  if (onAdminSubdomain) return path || "/";
  return `/admin${path}`;
}
