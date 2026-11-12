"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestPasswordReset, resetPassword } from "@/app/actions/auth";
import BotTrap from "@/components/BotTrap";
import TurnstileWidget from "@/components/TurnstileWidget";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [requestState, requestAction, requestPending] = useActionState(
    requestPasswordReset,
    undefined
  );
  const [resetState, resetAction, resetPending] = useActionState(resetPassword, undefined);

  const showCodeStep = requestState?.sent && !resetState?.success;

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(232,185,35,0.18),_transparent_55%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <div className="rounded-lg border border-border bg-surface p-8">
          {resetState?.success ? (
            <>
              <h1 className="mb-3 text-2xl font-semibold">Password reset</h1>
              <p className="text-sm text-muted">
                Your password has been updated. You can sign in with it now.
              </p>
              <Link
                href="/login"
                className="cv-gradient-bg mt-6 block w-full rounded-md py-3 text-center text-sm font-semibold text-black transition"
              >
                Back to Sign In
              </Link>
            </>
          ) : !showCodeStep ? (
            <>
              <h1 className="mb-2 text-2xl font-semibold">Forgot password</h1>
              <p className="mb-6 text-sm text-muted">
                Enter your account email and we&apos;ll send you a 6-digit code to reset your
                password.
              </p>
              <form action={requestAction} className="relative flex flex-col gap-4">
                <BotTrap />
                <div>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
                  />
                  {requestState?.errors?.email && (
                    <p className="mt-1 text-xs text-accent">{requestState.errors.email[0]}</p>
                  )}
                </div>
                <TurnstileWidget resetKey={requestState} />
                {requestState?.message && !requestState.sent && (
                  <p role="alert" className="text-xs text-accent">{requestState.message}</p>
                )}
                <button
                  type="submit"
                  disabled={requestPending}
                  className="cv-gradient-bg mt-2 rounded-md py-3 text-sm font-semibold text-black transition disabled:opacity-60"
                >
                  {requestPending ? "Sending…" : "Send Code"}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="mb-2 text-2xl font-semibold">Enter your code</h1>
              <p className="mb-6 text-sm text-muted">{requestState?.message}</p>
              <form action={resetAction} className="flex flex-col gap-4">
                <input type="hidden" name="email" value={email} />
                <div>
                  <input
                    name="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="6-digit code"
                    className="w-full rounded-md border border-border bg-background px-4 py-3 text-center text-lg tracking-[0.5em] outline-none focus:border-accent"
                  />
                  {resetState?.errors?.otp && (
                    <p className="mt-1 text-xs text-accent">{resetState.errors.otp[0]}</p>
                  )}
                </div>
                <div>
                  <input
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    placeholder="New password"
                    className="w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
                  />
                  {resetState?.errors?.newPassword && (
                    <p className="mt-1 text-xs text-accent">{resetState.errors.newPassword[0]}</p>
                  )}
                </div>
                {resetState?.message && (
                  <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">
                    {resetState.message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={resetPending}
                  className="cv-gradient-bg mt-2 rounded-md py-3 text-sm font-semibold text-black transition disabled:opacity-60"
                >
                  {resetPending ? "Resetting…" : "Reset Password"}
                </button>
              </form>
            </>
          )}
          {!resetState?.success && (
            <p className="mt-6 text-sm text-muted">
              <Link href="/login" className="text-foreground hover:underline">
                Back to Sign In
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
