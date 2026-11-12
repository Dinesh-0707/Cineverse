import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import { categoryBySlug } from "@/lib/content-categories";
import ContentEditor from "@/components/admin/ContentEditor";
import ConfirmForm from "@/components/admin/ConfirmForm";
import StatusBadge from "@/components/admin/StatusBadge";
import { deleteContent, setContentStatus } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/dal";

export default async function ContentDetailPage({
  params,
}: PageProps<"/admin/contents/[category]/[id]">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const { category: slug, id } = await params;
  const category = categoryBySlug(slug);
  if (!category) notFound();

  const [title, genres, base, titlesBase] = await Promise.all([
    prisma.title.findUnique({
      where: { id },
      include: {
        genres: true,
        cast: { include: { person: true }, orderBy: { order: "asc" } },
      },
    }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    adminPath("/contents"),
    adminPath("/titles"),
  ]);
  if (!title || title.category !== category.value) notFound();

  // "Live" needs both PUBLISHED and a release date that has passed — the same
  // rule browse and search use.
  // eslint-disable-next-line react-hooks/purity -- Server Component: renders once per request, not a reactive client render
  const now = Date.now();
  const isDraft = title.status === "DRAFT";
  const isScheduled = !isDraft && title.releaseAt.getTime() > now;
  const nextStatus = isDraft ? "PUBLISHED" : "DRAFT";
  const buttonClass =
    "rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]";

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`${base}/${category.slug}`}
          className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
        >
          ← {category.plural}
        </Link>
        <div className="flex items-center gap-3">
          {isDraft ? (
            <StatusBadge label="Draft" variant="outline" />
          ) : isScheduled ? (
            <StatusBadge
              label={`Scheduled ${title.releaseAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`}
              variant="dashed"
            />
          ) : (
            <StatusBadge label="Published" variant="solid" />
          )}
          <ConfirmForm
            action={setContentStatus.bind(null, title.id)}
            hiddenFields={{ status: nextStatus }}
            buttonLabel={isDraft ? "Publish" : "Unpublish"}
            buttonClassName={buttonClass}
            confirmMessage={
              isDraft
                ? `Publish "${title.name}"? It becomes visible to viewers right away.`
                : `Unpublish "${title.name}"? Viewers won't be able to find or watch it.`
            }
          />
        </div>
      </div>
      <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">
        {isDraft
          ? "Draft: hidden from viewers. Publish makes it live now."
          : isScheduled
            ? "Scheduled: goes live on its release date. Unpublish pulls it back to a draft."
            : "Published: visible in browse, search and playback. Unpublish hides it everywhere."}
      </p>
      <ContentEditor
        titleId={title.id}
        singular={category.singular}
        genres={genres}
        manageCastHref={`${titlesBase}/${title.id}/edit`}
        cast={title.cast.map((c) => ({
          key: `${c.personId}-${c.role}`,
          name: c.person.name,
          role: c.characterName ?? c.role,
        }))}
        initial={{
          name: title.name,
          releaseYear: title.releaseYear,
          durationMinutes: title.durationMinutes,
          maturityRating: title.maturityRating,
          description: title.description,
          languages: title.languages.join(", "),
          genreIds: title.genres.map((g) => g.genreId),
          posterUrl: title.posterUrl,
          videoUrl: title.videoUrl,
          trailerUrl: title.trailerUrl,
        }}
      />

      <div className="mt-10 border-t border-[var(--admin-border)] pt-6">
        <p className="text-sm font-medium">Delete {category.singular}</p>
        <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
          Permanent: removes it along with its ratings, viewing history and list entries. To just hide
          it, use Unpublish.
        </p>
        <div className="mt-3">
          <ConfirmForm
            action={deleteContent.bind(null, title.id)}
            buttonLabel={`Delete ${category.singular}`}
            buttonClassName={buttonClass}
            confirmMessage={`Permanently delete "${title.name}"? This can't be undone.`}
          />
        </div>
      </div>
    </div>
  );
}
