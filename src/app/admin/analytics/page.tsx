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
      <h1 className="text-3xl font-bold">Analytics</h1>
      <p className="mt-1 text-sm text-muted">
        Playback activity across every profile on Cineverse.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-5">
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

      <div className="mt-6 rounded-lg border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Views — last 14 days
        </h2>
        <div className="mt-6">
          <ViewsChart data={viewsPerDay} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Most watched titles
          </h2>
          <p className="mt-1 text-xs text-muted">
            Estimated revenue — illustrative, not real payment data.
          </p>
          <div className="mt-6">
            <TopTitlesList rows={topTitles} showRevenue />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Views by genre
          </h2>
          <div className="mt-6 flex flex-col gap-3">
            {viewsByGenre.length === 0 && (
              <p className="text-sm text-muted">No views recorded yet.</p>
            )}
            {viewsByGenre.map((g) => (
              <div key={g.name} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-sm text-muted">{g.name}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                  <div
                    className="cv-gradient-bg h-full rounded-full"
                    style={{ width: `${Math.max((g.count / maxGenre) * 100, 4)}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-sm font-semibold text-accent">
                  {g.count}
                </span>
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
    <div className="rounded-lg border border-border bg-surface p-6">
      <p className="text-3xl font-bold">
        {format === "currency"
          ? `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
          : value.toLocaleString()}
      </p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}
