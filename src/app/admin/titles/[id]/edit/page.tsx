import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateTitle } from "@/app/actions/admin";
import TitleForm from "@/components/admin/TitleForm";
import EpisodeManager from "@/components/admin/EpisodeManager";
import ShowtimeManager from "@/components/admin/ShowtimeManager";
import CastManager from "@/components/admin/CastManager";
import DeleteTitleButton from "@/components/admin/DeleteTitleButton";
import { requireAdmin } from "@/lib/dal";

export default async function EditTitlePage({
  params,
}: PageProps<"/admin/titles/[id]/edit">) {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const { id } = await params;

  const [title, genres] = await Promise.all([
    prisma.title.findUnique({
      where: { id },
      include: {
        genres: true,
        episodes: { orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }] },
        showtimes: { orderBy: { startsAt: "asc" } },
        cast: { include: { person: true }, orderBy: { order: "asc" } },
      },
    }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!title) notFound();

  const boundUpdate = updateTitle.bind(null, title.id);

  return (
    <div>
      <h1 className="text-xl font-semibold">Edit Title</h1>
      <TitleForm
        genres={genres}
        action={boundUpdate}
        submitLabel="Save Changes"
        initialValues={{
          name: title.name,
          type: title.type,
          category: title.category,
          status: title.status,
          releaseAt: title.releaseAt,
          description: title.description,
          releaseYear: title.releaseYear,
          maturityRating: title.maturityRating,
          durationMinutes: title.durationMinutes,
          featured: title.featured,
          theatreRelease: title.theatreRelease,
          genreIds: title.genres.map((g) => g.genreId),
          posterUrl: title.posterUrl,
          backdropUrl: title.backdropUrl,
          videoUrl: title.videoUrl,
          trailerUrl: title.trailerUrl,
        }}
      />

      {title.type === "SERIES" && (
        <EpisodeManager titleId={title.id} episodes={title.episodes} />
      )}

      {title.theatreRelease && (
        <ShowtimeManager titleId={title.id} slug={title.slug} showtimes={title.showtimes} />
      )}

      <CastManager titleId={title.id} cast={title.cast} />

      <div className="mt-10 max-w-2xl rounded-[var(--admin-radius)] border border-[var(--admin-border)] p-4">
        <p className="text-sm font-medium">Danger Zone</p>
        <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
          Permanently deletes this title, its episodes, showtimes, tickets, reviews, and cast
          credits. This can&apos;t be undone.
        </p>
        <div className="mt-3">
          <DeleteTitleButton titleId={title.id} titleName={title.name} />
        </div>
      </div>
    </div>
  );
}
