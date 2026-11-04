import { prisma } from "@/lib/prisma";
import GenreForm from "@/components/admin/GenreForm";
import GenreRow from "@/components/admin/GenreRow";
import { requireAdmin } from "@/lib/dal";

export default async function AdminGenresPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const genres = await prisma.genre.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { titles: true } } },
  });

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold">Genres</h1>
      <GenreForm />

      <ul className="mt-6 divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {genres.map((genre) => (
          <GenreRow key={genre.id} id={genre.id} name={genre.name} titleCount={genre._count.titles} />
        ))}
        {genres.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-[var(--admin-text-secondary)]">
            No genres yet.
          </li>
        )}
      </ul>
      <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">
        Delete is blocked while a genre is still used by titles. Renaming updates every title that uses it.
      </p>
    </div>
  );
}
