import Image from "next/image";
import Link from "next/link";

type TheatreTitle = {
  slug: string;
  name: string;
  description: string;
  backdropUrl: string;
  releaseYear: number;
  maturityRating: string;
  durationMinutes: number;
};

export default function TheatreCard({
  title,
  canWatch = true,
}: {
  title: TheatreTitle;
  canWatch?: boolean;
}) {
  return (
    <Link
      href={canWatch ? `/watch/${title.slug}` : `/theatre/${title.slug}/tickets`}
      className="group relative block min-h-64 w-full overflow-hidden sm:aspect-video sm:min-h-0 rounded-lg border border-border bg-surface transition hover:border-accent focus-visible:border-accent"
    >
      <Image
        src={title.backdropUrl}
        alt={title.name}
        fill
        className="object-cover transition duration-300 group-hover:scale-105 group-focus-visible:scale-105"
        sizes="(min-width: 1024px) 45vw, 100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 p-5">
        <span className="cv-gradient-bg mb-2 inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-black">
          New Release
        </span>
        <h3 className="text-xl font-bold sm:text-2xl">{title.name}</h3>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          <span>{title.releaseYear}</span>
          <span className="rounded border border-border px-1.5 py-0.5">
            {title.maturityRating}
          </span>
          <span className="cv-gradient-text font-semibold">Dolby Atmos</span>
        </div>
        <p className="mt-2 line-clamp-2 max-w-md text-sm text-foreground/80">
          {title.description}
        </p>
        <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-accent">
          {canWatch ? "▶ Play in Theatre" : "🎟 Book Tickets"}
        </span>
      </div>
    </Link>
  );
}
