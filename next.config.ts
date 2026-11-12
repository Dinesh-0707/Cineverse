import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Server Actions share ONE global body-size ceiling — there's no per-action
// override — so this stays at Next's small default, which fits ordinary
// form submissions (login, signup, reviews, etc.). Admin poster/backdrop/
// video uploads go through a Route Handler instead
// (src/app/api/admin/uploads), which isn't subject to this setting, so
// raising it here isn't needed and would otherwise let public,
// unauthenticated actions accept huge bodies too.
const isDev = process.env.NODE_ENV !== "production";

const CSP = [
  "default-src 'self'",
  // Next.js emits inline bootstrap/hydration <script> tags without a nonce
  // by default, so 'unsafe-inline' is required here; a nonce-based CSP
  // (see Next's "Adding a nonce" guide) would remove this but needs
  // per-request middleware wiring, deferred for now. 'unsafe-eval' is dev-only
  // — React's dev-mode debugging (Fast Refresh stack reconstruction) needs
  // eval(), but React never uses it in production, so prod stays strict.
  // challenges.cloudflare.com: the Turnstile bot check on sign-up, sign-in and reset.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  // blob: is for local <img>/<video> object-URL previews shown immediately
  // after picking a file, before the upload to /api/admin/uploads finishes.
  "img-src 'self' data: blob: https://picsum.photos https://*.public.blob.vercel-storage.com",
  // The sample-content CDNs are demo-only placeholder video sources (see
  // src/lib/media.ts) — swap these for a real CDN once real content lands.
  "media-src 'self' blob: https://*.public.blob.vercel-storage.com https://test-videos.co.uk https://vjs.zencdn.net https://www.learningcontainer.com https://www.w3schools.com https://filesamples.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.sentry.io",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // On the deployed site, quietly upgrade any stray http:// sub-resource to https.
  // Only when deployed: it would break assets on a plain-http local build.
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  async headers() {
    return [
      {
        // Backoffice pages must never be stored by a shared cache or indexed.
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Source maps upload only runs when these are actually set (a real
  // Sentry project configured) — otherwise this step is silently skipped,
  // so the build works the same with or without Sentry configured.
  silent: true,
  widenClientFileUpload: true,
  // Browser errors go through our own domain, so ad-blockers (which block
  // *.sentry.io) can't hide them.
  tunnelRoute: "/monitoring",
  webpack: {
    treeshake: { removeDebugLogging: true },
  },
});
