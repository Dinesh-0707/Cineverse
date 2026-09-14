import { prisma } from "@/lib/prisma";
import { deleteGenre } from "@/app/actions/admin";
import GenreForm from "@/components/admin/GenreForm";
import ConfirmForm from "@/components/admin/ConfirmForm";

export default async function AdminGenresPage() {
  const genres = await prisma.genre.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { titles: true } } },
  });

  return (
    <div>
      <h1 className="text-xl font-semibold">Genres</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Genres power the rows on the home page and the checkboxes on the title form.
      </p>

      <GenreForm />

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
            {genres.map((genre) => (
              <tr key={genre.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 font-medium">{genre.name}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {genre._count.titles}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <ConfirmForm
                    action={deleteGenre}
                    hiddenFields={{ genreId: genre.id }}
                    buttonLabel="Delete"
                    buttonClassName="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                    confirmMessage={`Delete genre "${genre.name}"? Titles using it will lose this genre.`}
                  />
                </td>
              </tr>
            ))}
            {genres.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
                  No genres yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
