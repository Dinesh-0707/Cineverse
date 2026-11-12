import { notFound, redirect } from "next/navigation";
import { isKidsSafeTitle } from "@/lib/kids";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getTitleBySlug, getWatchProgress, isVisibleToViewer } from "@/lib/catalog";
import { recordView } from "@/lib/analytics";
import { getActiveShowtimeTicket, hasTheatreAccess } from "@/lib/tickets";
import VideoPlayer from "@/components/VideoPlayer";

export default async function WatchPage({
  params,
  searchParams,
}: PageProps<"/watch/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const episodeParam = typeof sp.ep === "string" ? sp.ep : undefined;

  const user = await getCurrentUser();
  // proxy.ts already sends anyone without a plan to /plans; this repeats the
  // check against the database so playback never depends on that alone.
  if (user.subscriptionStatus !== "ACTIVE") {
    const back = `/watch/${encodeURIComponent(slug)}${episodeParam ? `?ep=${encodeURIComponent(episodeParam)}` : ""}`;
    redirect(`/plans?next=${encodeURIComponent(back)}`);
  }
  const profile = await getCurrentProfile();
  const title = await getTitleBySlug(slug);
  if (!title) notFound();
  if (!isVisibleToViewer(title) && user.role !== "ADMIN") notFound();
  // Same rule as the title page: a Kids profile can't play anything outside Kids.
  if (profile.isKids && !isKidsSafeTitle(title)) notFound();

  let showtime: { id: string; startsAtMs: number; durationMinutes: number } | undefined;
  if (title.theatreRelease) {
    const canWatch = await hasTheatreAccess(user, profile.id, title.id);
    if (!canWatch) redirect(`/theatre/${title.slug}/tickets`);

    const showtimeTicket = await getActiveShowtimeTicket(profile.id, title.id);
    if (showtimeTicket?.showtime) {
      showtime = {
        id: showtimeTicket.showtime.id,
        startsAtMs: showtimeTicket.showtime.startsAt.getTime(),
        durationMinutes: title.durationMinutes,
      };
    }
  }

  const episode = episodeParam
    ? title.episodes.find((e) => e.id === episodeParam)
    : title.type === "SERIES"
      ? title.episodes[0]
      : undefined;

  if (title.type === "SERIES" && !episode) notFound();

  await recordView(title.id, profile.id);

  const videoUrl = episode ? episode.videoUrl : title.videoUrl;
  const hlsManifestUrl = episode ? episode.hlsManifestUrl : title.hlsManifestUrl;
  const heading = episode
    ? `${title.name} — S${episode.seasonNumber}E${episode.episodeNumber} ${episode.name}`
    : title.name;

  const progress = await getWatchProgress(profile.id, title.id);
  const startAt =
    progress && (!episode || progress.episodeId === episode.id)
      ? progress.progressSeconds
      : 0;

  return (
    <VideoPlayer
      titleId={title.id}
      episodeId={episode?.id}
      hlsManifestUrl={hlsManifestUrl}
      videoUrl={videoUrl}
      startAt={startAt}
      backHref={`/title/${title.slug}`}
      heading={heading}
      theatreMode={title.theatreRelease}
      showtime={showtime}
    />
  );
}
