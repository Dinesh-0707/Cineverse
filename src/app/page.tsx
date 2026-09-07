import Link from "next/link";
import IntroSplash from "@/components/IntroSplash";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <IntroSplash />
      <header className="flex items-center justify-between px-6 py-5 sm:px-12">
        <span className="text-2xl font-bold cv-gradient-text">CINEVERSE</span>
        <Link
          href="/login"
          className="cv-gradient-bg rounded-md px-4 py-2 text-sm font-semibold text-black"
        >
          Sign In
        </Link>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-24 text-center">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(232,185,35,0.22),_transparent_60%),radial-gradient(ellipse_at_bottom,_rgba(166,121,10,0.18),_transparent_60%)]" />
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
            Unlimited movies, shows, and originals.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            One universe of entertainment. Watch anywhere. Cancel anytime.
          </p>
          <div className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <input
              type="email"
              placeholder="Email address"
              className="w-full flex-1 rounded-md border border-border bg-surface px-4 py-4 text-sm outline-none focus:border-accent"
            />
            <Link
              href="/signup"
              className="cv-gradient-bg flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-6 py-4 text-base font-semibold text-black"
            >
              Get Started
            </Link>
          </div>
        </section>

        <section className="border-t border-border px-6 py-16 sm:px-12">
          <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
            <Feature
              title="Watch everywhere"
              body="Stream on your phone, laptop, tablet, or TV, all under one Cineverse account."
            />
            <Feature
              title="Create profiles"
              body="Separate profiles for everyone in your household, including a Kids experience."
            />
            <Feature
              title="Cancel anytime"
              body="No contracts, no commitments. Change or cancel your plan whenever you like."
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-6 py-8 text-center text-xs text-muted sm:px-12">
        <p>Cineverse — a demo OTT streaming platform.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/terms" className="hover:text-foreground">
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-6">
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <p className="text-sm text-muted">{body}</p>
    </div>
  );
}
