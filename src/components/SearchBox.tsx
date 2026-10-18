"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { fetchSearchSuggestions } from "@/app/actions/catalog";

type Suggestion = { id: string; slug: string; name: string; posterUrl: string };

const DEBOUNCE_MS = 200;

export default function SearchBox({ initialQuery }: { initialQuery: string }) {
  const [value, setValue] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (value.trim().length < 2) {
        setSuggestions([]);
        return;
      }
      const results = await fetchSearchSuggestions(value);
      setSuggestions(results);
      setOpen(true);
    }, DEBOUNCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={rootRef} className="relative max-w-md">
      <form method="GET">
        <input
          type="text"
          name="q"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Search movies and shows"
          autoFocus
          autoComplete="off"
          className="w-full rounded-md border border-border bg-surface px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
        />
      </form>

      {open && suggestions.length > 0 && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 rounded-lg border border-border bg-surface/95 backdrop-blur">
          {suggestions.map((s) => (
            <Link
              key={s.id}
              href={`/title/${s.slug}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 border-b border-border/60 px-3 py-2 text-sm last:border-b-0 hover:bg-white/5"
            >
              <div className="relative h-10 w-7 flex-shrink-0 overflow-hidden rounded bg-background">
                <Image src={s.posterUrl} alt={s.name} fill className="object-cover" sizes="28px" />
              </div>
              <span className="line-clamp-1">{s.name}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
