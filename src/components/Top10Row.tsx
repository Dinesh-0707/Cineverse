"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type RowTitle = {
  id: string;
  slug: string;
  name: string;
  posterUrl: string;
  releaseYear: number;
  maturityRating: string;
  description?: string;
  trailerUrl?: string;
  ratingAvg?: number;
  ratingCount?: number;
};

const PREVIEW_DELAY_MS = 500;

function Top10Card({ title, rank }: { title: RowTitle; rank: number }) {
  const [hovered, setHovered] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleEnter() {
    setHovered(true);
    timerRef.current = setTimeout(() => setShowPreview(true), PREVIEW_DELAY_MS);
  }

  function handleLeave() {
    setHovered(false);
    setShowPreview(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  }

  return (
    <Link
      href={`/title/${title.slug}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className="group relative flex flex-shrink-0 items-end hover:z-30 focus-visible:z-30"
    >
      <span
        aria-hidden
        className="cv-top10-number select-none pr-1 text-[4.5rem] font-black leading-[0.8] sm:text-[6rem]"
      >
        {rank}
      </span>
      <div className="flex w-28 flex-shrink-0 flex-col -ml-3 transition-transform duration-300 ease-out group-hover:scale-110 group-focus-visible:scale-110 sm:-ml-4 sm:w-36">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-t-md bg-surface shadow-lg">
          {showPreview && title.trailerUrl ? (
            <video
              src={title.trailerUrl}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <Image
              src={title.posterUrl}
              alt={title.name}
              fill
              className="object-cover"
              sizes="144px"
            />
          )}

          {!!title.ratingCount && (
            <span className="absolute right-1.5 top-1.5 z-10 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
              ★ {title.ratingAvg?.toFixed(1)}
            </span>
          )}

          <div
            className={`absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/10 to-transparent p-2 transition-opacity ${
              hovered ? "opacity-100" : "opacity-0"
            }`}
          >
            <p className="line-clamp-1 text-xs font-semibold">{title.name}</p>
            <p className="mt-0.5 text-[10px] text-muted">
              {title.releaseYear} · {title.maturityRating}
            </p>
            {showPreview && title.trailerUrl && (
              <span className="mt-1 w-fit rounded bg-accent/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent">
                ▶ Now Previewing
              </span>
            )}
          </div>
        </div>

        {title.description && (
          <div
            className={`overflow-hidden rounded-b-md border border-t-0 border-border bg-surface transition-[max-height,opacity] duration-300 ease-out ${
              hovered ? "max-h-28 opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <p className="line-clamp-4 p-2.5 text-[10px] leading-snug text-foreground/80">
              {title.description}
            </p>
          </div>
        )}
      </div>
    </Link>
  );
}

export default function Top10Row({ titles }: { titles: RowTitle[] }) {
  if (titles.length === 0) return null;

  return (
    <section className="px-6 sm:px-12">
      <h2 className="mb-3 text-lg font-semibold sm:text-xl">
        Top 10 in Cineverse Today
      </h2>
      <div className="cv-scroll-row flex gap-4 overflow-x-auto pb-4">
        {titles.map((title, i) => (
          <Top10Card key={title.id} title={title} rank={i + 1} />
        ))}
      </div>
    </section>
  );
}
