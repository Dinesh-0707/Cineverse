import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deleteCollection } from "@/app/actions/admin";
import { adminPath } from "@/lib/admin-path";
import CollectionForm from "@/components/admin/CollectionForm";
import ConfirmForm from "@/components/admin/ConfirmForm";
import { requireAdmin } from "@/lib/dal";

export default async function AdminCollectionsPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const [collections, collectionsBase] = await Promise.all([
    prisma.collection.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { titles: true } } },
    }),
    adminPath("/collections"),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold">Collections</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Hand-picked mood/theme rows shown on the home page, beyond genre.
      </p>

      <CollectionForm />

      <div className="mt-6 overflow-x-auto rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--admin-border)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Name
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Titles
              </th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {collections.map((c) => (
              <tr key={c.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 font-medium">{c.name}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {c._count.titles}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex justify-end gap-4">
                    <Link
                      href={`${collectionsBase}/${c.id}/edit`}
                      className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                    >
                      Manage Titles
                    </Link>
                    <ConfirmForm
                      action={deleteCollection}
                      hiddenFields={{ collectionId: c.id }}
                      buttonLabel="Delete"
                      buttonClassName="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                      confirmMessage={`Delete collection "${c.name}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {collections.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
                  No collections yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
