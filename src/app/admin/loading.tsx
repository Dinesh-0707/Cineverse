export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading" className="max-w-3xl">
      <div className="h-6 w-48 animate-pulse rounded bg-[var(--admin-border)]" />
      <div className="mt-6 flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-[var(--admin-radius)] bg-[var(--admin-border)]/60" />
        ))}
      </div>
    </div>
  );
}
