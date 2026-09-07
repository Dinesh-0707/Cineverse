import Image from "next/image";
import Link from "next/link";

type HeroTitle = {
  slug: string;
  name: string;
  description: string;
  backdropUrl: string;
  maturityRating: string;
  releaseYear: number;
};

export default function HeroBanner({ title }: { title: HeroTitle }) {
  return (
    <div className="relative h-[56vw] max-h-[640px] min-h-[380px] w-full">
      <Image
        src={title.backdropUrl}
        alt={title.name}
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 cv-hero-fade" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/10 to-transparent" />

      <div className="absolute bottom-16 left-6 max-w-xl sm:left-12">
        <h1 className="text-3xl font-extrabold drop-shadow-lg sm:text-5xl">
          {title.name}
        </h1>
        <div className="mt-3 flex items-center gap-3 text-sm text-muted">
          <span className="rounded border border-border px-1.5 py-0.5">
            {title.maturityRating}
          </span>
          <span>{title.releaseYear}</span>
        </div>
        <p className="mt-4 line-clamp-3 text-sm text-foreground/90 sm:text-base">
          {title.description}
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href={`/watch/${title.slug}`}
            className="flex items-center gap-2 rounded-md bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/85"
          >
            ▶ Play
          </Link>
          <Link
            href={`/title/${title.slug}`}
            className="flex items-center gap-2 rounded-md bg-white/20 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/30"
          >
            More Info
          </Link>
        </div>
      </div>
    </div>
  );
}
