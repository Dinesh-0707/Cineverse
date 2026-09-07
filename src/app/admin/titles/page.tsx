import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function AdminTitlesPage() {
  const titles = await prisma.title.findMany({
    orderBy: { createdAt: "desc" },
  });
  // eslint-disable-next-line react-hooks/purity -- Server Component: renders once per request, not a reactive client render
  const now = Date.now();

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Titles</h1>
        <Link
          href="/admin/titles/new"
          className="cv-gradient-bg rounded-md px-4 py-2 text-sm font-semibold text-black"
        >
          + New Title
        </Link>
      </div>

      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Year</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Featured</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {titles.map((title) => {
              const scheduled = title.releaseAt.getTime() > now;
              return (
              <tr key={title.id}>
                <td className="px-4 py-3">{title.name}</td>
                <td className="px-4 py-3 text-muted">{title.type}</td>
                <td className="px-4 py-3 text-muted">{title.releaseYear}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      title.status === "PUBLISHED"
                        ? "rounded-full border border-accent/40 px-2 py-0.5 text-xs text-accent"
                        : "rounded-full border border-border px-2 py-0.5 text-xs text-muted"
                    }
                  >
                    {title.status === "PUBLISHED" ? "Published" : "Draft"}
                  </span>
                  {scheduled && (
                    <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                      Scheduled {title.releaseAt.toLocaleDateString()}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted">
                  {title.featured ? "Yes" : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/titles/${title.id}/edit`}
                    className="text-muted hover:text-foreground"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
              );
            })}
            {titles.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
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
