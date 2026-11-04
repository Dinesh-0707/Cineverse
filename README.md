# Cineverse

A streaming (OTT) web app: profiles, catalogue with movies, short films, cartoons and AI clips, watchlist, ratings, theatre screenings with tickets, TV sign-in by phone pairing, and an admin backoffice.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind 4 · Prisma 7 + Neon Postgres · Vercel (hosting, Blob uploads) · Upstash (rate limiting) · Resend (email) · Sentry (errors) · Playwright (tests).

## Run it locally

```bash
cp .env.example .env        # fill DATABASE_URL and SESSION_SECRET at minimum
npm install
npm run db:push             # create tables
npm run db:seed             # demo catalogue + demo accounts (LOCAL/TEST DATABASES ONLY)
npm run dev
```

Run the tests with `npm run test:e2e` (they sign in as the seeded demo accounts, so they need a seeded database; the login endpoint is rate-limited to 5 attempts a minute, so repeated runs may need a short pause).

## Deploy

```bash
npx vercel deploy --prod --yes
```

Set every variable from `.env.example` in Vercel → Settings → Environment Variables.

## Bot protection

Sign-up, sign-in and password-reset forms are guarded in layers (`src/lib/bot-signals.ts`, `src/lib/turnstile.ts`, `src/lib/bot-guard.ts`):

- a hidden trap field and a "filled in too fast" check (people never trip either);
- script clients (curl, python-requests, …) and throwaway email domains (mailinator, yopmail, …) are refused;
- per-IP and per-account rate limits (see `src/lib/rate-limit.ts`);
- **a CAPTCHA (Cloudflare Turnstile, free)**, which turns on when you set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. On sign-up and password reset it is always shown; on sign-in it appears after 3 wrong passwords from one address. Create the widget at dash.cloudflare.com → Turnstile, add the domain, then set both variables in Vercel and redeploy. Without the keys the other layers still run, but there is no CAPTCHA.

Tests turn the speed check and the CAPTCHA off (`playwright.config.ts`); the checks themselves are covered by `e2e/bot-protection.spec.ts`.

## Database security (Row Level Security)

Row Level Security is switched on for every table, with no policies, so any database role other than the app's own (for example a read-only reporting user, or Neon's Data API if you ever enable it) sees **no rows** even if it is granted SELECT. The app itself is unaffected: it connects as the table owner, which bypasses RLS.

- Use `npm run db:push` (not bare `prisma db push`): it applies the schema and then re-runs `scripts/enable-rls.ts`, because Prisma creates new tables without RLS.
- `npm run db:rls:check` reports any table missing it; CI runs it and an e2e test asserts it.
- If you ever add a second database role that must read data, give it explicit policies instead of disabling RLS.
- Not done: per-user policies. The app's role bypasses RLS, so true per-user row filtering would need a separate restricted app role and a session variable set on every request.

## Environment variables

Set these in Vercel → Settings → Environment Variables (see `.env.example`). On startup a production server **refuses to run** without the first two, and logs a warning for each optional one that is missing.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `DATABASE_URL` | **Required** | Neon Postgres connection string |
| `SESSION_SECRET` | **Required** (32+ random chars) | Signs login sessions: `openssl rand -base64 32` |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Strongly recommended | Rate limiting; without them sign-in limits are off |
| `RESEND_API_KEY` | Strongly recommended | Password reset and account emails |
| `BLOB_READ_WRITE_TOKEN` | Needed for admin uploads | Vercel Blob storage |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Recommended | Error tracking |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Recommended | CAPTCHA on sign-up, sign-in and reset (Cloudflare Turnstile) |
| `ADMIN_2FA_REQUIRED` | Recommended (`true`) | Makes admin two-factor sign-in mandatory |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Recommended | Contact address on the legal pages |
| `ADMIN_HOSTNAME`, `MAIN_HOSTNAME` | Optional (set both or neither) | Admin on its own subdomain |

Anything starting with `NEXT_PUBLIC_` is sent to every browser: never put a secret in one.

## Before you take real customers

1. **Use a separate database for development and tests.** The seed creates public logins (`admin@cineverse.com / admin1234`, `demo@cineverse.com / demo1234`). Never seed or run tests against the production database.
2. **Replace the seeded admin** on production:
   ```bash
   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD='a long passphrase' DEMOTE_SEEDED_ADMIN=true \
     npx tsx scripts/secure-admin.ts
   ```
3. **Turn on admin two-factor sign-in.** Sign in as admin, open **Admin → Security**, scan the QR code with an authenticator app, enter the code and save the backup codes. Then set `ADMIN_2FA_REQUIRED=true` in Vercel and redeploy: every admin must then enrol before reaching any admin page. If an admin loses their phone and backup codes, another admin can use **Users → (person) → Reset two-factor**. (Do the enrolment *before* setting the variable, or you lock yourself out.)
4. Remove the seeded demo viewer (`demo@cineverse.com`) from production in Admin → Users.
5. Real payments are not built: the plans page is a demo checkout that charges nothing.
6. Video playback uses file URLs / HLS manifests you upload; there is no transcoding pipeline.
7. **Turn on error tracking (Sentry).** Without these variables nothing is reported, even though error screens say it is. Create a Sentry project (platform: Next.js), then in Vercel → Environment Variables (Production and Preview) add `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` (same DSN), plus `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` (for readable stack traces). Redeploy, sign in as admin, open `/api/admin/sentry-test` and confirm `"enabled": true` and a "Cineverse test event" in Sentry. In Sentry, add an alert rule that emails you on new issues.
8. Set `RESEND_API_KEY` (password-reset email) and the Upstash variables (rate limiting fails open without them).

## Domain Setup

The admin backoffice (everything under `/admin`) can be served on its own
subdomain from the same Vercel deployment, instead of living on the main
app domain. This is entirely optional — with the environment variables
below unset, `/admin` is served directly on the main domain exactly as it
always has been.

### 1. Add the subdomain in Vercel

In the Vercel dashboard, on this project → **Settings → Domains**, add the
admin subdomain (e.g. `admin.example.com`) alongside the existing main
domain. Vercel will show a DNS record to add — typically a **CNAME** record
pointing the subdomain at `cname.vercel-dns.com`:

```
Type   Name    Value
CNAME  admin   cname.vercel-dns.com
```

Add that record with whichever provider hosts the domain's DNS, then wait
for Vercel to confirm the domain as verified. Both the main domain and the
admin subdomain point at the **same** deployment — the split is handled
entirely in code (`src/proxy.ts`), not by separate Vercel projects.

### 2. Set the environment variables

In Vercel → **Settings → Environment Variables** (Production, and Preview
if you want preview deployments to test against real hostnames too):

| Variable | Example | Purpose |
|---|---|---|
| `ADMIN_HOSTNAME` | `admin.example.com` | The admin subdomain. Requests here get rewritten internally to `/admin/*`; without this set, the whole feature stays inert. |
| `MAIN_HOSTNAME` | `example.com` | The main app domain. Used to build cross-origin redirects/cookie scope so `/login`, `/browse`, etc. resolve correctly when reached from the admin subdomain. |

Once both are set in Production, `/admin/*` requests made directly against
the main domain return a 404 — the admin UI is only reachable at
`ADMIN_HOSTNAME` from then on. The session cookie is also automatically
scoped to share across both hostnames (`Domain=.example.com`), so being
logged in on one carries over to the other.

### 3. Local dev and preview deployments

Local dev and Vercel preview deployments don't have a real subdomain to
point at (preview URLs are random `*.vercel.app` hashes). Set this to let
`/admin/*` be reached directly there instead:

| Variable | Example | Purpose |
|---|---|---|
| `ADMIN_SUBDOMAIN_BYPASS` | `true` | Serves `/admin/*` directly, skipping the subdomain requirement. |

This is safe to leave set even in a shared `.env`/Preview environment
variable group: it only takes effect when
[`VERCEL_ENV`](https://vercel.com/docs/environment-variables/system-environment-variables)
is **not** `"production"` (see `src/lib/admin-routing.ts`). Vercel sets
`VERCEL_ENV=production` for production deployments regardless of
`NODE_ENV` (which is `"production"` for preview builds too), so this is
the one reliable way to guarantee the bypass can never activate in
production even if the flag is accidentally left on.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
