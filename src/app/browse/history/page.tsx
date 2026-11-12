import Image from "next/image";
import Link from "next/link";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getRecentlyWatched } from "@/lib/catalog";
import { formatDuration, timeAgo } from "@/lib/utils";
import Navbar from "@/components/Navbar";
import { redirect } from "next/navigation";

export default async function HistoryPage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");
  const history = await getRecentlyWatched(profile.id);

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="px-6 pt-4 sm:px-12">
        <h1 className="text-3xl font-bold">Recently Watched</h1>
        <p className="mt-1 text-sm text-muted">
          Everything {profile.name} has watched on this profile.
        </p>

        <div className="mt-8 flex flex-col divide-y divide-border rounded-lg border border-border">
          {history.map((entry) => {
            const durationMinutes = entry.episode?.durationMinutes ?? entry.title.durationMinutes;
            const totalSeconds = durationMinutes * 60;
            const pct = totalSeconds
              ? Math.min(100, Math.round((entry.progressSeconds / totalSeconds) * 100))
              : 0;
            const watchHref = entry.episodeId
              ? `/watch/${entry.title.slug}?ep=${entry.episodeId}`
              : `/watch/${entry.title.slug}`;

            return (
              <Link
                key={entry.id}
                href={watchHref}
                className="flex items-center gap-4 px-4 py-4 transition hover:bg-surface"
              >
                <div className="relative h-20 w-32 flex-shrink-0 overflow-hidden rounded-md bg-background">
                  <Image
                    src={entry.title.posterUrl}
                    alt={entry.title.name}
                    fill
                    className="object-cover"
                    sizes="128px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {entry.title.name}
                    {entry.episode && (
                      <span className="ml-2 text-xs font-normal text-muted">
                        S{entry.episode.seasonNumber}E{entry.episode.episodeNumber} ·{" "}
                        {entry.episode.name}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Watched {timeAgo(entry.updatedAt)} · {formatDuration(durationMinutes)}
                  </p>
                  <div className="mt-2 h-1 w-full max-w-xs overflow-hidden rounded-full bg-border">
                    <div className="cv-gradient-bg h-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="hidden text-sm font-semibold text-accent sm:inline">
                  {pct >= 95 ? "Watch Again" : "Resume"}
                </span>
              </Link>
            );
          })}
        </div>

        {history.length === 0 && (
          <p className="mt-16 text-center text-muted">
            Nothing watched yet — head to{" "}
            <Link href="/browse" className="text-accent hover:underline">
              Home
            </Link>{" "}
            to start watching.
          </p>
        )}
      </div>
    </div>
  );
}
