"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/actions/auth";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, undefined);

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(166,121,10,0.18),_transparent_55%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <div className="rounded-lg border border-border bg-surface p-8">
          <h1 className="mb-6 text-2xl font-semibold">Create your account</h1>
          <form action={action} className="flex flex-col gap-4">
            <div>
              <input
                id="name"
                name="name"
                placeholder="Full name"
                className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
              />
              {state?.errors?.name && (
                <p className="mt-1 text-xs text-accent">{state.errors.name[0]}</p>
              )}
            </div>
            <div>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Email"
                className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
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
                placeholder="Password"
                className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
              />
              {state?.errors?.password && (
                <p className="mt-1 text-xs text-accent">{state.errors.password[0]}</p>
              )}
            </div>
            <div>
              <label className="flex items-start gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  name="agreeToTerms"
                  className="mt-0.5 accent-accent"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" className="text-foreground hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-foreground hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {state?.errors?.agreeToTerms && (
                <p className="mt-1 text-xs text-accent">{state.errors.agreeToTerms[0]}</p>
              )}
            </div>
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
              {pending ? "Creating account…" : "Sign Up"}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted">
            Already have an account?{" "}
            <Link href="/login" className="text-foreground hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
