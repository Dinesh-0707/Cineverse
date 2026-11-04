function RowSkeleton() {
  return (
    <div className="px-6 sm:px-12">
      <div className="h-5 w-40 animate-pulse rounded bg-surface" />
      <div className="mt-4 flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] w-32 shrink-0 animate-pulse rounded-md bg-surface sm:w-40" />
        ))}
      </div>
    </div>
  );
}

export default function BrowseLoading() {
  return (
    <div role="status" aria-label="Loading" className="pb-16">
      <div className="h-[55vh] w-full animate-pulse bg-surface" />
      <div className="mt-10 flex flex-col gap-10">
        <RowSkeleton />
        <RowSkeleton />
        <RowSkeleton />
      </div>
    </div>
  );
}
