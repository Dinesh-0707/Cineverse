import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getTopTitles, getViewTotals } from "@/lib/analytics";
import { adminPath } from "@/lib/admin-path";
import TopTitlesList from "@/components/admin/TopTitlesList";

export default async function AdminDashboard() {
  const [titleCount, userCount, activeSubs, seriesCount, viewTotals, topTitles, analyticsHref] =
    await Promise.all([
      prisma.title.count(),
      prisma.user.count(),
      prisma.user.count({ where: { subscriptionStatus: "ACTIVE" } }),
      prisma.title.count({ where: { type: "SERIES" } }),
      getViewTotals(),
      getTopTitles(5),
      adminPath("/analytics"),
    ]);

  return (
    <div>
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-5">
        <Stat label="Titles" value={titleCount} />
        <Stat label="Series" value={seriesCount} />
        <Stat label="Users" value={userCount} />
        <Stat label="Active Subscriptions" value={activeSubs} />
        <Stat label="Total Views" value={viewTotals.total} />
      </div>

      <div className="mt-6 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
            Most watched titles
          </h2>
          <Link href={analyticsHref} className="text-sm text-[var(--admin-accent)] hover:underline">
            View full analytics →
          </Link>
        </div>
        <div className="mt-6">
          <TopTitlesList rows={topTitles} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-2xl font-semibold">{value.toLocaleString()}</p>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">{label}</p>
    </div>
  );
}
