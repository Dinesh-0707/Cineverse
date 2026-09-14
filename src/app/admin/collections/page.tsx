import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deleteCollection } from "@/app/actions/admin";
import { adminPath } from "@/lib/admin-path";
import CollectionForm from "@/components/admin/CollectionForm";

export default async function AdminCollectionsPage() {
  const [collections, collectionsBase] = await Promise.all([
    prisma.collection.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { titles: true } } },
    }),
    adminPath("/collections"),
  ]);

  return (
    <div>
      <h1 className="text-3xl font-bold">Collections</h1>
      <p className="mt-1 text-sm text-muted">
        Hand-picked mood/theme rows shown on the home page, beyond genre.
      </p>

      <CollectionForm />

      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Titles</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {collections.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3 text-muted">{c._count.titles}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-4">
                    <Link
                      href={`${collectionsBase}/${c.id}/edit`}
                      className="text-muted hover:text-foreground"
                    >
                      Manage Titles
                    </Link>
                    <form action={deleteCollection}>
                      <input type="hidden" name="collectionId" value={c.id} />
                      <button type="submit" className="text-muted hover:text-accent">
                        Delete
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {collections.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-muted">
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
