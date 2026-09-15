import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getWrappedStats } from "@/lib/wrapped";
import Navbar from "@/components/Navbar";

export default async function WrappedPage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");

  const stats = await getWrappedStats(profile.id);

  return (
    <div className="bg-background">
      <div className="fixed inset-x-0 top-0 z-30">
        <Navbar
          profileName={profile.name}
          avatarColor={profile.avatarColor}
          isAdmin={user.role === "ADMIN"}
        />
      </div>

      {!stats ? (
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <h1 className="text-2xl font-bold">Nothing to wrap up yet</h1>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Watch a few titles on {profile.name}&apos;s profile and come back — your Wrapped
            builds itself from what you actually watch.
          </p>
          <Link
            href="/browse"
            className="cv-gradient-bg mt-6 rounded-md px-6 py-2.5 text-sm font-semibold text-black"
          >
            Start watching
          </Link>
        </div>
      ) : (
        <WrappedSlides profileName={profile.name} avatarColor={profile.avatarColor} stats={stats} />
      )}
    </div>
  );
}

function Slide({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex h-screen shrink-0 snap-start snap-always flex-col items-center justify-center px-6 pb-16 pt-24 text-center ${className}`}
    >
      {children}
    </section>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-black/60">
      {children}
    </p>
  );
}

function WrappedSlides({
  profileName,
  avatarColor,
  stats,
}: {
  profileName: string;
  avatarColor: string;
  stats: NonNullable<Awaited<ReturnType<typeof getWrappedStats>>>;
}) {
  const year = new Date().getFullYear();
  const hoursLabel = stats.totalHours >= 10 ? Math.round(stats.totalHours) : stats.totalHours.toFixed(1);
  const moviesPct = Math.round((stats.movieViews / stats.totalViews) * 100) || 0;
  const seriesPct = 100 - moviesPct;

  return (
    <div className="h-screen snap-y snap-mandatory overflow-y-scroll">
      {/* Intro */}
      <Slide className="cv-gradient-bg text-black">
        <span
          className="mb-6 flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold text-white shadow-lg"
          style={{ backgroundColor: avatarColor }}
        >
          {profileName.charAt(0).toUpperCase()}
        </span>
        <Eyebrow>Cineverse Wrapped {year}</Eyebrow>
        <h1 className="text-4xl font-black sm:text-6xl">{profileName}&apos;s Year</h1>
        <p className="mt-4 text-sm font-medium text-black/70">Scroll to see your year in watching ↓</p>
      </Slide>

      {/* Hours watched */}
      <Slide className="bg-surface">
        <Eyebrow>Total time streamed</Eyebrow>
        <p className="cv-gradient-text text-7xl font-black sm:text-8xl">{hoursLabel}</p>
        <p className="mt-2 text-lg font-semibold text-foreground">hours*</p>
        <p className="mt-6 max-w-xs text-sm text-muted">
          Across {stats.titlesWatched} title{stats.titlesWatched === 1 ? "" : "s"} and{" "}
          {stats.totalViews} watch session{stats.totalViews === 1 ? "" : "s"}.
        </p>
        <p className="mt-8 text-[11px] text-muted/70">*Estimated from titles opened, not exact playback time.</p>
      </Slide>

      {/* Movies vs series */}
      <Slide className="bg-background">
        <Eyebrow>Your mix</Eyebrow>
        <h2 className="text-3xl font-bold sm:text-4xl">Movies vs. Series</h2>
        <div className="mt-10 flex w-full max-w-sm items-center gap-4">
          <div className="flex-1 text-right">
            <p className="text-3xl font-black text-accent">{moviesPct}%</p>
            <p className="text-xs text-muted">Movies</p>
          </div>
          <div className="h-10 flex-[2] overflow-hidden rounded-full bg-border">
            <div className="flex h-full w-full">
              <div className="cv-gradient-bg h-full" style={{ width: `${moviesPct}%` }} />
              <div className="h-full flex-1 bg-white/20" />
            </div>
          </div>
          <div className="flex-1 text-left">
            <p className="text-3xl font-black text-foreground">{seriesPct}%</p>
            <p className="text-xs text-muted">Series</p>
          </div>
        </div>
      </Slide>

      {/* Top genre + percentile */}
      {stats.topGenre && (
        <Slide className="bg-surface">
          <Eyebrow>Your #1 genre</Eyebrow>
          <h2 className="cv-gradient-text text-5xl font-black sm:text-6xl">{stats.topGenre.name}</h2>
          <p className="mt-4 text-sm text-muted">
            {stats.topGenre.count} watch{stats.topGenre.count === 1 ? "" : "es"} this year
          </p>
          {stats.genrePercentile !== null && (
            <p className="mt-6 max-w-sm text-lg font-semibold text-foreground">
              You&apos;re in the top {stats.genrePercentile}% of {stats.topGenre.name.toLowerCase()}{" "}
              watchers on Cineverse.
            </p>
          )}
        </Slide>
      )}

      {/* Most watched title */}
      {stats.mostWatched && (
        <Slide className="bg-background">
          <Eyebrow>Your most-watched title</Eyebrow>
          <div className="relative mt-4 h-56 w-36 overflow-hidden rounded-lg shadow-2xl">
            <Image
              src={stats.mostWatched.title.posterUrl}
              alt={stats.mostWatched.title.name}
              fill
              className="object-cover"
              sizes="144px"
            />
          </div>
          <h2 className="mt-6 text-2xl font-bold sm:text-3xl">{stats.mostWatched.title.name}</h2>
          <p className="mt-2 text-sm text-muted">
            Watched {stats.mostWatched.count} time{stats.mostWatched.count === 1 ? "" : "s"}
          </p>
          <Link
            href={`/title/${stats.mostWatched.title.slug}`}
            className="cv-gradient-bg mt-6 rounded-md px-6 py-2.5 text-sm font-semibold text-black"
          >
            Watch again
          </Link>
        </Slide>
      )}

      {/* Outro */}
      <Slide className="cv-gradient-bg text-black">
        <Eyebrow>That&apos;s a wrap</Eyebrow>
        <h2 className="text-3xl font-black sm:text-4xl">See you next year, {profileName}.</h2>
        <div className="mt-8 flex gap-3">
          <Link href="/browse" className="rounded-md bg-black px-6 py-2.5 text-sm font-semibold text-white">
            Back to Browse
          </Link>
          <Link
            href="/browse/history"
            className="rounded-md border border-black/30 px-6 py-2.5 text-sm font-semibold text-black hover:bg-black/10"
          >
            Full history
          </Link>
        </div>
      </Slide>
    </div>
  );
}
