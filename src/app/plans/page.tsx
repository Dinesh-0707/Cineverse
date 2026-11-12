import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { blockKidsProfile } from "@/lib/kids";
import { PLANS } from "@/lib/plans";
import PlansGrid from "@/components/PlansGrid";

export default async function PlansPage() {
  await verifySession();
  // Choosing or changing a plan is for the account holder, not a Kids profile.
  await blockKidsProfile();

  return (
    <div className="min-h-screen px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-6xl text-center">
        <Link href="/" className="text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">
          Choose the plan that&apos;s right for you
        </h1>
        <p className="mt-3 text-muted">
          This is a demo checkout &mdash; no payment is collected. Pick any plan to
          activate your account.
        </p>

        <PlansGrid plans={PLANS} />
      </div>
    </div>
  );
}
