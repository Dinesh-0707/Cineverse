"use client";

import { useEffect, useState } from "react";

export default function TrailerButton({
  trailerUrl,
  titleName,
}: {
  trailerUrl: string;
  titleName: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-md border border-border bg-white/10 px-6 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/20"
      >
        ▶ Watch Trailer
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-lg hover:bg-black/80"
              aria-label="Close trailer"
            >
              ✕
            </button>
            <video
              src={trailerUrl}
              controls
              autoPlay
              className="aspect-video w-full"
            />
            <p className="px-4 py-3 text-sm text-muted">
              Trailer — {titleName}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
