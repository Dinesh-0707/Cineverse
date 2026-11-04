import Link from "next/link";
import { adminPath } from "@/lib/admin-path";

// Inside the admin layout, so the sidebar stays usable.
export default async function AdminNotFound() {
  const base = await adminPath("/contents");
  return (
    <div className="max-w-md">
      <h1 className="text-xl font-semibold">This page could not be found.</h1>
      <p className="mt-2 text-sm text-[var(--admin-text-secondary)]">
        It may have been deleted, or the link is out of date.
      </p>
      <Link
        href={base}
        className="mt-4 inline-block rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
      >
        Back to Access contents
      </Link>
    </div>
  );
}
