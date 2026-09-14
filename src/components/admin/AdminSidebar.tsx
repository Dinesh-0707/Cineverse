import Link from "next/link";
import { adminPath } from "@/lib/admin-path";
import AdminNavLink from "@/components/admin/AdminNavLink";

const GROUPS: { label: string; items: [string, string][] }[] = [
  {
    label: "Content",
    items: [
      ["/titles", "Titles"],
      ["/genres", "Genres"],
      ["/collections", "Collections"],
    ],
  },
  {
    label: "Access",
    items: [["/users", "Users"]],
  },
  {
    label: "Commerce",
    items: [["/promos", "Promo Codes"]],
  },
  {
    label: "Insights",
    items: [
      ["/analytics", "Analytics"],
      ["/audit", "Audit Log"],
    ],
  },
];

export default async function AdminSidebar() {
  const dashboardHref = await adminPath("");
  const groups = await Promise.all(
    GROUPS.map(async (group) => ({
      label: group.label,
      items: await Promise.all(
        group.items.map(async ([path, label]) => [await adminPath(path), label] as const)
      ),
    }))
  );

  return (
    <aside className="w-full shrink-0 bg-[var(--admin-sidebar-bg)] p-6 sm:h-screen sm:w-60 sm:overflow-y-auto sm:p-5">
      <Link href="/browse" className="text-lg font-semibold tracking-tight text-white">
        CINEVERSE
      </Link>
      <p className="mt-0.5 text-xs text-[var(--admin-sidebar-text-muted)]">Admin</p>

      <nav className="mt-8 flex flex-col gap-6 text-sm">
        <AdminNavLink href={dashboardHref} label="Dashboard" exact />

        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-[var(--admin-sidebar-text-muted)]">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map(([href, label]) => (
                <AdminNavLink key={href} href={href} label={label} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-8 border-t border-[var(--admin-sidebar-border)] pt-4">
        <Link
          href="/browse"
          className="block px-3 text-sm text-[var(--admin-sidebar-text-muted)] hover:text-white"
        >
          ← Back to app
        </Link>
      </div>
    </aside>
  );
}
