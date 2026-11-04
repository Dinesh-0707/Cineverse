import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Account deleted — Cineverse",
  robots: { index: false },
};

export default function GoodbyePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="cv-gradient-text mb-4 text-2xl font-bold">CINEVERSE</span>
      <h1 className="text-2xl font-semibold">Your account has been deleted</h1>
      <p className="max-w-sm text-sm text-muted">
        Your profiles, lists, history and subscription are gone. We&apos;ve sent a confirmation to
        your email. You&apos;re always welcome back.
      </p>
      <Link
        href="/"
        className="cv-gradient-bg mt-4 inline-flex min-h-11 items-center rounded-md px-6 text-sm font-semibold text-black"
      >
        Back to Cineverse
      </Link>
    </div>
  );
}
