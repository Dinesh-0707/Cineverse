import "server-only";
import { headers } from "next/headers";

// Used as the rate-limit key, so this must actually be the connecting
// client's IP, not something a client could set themselves — otherwise
// sending a fresh spoofed value per request would get a fresh rate-limit
// bucket every time. Verified against Vercel's own docs
// (vercel.com/docs/headers/request-headers): "If you are trying to use
// Vercel behind a proxy, we currently overwrite the X-Forwarded-For
// header and do not forward external IPs" — it's always a single,
// Vercel-observed value here, never a client-supplied one, so the direct
// read below (no comma-list parsing needed) is safe on this deployment.
// This assumption breaks only if the app is ever run somewhere other than
// Vercel, or behind an additional untrusted proxy in front of Vercel.
export async function getClientIp() {
  const h = await headers();
  return h.get("x-forwarded-for") || h.get("x-real-ip") || "unknown";
}
