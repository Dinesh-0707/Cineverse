"use client";

import { useEffect, useState } from "react";
import { fetchReactionCounts, postReaction } from "@/app/actions/reactions";

const REACTION_EMOJIS = ["❤️", "😂", "😮", "👏", "🔥"] as const;
const INTERMISSION_WINDOW_MS = 3 * 60 * 1000;
const COUNTS_POLL_MS = 4000;

export default function TheatreSync({
  showtimeId,
  startsAtMs,
  durationMinutes,
}: {
  showtimeId: string;
  startsAtMs: number;
  durationMinutes: number;
}) {
  const intermissionAt = startsAtMs + (durationMinutes / 2) * 60 * 1000;
  const [now, setNow] = useState(() => Date.now());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const data = await fetchReactionCounts(showtimeId);
      if (!cancelled) setCounts(data);
    }
    load();
    const poll = setInterval(load, COUNTS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [showtimeId]);

  const showIntermission =
    !dismissed && now >= intermissionAt && now < intermissionAt + INTERMISSION_WINDOW_MS;

  function handleReact(emoji: string) {
    setCounts((prev) => ({ ...prev, [emoji]: (prev[emoji] ?? 0) + 1 }));
    postReaction(showtimeId, emoji);
  }

  return (
    <>
      {showIntermission && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-accent/40 bg-black/80 px-5 py-3 text-sm text-white backdrop-blur">
            <span>
              🎬 <strong>Intermission</strong> — synchronized with everyone at this showtime.
              Back shortly.
            </span>
            <button
              onClick={() => setDismissed(true)}
              className="text-xs text-muted hover:text-foreground"
              aria-label="Dismiss intermission banner"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-20 right-4 z-20 flex flex-col items-end gap-2 sm:right-8">
        <div className="flex gap-2">
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => handleReact(emoji)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-xl backdrop-blur transition hover:scale-110 hover:bg-black/80"
            >
              {emoji}
              {!!counts[emoji] && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-black">
                  {counts[emoji]}
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="text-[10px] text-muted">React with everyone watching now</span>
      </div>
    </>
  );
}
