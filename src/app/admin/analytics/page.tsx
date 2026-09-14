import {
  getRevenueTotals,
  getTopTitles,
  getViewTotals,
  getViewsByGenre,
  getViewsPerDay,
} from "@/lib/analytics";
import ViewsChart from "@/components/admin/ViewsChart";
import TopTitlesList from "@/components/admin/TopTitlesList";

export default async function AnalyticsPage() {
  const [totals, topTitles, viewsPerDay, viewsByGenre, revenue] = await Promise.all([
    getViewTotals(),
    getTopTitles(8),
    getViewsPerDay(14),
    getViewsByGenre(),
    getRevenueTotals(),
  ]);

  const maxGenre = Math.max(1, ...viewsByGenre.map((g) => g.count));

  return (
    <div>
      <h1 className="text-xl font-semibold">Analytics</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Playback activity across every profile on Cineverse.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-5">
        <Stat label="Total views" value={totals.total} />
        <Stat label="Views, last 7 days" value={totals.last7d} />
        <Stat label="Views, last 24 hours" value={totals.last24h} />
        <Stat label="Unique viewers" value={totals.uniqueViewers} />
        <Stat
          label="Est. revenue"
          value={revenue.estimatedRevenue}
          format="currency"
        />
      </div>

      <div className="mt-6 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6">
        <h2 className="text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
          Views — last 14 days
        </h2>
        <div className="mt-6">
          <ViewsChart data={viewsPerDay} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6">
          <h2 className="text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
            Most watched titles
          </h2>
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
            Estimated revenue — illustrative, not real payment data.
          </p>
          <div className="mt-6">
            <TopTitlesList rows={topTitles} showRevenue />
          </div>
        </div>

        <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6">
          <h2 className="text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
            Views by genre
          </h2>
          <div className="mt-6 flex flex-col gap-3">
            {viewsByGenre.length === 0 && (
              <p className="text-sm text-[var(--admin-text-secondary)]">No views recorded yet.</p>
            )}
            {viewsByGenre.map((g) => (
              <div key={g.name} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-sm text-[var(--admin-text-secondary)]">
                  {g.name}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--admin-border)]">
                  <div
                    className="h-full rounded-full bg-[var(--admin-text)]"
                    style={{ width: `${Math.max((g.count / maxGenre) * 100, 4)}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-sm font-semibold">{g.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  format,
}: {
  label: string;
  value: number;
  format?: "currency";
}) {
  return (
    <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-2xl font-semibold">
        {format === "currency"
          ? `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
          : value.toLocaleString()}
      </p>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">{label}</p>
    </div>
  );
}
