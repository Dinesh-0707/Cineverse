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

**When `prisma/schema.prisma` changes, update the production database first:** run `npm run db:push` with `DATABASE_URL` pointing at production *before* deploying the new code. The deploy does not change the database, and code that reads a column the database doesn't have yet will fail on every request.

## Before you take real customers

1. **Use a separate database for development and tests.** The seed creates public logins (`admin@cineverse.com / admin1234`, `demo@cineverse.com / demo1234`). Never seed or run tests against the production database.
2. **Replace the seeded admin** on production:
   ```bash
   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD='a long passphrase' DEMOTE_SEEDED_ADMIN=true \
     npx tsx scripts/secure-admin.ts
   ```
3. Remove the seeded demo viewer (`demo@cineverse.com`) from production in Admin → Users.
4. Real payments are not built: the plans page is a demo checkout that charges nothing.
5. Video playback uses file URLs / HLS manifests you upload; there is no transcoding pipeline.
6. Set `RESEND_API_KEY` (password-reset email) and the Upstash variables (rate limiting fails open without them).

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
