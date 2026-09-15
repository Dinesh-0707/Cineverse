import Image from "next/image";
import Link from "next/link";

const TILE_COLORS = [
  "#f97316",
  "#ec4899",
  "#8b5cf6",
  "#22c55e",
  "#0ea5e9",
  "#eab308",
];

type KidsTitle = {
  id: string;
  slug: string;
  name: string;
  posterUrl: string;
};

export default function KidsBrowse({
  profileName,
  titles,
}: {
  profileName: string;
  titles: KidsTitle[];
}) {
  return (
    <div
      className="min-h-screen pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(236,72,153,0.15), transparent 55%), var(--color-background)",
      }}
    >
      <header className="flex items-center justify-between px-6 py-6 sm:px-12">
        <span className="text-2xl font-black tracking-tight" style={{ color: "#ec4899" }}>
          CINEVERSE KIDS
        </span>
        <Link
          href="/profiles"
          className="rounded-full border-2 border-white/30 px-4 py-1.5 text-sm font-semibold text-white hover:border-white"
        >
          Switch Profile
        </Link>
      </header>

      <div className="px-6 sm:px-12">
        <h1 className="text-3xl font-black sm:text-4xl">
          Hey {profileName}! 👋 What do you want to watch?
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-5 px-6 sm:grid-cols-3 sm:gap-6 sm:px-12 md:grid-cols-4 lg:grid-cols-5">
        {titles.map((title, i) => (
          <Link
            key={title.id}
            href={`/title/${title.slug}`}
            className="group flex flex-col items-center gap-2 transition hover:scale-105 focus-visible:scale-105"
          >
            <div
              className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border-4 shadow-lg"
              style={{ borderColor: TILE_COLORS[i % TILE_COLORS.length] }}
            >
              <Image
                src={title.posterUrl}
                alt={title.name}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 20vw, (min-width: 640px) 25vw, 50vw"
              />
            </div>
            <span className="text-center text-sm font-bold">{title.name}</span>
          </Link>
        ))}
      </div>

      {titles.length === 0 && (
        <p className="px-6 py-16 text-center text-muted sm:px-12">
          No kids titles yet — check back soon!
        </p>
      )}
    </div>
  );
}
