export default function WatchLoading() {
  return (
    <div role="status" aria-label="Loading video" className="flex min-h-dvh items-center justify-center bg-black">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-white" />
    </div>
  );
}
