import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { blockKidsProfile } from "@/lib/kids";
import { PLANS } from "@/lib/plans";
import { safeReturnPath } from "@/lib/return-to";
import PlansGrid from "@/components/PlansGrid";

export default async function PlansPage({ searchParams }: PageProps<"/plans">) {
  const session = await verifySession();
  // Choosing or changing a plan is for the account holder, not a Kids profile.
  await blockKidsProfile();

  // Sent here by trying to watch something without a plan (see proxy.ts).
  const returnTo = safeReturnPath((await searchParams).next);
  const hasPlan = session.subscriptionStatus === "ACTIVE";

  return (
    <div className="min-h-screen px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-6xl text-center">
        <Link href="/browse" className="text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">
          {returnTo ? "Choose a plan to start watching" : "Choose the plan that's right for you"}
        </h1>
        <p className="mt-3 text-muted">
          This is a demo checkout &mdash; no payment is collected. Pick any plan to
          {hasPlan ? " switch to it." : " activate your account."}
        </p>
        <p className="mt-2 text-sm">
          <Link href="/browse" className="text-muted underline hover:text-foreground">
            Not now, keep browsing
          </Link>
        </p>

        <PlansGrid plans={PLANS} returnTo={returnTo} />
      </div>
    </div>
  );
}
