"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import BotTrap from "@/components/BotTrap";
import TurnstileWidget from "@/components/TurnstileWidget";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(232,185,35,0.18),_transparent_55%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <div className="rounded-lg border border-border bg-surface p-8">
          <h1 className="mb-6 text-2xl font-semibold">Sign in</h1>
          <form action={action} className="relative flex flex-col gap-4">
            <BotTrap />
            <div>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="Email"
                className="w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
              />
              {state?.errors?.email && (
                <p className="mt-1 text-xs text-accent">{state.errors.email[0]}</p>
              )}
            </div>
            <div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                maxLength={72}
                placeholder="Password"
                className="w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
              />
              {state?.errors?.password && (
                <p className="mt-1 text-xs text-accent">{state.errors.password[0]}</p>
              )}
              <Link
                href="/forgot-password"
                className="mt-2 inline-block text-xs text-muted hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            {state?.challenge && <TurnstileWidget resetKey={state} />}
            {state?.message && (
              <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">
                {state.message}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="cv-gradient-bg mt-2 rounded-md py-3 text-sm font-semibold text-black transition disabled:opacity-60"
            >
              {pending ? "Signing in…" : "Sign In"}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted">
            New to Cineverse?{" "}
            <Link href="/signup" className="text-foreground hover:underline">
              Sign up now
            </Link>
          </p>
          <p className="mt-4 text-sm text-muted">
            On a TV?{" "}
            <Link href="/tv" className="text-foreground hover:underline">
              Sign in with your phone
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
