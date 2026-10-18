import { requireAdmin } from "@/lib/dal";
import { parseAnalyticsFilters } from "@/lib/analytics-filters";
import { getAdminAnalytics } from "@/lib/admin-analytics";
import { toCsv } from "@/lib/csv";

// NOTE: src/proxy.ts's matcher excludes "/api/*", so nothing there guards
// this route — requireAdmin() below is the only gate.
export async function GET(request: Request) {
  await requireAdmin();

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const filters = parseAnalyticsFilters(params);
  const data = await getAdminAnalytics(filters);

  const kind = params.kind === "daily" ? "daily" : "titles";
  const body =
    kind === "daily"
      ? toCsv(
          [data.weekly ? "Week starting" : "Date", "Views"],
          data.series.map((s) => [s.date, s.count])
        )
      : toCsv(
          ["Title", "Content type", "Views", "Unique viewers", "Estimated hours watched", "Average rating", "Ratings"],
          data.topTitles.map((t) => [
            t.name,
            t.category,
            t.views,
            t.uniqueViewers,
            t.hours.toFixed(1),
            t.ratingCount ? t.ratingAvg.toFixed(2) : "",
            t.ratingCount,
          ])
        );

  const filename = `cineverse-${kind}-${filters.fromInput}_to_${filters.toInput}.csv`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
