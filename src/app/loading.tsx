// Shown while any page without a more specific loading.tsx is fetching its
// data, so a slow navigation never looks like the app froze.
export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-border border-t-accent" />
    </div>
  );
}
