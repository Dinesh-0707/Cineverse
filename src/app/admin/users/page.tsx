import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import StatusBadge from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/dal";

// ACTIVE/CANCELED/NONE filter on subscriptionStatus; SUSPENDED filters on
// the separate admin ban flag.
const STATUS_FILTERS = {
  ACTIVE: "Active",
  CANCELED: "Canceled",
  NONE: "No subscription",
  SUSPENDED: "Suspended",
} as const;

function statusLabel(user: { subscriptionStatus: string; suspended: boolean }) {
  if (user.suspended) return "Suspended";
  return (
    STATUS_FILTERS[user.subscriptionStatus as keyof typeof STATUS_FILTERS] ??
    user.subscriptionStatus
  );
}

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status =
    typeof sp.status === "string" && sp.status in STATUS_FILTERS
      ? (sp.status as keyof typeof STATUS_FILTERS)
      : "";

  const [users, base] = await Promise.all([
    prisma.user.findMany({
      where: {
        ...(q ? { email: { contains: q, mode: "insensitive" as const } } : {}),
        ...(status === "SUSPENDED"
          ? { suspended: true }
          : status
            ? { subscriptionStatus: status }
            : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, name: true, email: true, role: true, subscriptionStatus: true, suspended: true },
    }),
    adminPath("/users"),
  ]);

  const inputClass =
    "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Users</h1>

      <form method="get" className="mt-6 flex flex-wrap items-center gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search email"
          aria-label="Search email"
          className={`w-56 ${inputClass}`}
        />
        <select name="status" defaultValue={status} aria-label="Filter by status" className={inputClass}>
          <option value="">Status: all</option>
          {Object.entries(STATUS_FILTERS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
        >
          Apply
        </button>
        {(q || status) && (
          <Link href={base} className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]">
            Clear
          </Link>
        )}
      </form>

      <ul className="mt-4 divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {users.map((user) => (
          <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {user.name}
                {user.role === "ADMIN" && (
                  <span className="ml-2 align-middle">
                    <StatusBadge label="Admin" variant="outline" />
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-[var(--admin-text-secondary)]">{user.email}</p>
            </div>
            <span className="text-sm text-[var(--admin-text-secondary)]">
              {statusLabel(user)}
            </span>
            <Link
              href={`${base}/${user.id}`}
              className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]"
            >
              Open
            </Link>
          </li>
        ))}
        {users.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-[var(--admin-text-secondary)]">
            No users match that search.
          </li>
        )}
      </ul>
      <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">Newest first. Admins are marked.</p>
    </div>
  );
}
