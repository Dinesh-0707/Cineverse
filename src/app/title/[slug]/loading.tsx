export default function TitleLoading() {
  return (
    <div role="status" aria-label="Loading" className="pb-16">
      <div className="h-[45vh] w-full animate-pulse bg-surface" />
      <div className="mx-auto mt-6 max-w-3xl px-6">
        <div className="h-8 w-2/3 animate-pulse rounded bg-surface" />
        <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-surface" />
        <div className="mt-6 flex gap-3">
          <div className="h-11 w-28 animate-pulse rounded-md bg-surface" />
          <div className="h-11 w-36 animate-pulse rounded-md bg-surface" />
        </div>
        <div className="mt-8 h-4 w-full animate-pulse rounded bg-surface" />
        <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-surface" />
      </div>
    </div>
  );
}
