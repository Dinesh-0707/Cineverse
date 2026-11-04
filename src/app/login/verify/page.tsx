import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readPendingLogin } from "@/lib/two-factor";
import TwoFactorLoginForm from "@/components/TwoFactorLoginForm";

export const metadata: Metadata = {
  title: "Verify it's you — Cineverse",
  robots: { index: false },
};

export default async function VerifyLoginPage() {
  // Only reachable straight after a correct password.
  if (!(await readPendingLogin())) redirect("/login");

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(232,185,35,0.18),_transparent_55%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <div className="rounded-lg border border-border bg-surface p-8">
          <h1 className="mb-2 text-2xl font-semibold">Two-step verification</h1>
          <p className="mb-6 text-sm text-muted">
            Open your authenticator app and enter the 6-digit code for Cineverse.
          </p>
          <TwoFactorLoginForm />
          <p className="mt-6 text-sm text-muted">
            <Link href="/login" className="text-foreground hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
