import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import StatusBadge from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/dal";

const SORTABLE_COLUMNS = {
  name: "name",
  year: "releaseYear",
  status: "status",
} as const;

type SortKey = keyof typeof SORTABLE_COLUMNS;

function isSortKey(value: string | undefined): value is SortKey {
  return !!value && value in SORTABLE_COLUMNS;
}

export default async function AdminTitlesPage({
  searchParams,
}: PageProps<"/admin/titles">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const params = await searchParams;
  const sortParam = typeof params.sort === "string" ? params.sort : undefined;
  const dirParam = typeof params.dir === "string" ? params.dir : undefined;

  const sort: SortKey = isSortKey(sortParam) ? sortParam : "name";
  const dir: "asc" | "desc" = dirParam === "desc" ? "desc" : "asc";

  const [titles, newTitleHref, titlesBase] = await Promise.all([
    prisma.title.findMany({ orderBy: { [SORTABLE_COLUMNS[sort]]: dir } }),
    adminPath("/titles/new"),
    adminPath("/titles"),
  ]);
  // eslint-disable-next-line react-hooks/purity -- Server Component: renders once per request, not a reactive client render
  const now = Date.now();

  const sortHref = (key: SortKey) => {
    const nextDir = sort === key && dir === "asc" ? "desc" : "asc";
    return `${titlesBase}?sort=${key}&dir=${nextDir}`;
  };

  const sortHeader = (column: SortKey, label: string) => (
    <th
      key={column}
      className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]"
    >
      <Link href={sortHref(column)} className="inline-flex items-center gap-1 hover:text-[var(--admin-text)]">
        {label}
        {sort === column && <span aria-hidden="true">{dir === "asc" ? "↑" : "↓"}</span>}
      </Link>
    </th>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Titles</h1>
        <Link
          href={newTitleHref}
          className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
        >
          + New Title
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--admin-border)]">
            <tr>
              {sortHeader("name", "Name")}
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Type
              </th>
              {sortHeader("year", "Year")}
              {sortHeader("status", "Status")}
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Featured
              </th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {titles.map((title) => {
              const scheduled = title.releaseAt.getTime() > now;
              return (
                <tr key={title.id} className="hover:bg-[var(--admin-bg)]">
                  <td className="px-4 py-2.5 font-medium">{title.name}</td>
                  <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{title.type}</td>
                  <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{title.releaseYear}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {title.status === "PUBLISHED" ? (
                        <StatusBadge label="Published" variant="solid" />
                      ) : (
                        <StatusBadge label="Draft" variant="outline" />
                      )}
                      {scheduled && (
                        <StatusBadge
                          label={`Scheduled ${title.releaseAt.toLocaleDateString()}`}
                          variant="dashed"
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                    {title.featured ? "Yes" : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`${titlesBase}/${title.id}/edit`}
                      className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
            {titles.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
                  No titles yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
