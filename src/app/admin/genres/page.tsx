import { prisma } from "@/lib/prisma";
import { deleteGenre } from "@/app/actions/admin";
import GenreForm from "@/components/admin/GenreForm";

export default async function AdminGenresPage() {
  const genres = await prisma.genre.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { titles: true } } },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">Genres</h1>
      <p className="mt-1 text-sm text-muted">
        Genres power the rows on the home page and the checkboxes on the title form.
      </p>

      <GenreForm />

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
            {genres.map((genre) => (
              <tr key={genre.id}>
                <td className="px-4 py-3">{genre.name}</td>
                <td className="px-4 py-3 text-muted">{genre._count.titles}</td>
                <td className="px-4 py-3 text-right">
                  <form action={deleteGenre}>
                    <input type="hidden" name="genreId" value={genre.id} />
                    <button type="submit" className="text-muted hover:text-accent">
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {genres.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-muted">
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
