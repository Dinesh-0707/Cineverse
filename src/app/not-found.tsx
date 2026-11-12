import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Page not found · Cineverse",
  robots: { index: false },
};

export default async function NotFound() {
  // A signed-out visitor sent to /browse would just bounce to the login
  // page, so point them at the front door instead.
  const session = await getSession();
  const signedIn = !!session?.userId;

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <Link href="/" className="cv-gradient-text mb-6 text-2xl font-bold">
        CINEVERSE
      </Link>
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-muted">404</p>
      <h1 className="text-2xl font-semibold">This page could not be found.</h1>
      <p className="max-w-sm text-sm text-muted">
        The link may be old, or the title may have been removed.
      </p>
      <Link
        href={signedIn ? "/browse" : "/"}
        className="cv-gradient-bg mt-4 inline-flex min-h-11 items-center rounded-md px-6 text-sm font-semibold text-black"
      >
        {signedIn ? "Back to Browse" : "Go to Cineverse"}
      </Link>
    </div>
  );
}
