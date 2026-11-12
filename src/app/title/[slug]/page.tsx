import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isKidsSafeTitle } from "@/lib/kids";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import {
  getMyReview,
  getReviews,
  getTitleBySlug,
  isInMyList,
  isVisibleToViewer,
} from "@/lib/catalog";
import { formatDuration, timeAgo } from "@/lib/utils";
import { hasTheatreAccess } from "@/lib/tickets";
import Navbar from "@/components/Navbar";
import MyListButton from "@/components/MyListButton";
import TrailerButton from "@/components/TrailerButton";
import StarRating from "@/components/StarRating";
import ReviewForm from "@/components/ReviewForm";

export default async function TitleDetailPage({
  params,
}: PageProps<"/title/[slug]">) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();

  const title = await getTitleBySlug(slug);
  if (!title) notFound();
  if (!isVisibleToViewer(title) && user.role !== "ADMIN") notFound();
  // A Kids profile can only open Kids titles, even if it types the address.
  if (profile.isKids && !isKidsSafeTitle(title)) notFound();

  const [inList, reviews, myReview, canWatch] = await Promise.all([
    isInMyList(profile.id, title.id),
    getReviews(title.id),
    getMyReview(profile.id, title.id),
    title.theatreRelease
      ? hasTheatreAccess(user, profile.id, title.id)
      : Promise.resolve(true),
  ]);

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
        isKids={profile.isKids}
      />

      <div className="relative -mt-20 h-[42vw] max-h-[480px] min-h-[280px] w-full">
        <Image
          src={title.backdropUrl}
          alt={title.name}
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 cv-hero-fade" />
      </div>

      <div className="relative -mt-24 bg-gradient-to-t from-background via-background/80 to-transparent pt-16">
        <div className="mx-auto max-w-4xl px-6 sm:px-12">
        {title.theatreRelease && (
          <span className="cv-gradient-text mb-2 block text-xs font-bold uppercase tracking-[0.3em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            Cineverse Theatre · New Release
          </span>
        )}
        <h1 className="text-3xl font-extrabold drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-4xl">
          {title.name}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>{title.releaseYear}</span>
          <span className="rounded border border-border px-1.5 py-0.5">
            {title.maturityRating}
          </span>
          <span>{formatDuration(title.durationMinutes)}</span>
          <span>{title.type === "SERIES" ? "Series" : "Movie"}</span>
          {title.ratingCount > 0 && (
            <span className="flex items-center gap-1.5">
              <StarRating value={title.ratingAvg} />
              <span>
                {title.ratingAvg.toFixed(1)} ({title.ratingCount})
              </span>
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {canWatch ? (
            <Link
              href={`/watch/${title.slug}`}
              className="flex items-center gap-2 rounded-md bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/85"
            >
              ▶ Play
            </Link>
          ) : (
            <Link
              href={`/theatre/${title.slug}/tickets`}
              className="cv-gradient-bg flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-semibold text-black"
            >
              🎟 Book Tickets
            </Link>
          )}
          <TrailerButton trailerUrl={title.trailerUrl} titleName={title.name} />
          <MyListButton titleId={title.id} initialInList={inList} />
        </div>

        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-foreground/90 sm:text-base">
          {title.description}
        </p>

        <div className="mt-6 flex flex-wrap gap-2 text-xs text-muted">
          {title.genres.map((g) => (
            <span key={g.genreId} className="rounded-full border border-border px-3 py-1">
              {g.genre.name}
            </span>
          ))}
        </div>

        {title.cast.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Cast &amp; Crew
            </h2>
            <div className="flex flex-wrap gap-4">
              {title.cast.map((c) => (
                <Link
                  key={`${c.personId}-${c.role}`}
                  href={`/person/${c.person.id}`}
                  className="group flex w-20 flex-col items-center gap-2 text-center"
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-full border border-border transition group-hover:border-accent group-focus-visible:border-accent">
                    <Image
                      src={c.person.photoUrl}
                      alt={c.person.name}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  <span className="line-clamp-1 text-xs font-medium group-hover:text-accent group-focus-visible:text-accent">
                    {c.person.name}
                  </span>
                  <span className="line-clamp-1 text-[10px] text-muted">
                    {c.characterName ?? c.role}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {title.type === "SERIES" && title.episodes.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-xl font-semibold">Episodes</h2>
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {title.episodes.map((ep) => (
                <Link
                  key={ep.id}
                  href={`/watch/${title.slug}?ep=${ep.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-4 transition hover:bg-surface"
                >
                  <div>
                    <p className="text-sm font-medium">
                      S{ep.seasonNumber}E{ep.episodeNumber} · {ep.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {formatDuration(ep.durationMinutes)}
                    </p>
                  </div>
                  <span className="text-lg">▶</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Ratings & Reviews</h2>
          <ReviewForm
            titleId={title.id}
            slug={title.slug}
            initialRating={myReview?.rating}
            initialComment={myReview?.comment}
          />

          {reviews.length === 0 && (
            <p className="mt-4 text-sm text-muted">No reviews yet. Be the first to rate this title.</p>
          )}

          {reviews.length > 0 && (
            <div className="mt-6 flex flex-col gap-4">
              {reviews.map((review) => (
                <div key={review.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold text-white"
                      style={{ backgroundColor: review.profile.avatarColor }}
                    >
                      {review.profile.name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{review.profile.name}</p>
                      <p className="text-xs text-muted">{timeAgo(review.createdAt)}</p>
                    </div>
                    <div className="ml-auto">
                      <StarRating value={review.rating} />
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-3 text-sm text-foreground/90">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
