import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { cancelSubscription, reactivateSubscription } from "@/app/actions/subscription";
import { getMyReferralCode, REFERRAL_DISCOUNT_PERCENT } from "@/lib/referral";
import Navbar from "@/components/Navbar";
import ReferralCodeBox from "@/components/ReferralCodeBox";
import SubmitButton from "@/components/SubmitButton";
import DeleteAccountForm from "@/components/DeleteAccountForm";

export default async function AccountPage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  // Account, billing and the TV/profile controls are for the adult account holder.
  if (profile.isKids) redirect("/browse");
  const referralCode = await getMyReferralCode(user.id);

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
        isKids={profile.isKids}
      />

      <div className="mx-auto max-w-3xl px-6 sm:px-12">
        <h1 className="mt-4 text-3xl font-bold">Account</h1>

        <section className="mt-8 rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Membership
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-lg font-medium">{user.email}</p>
              <p className="mt-1 text-sm text-muted">
                Plan: {user.subscriptionPlan ?? "None"} · Status: {user.subscriptionStatus}
              </p>
            </div>
            {user.subscriptionStatus === "ACTIVE" ? (
              <form action={cancelSubscription}>
                <SubmitButton
                  pendingLabel="Cancelling…"
                  className="rounded-md border border-border px-4 py-2 text-sm hover:border-accent hover:text-accent"
                >
                  Cancel Membership
                </SubmitButton>
              </form>
            ) : user.subscriptionStatus !== "CANCELED" || !user.subscriptionPlan ? (
              <Link
                href="/plans"
                className="cv-gradient-bg rounded-md px-4 py-2 text-sm font-semibold text-black"
              >
                Choose a plan
              </Link>
            ) : (
              <form action={reactivateSubscription}>
                <SubmitButton
                  pendingLabel="Reactivating…"
                  className="cv-gradient-bg rounded-md px-4 py-2 text-sm font-semibold text-black"
                >
                  Reactivate
                </SubmitButton>
              </form>
            )}
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Give a Friend {REFERRAL_DISCOUNT_PERCENT}% Off
          </h2>
          <p className="mt-2 text-sm text-muted">
            Share your referral code — friends get {REFERRAL_DISCOUNT_PERCENT}% off their
            subscription, and you&apos;ll get notified every time someone uses it.
          </p>
          <div className="mt-4">
            <ReferralCodeBox
              code={referralCode?.code ?? null}
              discountPercent={REFERRAL_DISCOUNT_PERCENT}
            />
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Profiles
          </h2>
          <div className="mt-4 flex flex-wrap gap-4">
            {user.profiles.map((p) => (
              <div key={p.id} className="flex flex-col items-center gap-2">
                <span
                  className="flex h-14 w-14 items-center justify-center rounded-md text-lg font-semibold text-white"
                  style={{ backgroundColor: p.avatarColor }}
                >
                  {p.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs text-muted">{p.name}</span>
              </div>
            ))}
          </div>
          <Link
            href="/profiles"
            className="mt-6 inline-block rounded-md border border-border px-4 py-2 text-sm hover:border-foreground"
          >
            Manage Profiles
          </Link>
        </section>

        {!profile.isKids && (
          <section className="mt-6 rounded-lg border border-red-500/30 bg-surface p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-red-400">
              Delete account
            </h2>
            <p className="mt-2 text-sm text-muted">
              Permanently remove your account and all of its data.
            </p>
            <div className="mt-4">
              <DeleteAccountForm />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
