type Row = {
  title: { id: string; name: string; type: string };
  views: number;
  revenue?: number;
};

export default function TopTitlesList({
  rows,
  showRevenue = false,
}: {
  rows: Row[];
  showRevenue?: boolean;
}) {
  const max = Math.max(1, ...rows.map((r) => r.views));

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--admin-text-secondary)]">No views recorded yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <div key={row.title.id} className="flex items-center gap-3">
          <span className="w-5 shrink-0 text-right text-xs text-[var(--admin-text-secondary)]">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-medium">{row.title.name}</p>
              <span className="shrink-0 text-sm font-semibold">
                {showRevenue && row.revenue !== undefined
                  ? `$${row.revenue.toFixed(2)}`
                  : row.views.toLocaleString()}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--admin-border)]">
              <div
                className="h-full rounded-full bg-[var(--admin-text)]"
                style={{ width: `${Math.max((row.views / max) * 100, 4)}%` }}
              />
            </div>
            {showRevenue && (
              <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
                {row.views.toLocaleString()} views
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
