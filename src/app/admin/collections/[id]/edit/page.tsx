import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import CollectionTitlesForm from "@/components/admin/CollectionTitlesForm";
import { requireAdmin } from "@/lib/dal";

export default async function EditCollectionPage({
  params,
}: PageProps<"/admin/collections/[id]/edit">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const { id } = await params;

  const [collection, titles] = await Promise.all([
    prisma.collection.findUnique({
      where: { id },
      include: { titles: true },
    }),
    prisma.title.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!collection) notFound();

  return (
    <div>
      <h1 className="text-xl font-semibold">{collection.name}</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Choose which titles appear in this collection&apos;s row on the home page.
      </p>

      <CollectionTitlesForm
        collectionId={collection.id}
        titles={titles}
        selectedTitleIds={collection.titles.map((t) => t.titleId)}
      />
    </div>
  );
}
