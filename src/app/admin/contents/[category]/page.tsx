import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import { categoryBySlug } from "@/lib/content-categories";
import { requireAdmin } from "@/lib/dal";

export default async function ContentListPage({
  params,
  searchParams,
}: PageProps<"/admin/contents/[category]">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const { category: slug } = await params;
  const category = categoryBySlug(slug);
  if (!category) notFound();

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const genre = typeof sp.genre === "string" ? sp.genre : "";

  const [titles, genres, base] = await Promise.all([
    prisma.title.findMany({
      where: {
        category: category.value,
        ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}),
        ...(genre ? { genres: { some: { genreId: genre } } } : {}),
      },
      include: { genres: { include: { genre: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    adminPath("/contents"),
  ]);

  const inputClass =
    "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

  return (
    <div>
      <Link href={base} className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]">
        ← Access contents
      </Link>
      <h1 className="mt-2 text-xl font-semibold">{category.plural}</h1>

      <form
        method="get"
        className="mt-6 flex flex-wrap items-center gap-3 border-b border-[var(--admin-border)] pb-4"
      >
        <span className="mr-2 text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
          Titles
        </span>
        <input
          name="q"
          defaultValue={q}
          placeholder="Search"
          aria-label="Search titles"
          className={`w-56 ${inputClass}`}
        />
        <select name="genre" defaultValue={genre} aria-label="Filter by genre" className={inputClass}>
          <option value="">Filter: all genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
        >
          Apply
        </button>
        {(q || genre) && (
          <Link
            href={`${base}/${category.slug}`}
            className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-4 overflow-x-auto rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <table className="w-full text-left text-sm">
          <tbody className="divide-y divide-[var(--admin-border)]">
            {titles.map((title) => (
              <tr key={title.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 font-medium">{title.name}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {title.genres.map((g) => g.genre.name).join(", ") || "—"}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`${base}/${category.slug}/${title.id}`}
                    className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]"
                  >
                    Access
                  </Link>
                </td>
              </tr>
            ))}
            {titles.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
                  {q || genre
                    ? `No ${category.plural.toLowerCase()} match that search.`
                    : `No ${category.plural.toLowerCase()} yet. Add one from Upload New and pick “${category.plural}” as the content type.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
