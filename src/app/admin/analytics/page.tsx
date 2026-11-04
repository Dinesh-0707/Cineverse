import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import { CONTENT_CATEGORIES } from "@/lib/content-categories";
import { RANGE_PRESETS, parseAnalyticsFilters, type ResolvedFilters } from "@/lib/analytics-filters";
import { getAdminAnalytics, type Kpi } from "@/lib/admin-analytics";
import ViewsChart from "@/components/admin/ViewsChart";
import { requireAdmin } from "@/lib/dal";

const nf = (n: number) => n.toLocaleString("en-US");
const hours = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";
const cardClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]";
const headingClass =
  "text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]";

function delta(k: Kpi) {
  if (k.change === null) return k.value > 0 ? "New this period" : "No change";
  const arrow = k.change > 0 ? "↑" : k.change < 0 ? "↓" : "→";
  return `${arrow} ${Math.abs(k.change)}% vs previous`;
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={`${cardClass} p-4`}>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm">{label}</p>
      <p className="mt-0.5 text-xs text-[var(--admin-text-secondary)]">{note}</p>
    </div>
  );
}

function BarList({ items, empty }: { items: { name: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  if (items.every((i) => i.count === 0)) {
    return <p className="mt-4 text-sm text-[var(--admin-text-secondary)]">{empty}</p>;
  }
  return (
    <div className="mt-4 flex flex-col gap-3">
      {items.map((i) => (
        <div key={i.name} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-sm text-[var(--admin-text-secondary)]">{i.name}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--admin-border)]">
            <div
              className="h-full rounded-full bg-[var(--admin-text)]"
              style={{ width: `${Math.max((i.count / max) * 100, i.count > 0 ? 3 : 0)}%` }}
            />
          </div>
          <span className="w-12 shrink-0 text-right text-sm font-semibold">{nf(i.count)}</span>
        </div>
      ))}
    </div>
  );
}

function exportQuery(f: ResolvedFilters, kind: string) {
  const q = new URLSearchParams({ range: f.rangeKey, kind });
  if (f.rangeKey === "custom") {
    q.set("from", f.fromInput);
    q.set("to", f.toInput);
  }
  if (f.category) q.set("category", f.category);
  if (f.genre) q.set("genre", f.genre);
  return q.toString();
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const filters = parseAnalyticsFilters(await searchParams);
  const [data, genres, analyticsBase] = await Promise.all([
    getAdminAnalytics(filters),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    adminPath("/analytics"),
  ]);

  const k = data.kpis;
  const prevLabel = `${filters.prevStart.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })} – ${new Date(filters.prevEnd.getTime() - 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
  const scope = [
    filters.category && CONTENT_CATEGORIES.find((c) => c.value === filters.category)?.plural,
    filters.genre && genres.find((g) => g.id === filters.genre)?.name,
  ].filter(Boolean);
  const topTitles = data.topTitles.slice(0, 10);

  return (
    <div>
      <h1 className="text-xl font-semibold">Analytics</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        {filters.label}
        {scope.length > 0 && ` · ${scope.join(" · ")}`} · compared with the previous period ({prevLabel})
      </p>

      <form method="get" className={`${cardClass} mt-6 flex flex-wrap items-end gap-3 p-4`}>
        <label className="text-xs text-[var(--admin-text-secondary)]">
          Date range
          <select name="range" defaultValue={filters.rangeKey} className={`mt-1 block ${inputClass}`}>
            {RANGE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
            <option value="custom">Custom range</option>
          </select>
        </label>
        <label className="text-xs text-[var(--admin-text-secondary)]">
          From
          <input type="date" name="from" defaultValue={filters.fromInput} className={`mt-1 block ${inputClass}`} />
        </label>
        <label className="text-xs text-[var(--admin-text-secondary)]">
          To
          <input type="date" name="to" defaultValue={filters.toInput} className={`mt-1 block ${inputClass}`} />
        </label>
        <label className="text-xs text-[var(--admin-text-secondary)]">
          Content type
          <select name="category" defaultValue={filters.category ?? ""} className={`mt-1 block ${inputClass}`}>
            <option value="">All types</option>
            {CONTENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.plural}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-[var(--admin-text-secondary)]">
          Genre
          <select name="genre" defaultValue={filters.genre ?? ""} className={`mt-1 block ${inputClass}`}>
            <option value="">All genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
        >
          Apply
        </button>
        <Link href={analyticsBase} className="py-2 text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]">
          Reset
        </Link>
        <p className="w-full text-xs text-[var(--admin-text-secondary)]">
          The From and To dates are used when “Custom range” is selected.
        </p>
      </form>

      {data.truncated && (
        <p className={`${cardClass} mt-4 px-4 py-3 text-sm`} role="alert">
          This range has more than 200,000 views, so the figures below only cover the first 200,000.
          Narrow the date range for exact numbers.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Views" value={nf(k.views.value)} note={delta(k.views)} />
        <Stat label="Unique viewers" value={nf(k.viewers.value)} note={delta(k.viewers)} />
        <Stat label="Views per viewer" value={data.viewsPerViewer.toFixed(1)} note="Average in this period" />
        <Stat label="Est. watch time (hours)" value={hours(k.hours.value)} note={delta(k.hours)} />
        <Stat label="New accounts" value={nf(k.accounts.value)} note={delta(k.accounts)} />
        <Stat label="Active subscriptions" value={nf(data.activeSubscriptions)} note="Right now, all plans" />
        <Stat
          label="New reviews"
          value={nf(k.reviews.value)}
          note={data.avgRating ? `Avg rating ${data.avgRating.toFixed(1)} · ${delta(k.reviews)}` : delta(k.reviews)}
        />
        <Stat label="Theatre tickets sold" value={nf(k.tickets.value)} note={delta(k.tickets)} />
      </div>
      <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">
        Watch time is estimated as views × each title&apos;s length — actual playback time isn&apos;t tracked.
        Account and subscription figures cover the whole platform, not the content filters.
      </p>

      <div className={`${cardClass} mt-6 p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={headingClass}>
            {data.weekly ? "Views per week (weeks start Monday)" : "Views per day"}
          </h2>
          <div className="flex gap-4 text-sm">
            <a
              href={`/api/admin/analytics/export?${exportQuery(filters, "daily")}`}
              className="text-[var(--admin-accent)] hover:underline"
            >
              Export views (CSV)
            </a>
            <a
              href={`/api/admin/analytics/export?${exportQuery(filters, "titles")}`}
              className="text-[var(--admin-accent)] hover:underline"
            >
              Export titles (CSV)
            </a>
          </div>
        </div>
        <div className="mt-6">
          {k.views.value === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--admin-text-secondary)]">
              No views match these filters.
            </p>
          ) : (
            <ViewsChart data={data.series} />
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className={`${cardClass} p-6`}>
          <h2 className={headingClass}>Views by content type</h2>
          <BarList items={data.byCategory} empty="No views in this period." />
        </div>
        <div className={`${cardClass} p-6`}>
          <h2 className={headingClass}>Views by genre</h2>
          <BarList items={data.byGenre} empty="No views in this period." />
        </div>
      </div>

      <div className={`${cardClass} mt-6 overflow-x-auto`}>
        <h2 className={`${headingClass} px-4 pt-4`}>Top titles</h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="border-y border-[var(--admin-border)]">
            <tr className={headingClass}>
              <th className="px-4 py-2.5 font-medium">#</th>
              <th className="px-4 py-2.5 font-medium">Title</th>
              <th className="px-4 py-2.5 font-medium">Type</th>
              <th className="px-4 py-2.5 text-right font-medium">Views</th>
              <th className="px-4 py-2.5 text-right font-medium">Unique viewers</th>
              <th className="px-4 py-2.5 text-right font-medium">Est. hours</th>
              <th className="px-4 py-2.5 text-right font-medium">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {topTitles.map((t, i) => (
              <tr key={t.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{i + 1}</td>
                <td className="px-4 py-2.5 font-medium">{t.name}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{t.category}</td>
                <td className="px-4 py-2.5 text-right">{nf(t.views)}</td>
                <td className="px-4 py-2.5 text-right">{nf(t.uniqueViewers)}</td>
                <td className="px-4 py-2.5 text-right">{hours(t.hours)}</td>
                <td className="px-4 py-2.5 text-right text-[var(--admin-text-secondary)]">
                  {t.ratingCount ? `${t.ratingAvg.toFixed(1)} (${t.ratingCount})` : "—"}
                </td>
              </tr>
            ))}
            {topTitles.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
                  No views match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={`${cardClass} mt-6 p-6`}>
        <h2 className={headingClass}>Top searches</h2>
        {data.searches.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--admin-text-secondary)]">No searches in this period.</p>
        ) : (
          <ol className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {data.searches.map((s, i) => (
              <li key={s.query} className="flex items-baseline justify-between gap-3">
                <span className="truncate">
                  <span className="mr-2 text-[var(--admin-text-secondary)]">{i + 1}.</span>
                  {s.query}
                </span>
                <span className="shrink-0 font-semibold">{nf(s.count)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">
          Searches aren&apos;t affected by the content type or genre filters.
        </p>
      </div>
    </div>
  );
}
