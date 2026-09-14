This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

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
