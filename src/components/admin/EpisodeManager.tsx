"use client";

import { useActionState } from "react";
import { addEpisode, deleteEpisode } from "@/app/actions/admin";
import type { EpisodeFormState } from "@/lib/definitions";

type Episode = {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  durationMinutes: number;
};

export default function EpisodeManager({
  titleId,
  episodes,
}: {
  titleId: string;
  episodes: Episode[];
}) {
  const boundAdd = addEpisode.bind(null, titleId);
  const [state, formAction, pending] = useActionState<EpisodeFormState, FormData>(
    boundAdd,
    undefined
  );

  return (
    <div className="mt-10 max-w-2xl">
      <h2 className="text-xl font-semibold">Episodes</h2>

      <div className="mt-4 flex flex-col divide-y divide-border rounded-lg border border-border">
        {episodes.map((ep) => (
          <div key={ep.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              S{ep.seasonNumber}E{ep.episodeNumber} · {ep.name} ({ep.durationMinutes}m)
            </span>
            <form action={deleteEpisode}>
              <input type="hidden" name="episodeId" value={ep.id} />
              <input type="hidden" name="titleId" value={titleId} />
              <button type="submit" className="text-muted hover:text-accent">
                Remove
              </button>
            </form>
          </div>
        ))}
        {episodes.length === 0 && (
          <p className="px-4 py-4 text-sm text-muted">No episodes yet.</p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted">Season</label>
          <input
            name="seasonNumber"
            type="number"
            defaultValue={1}
            className="w-20 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Episode</label>
          <input
            name="episodeNumber"
            type="number"
            defaultValue={1}
            className="w-20 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs text-muted">Name</label>
          <input
            name="name"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Duration (min)</label>
          <input
            name="durationMinutes"
            type="number"
            defaultValue={30}
            className="w-24 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-border px-4 py-2 text-sm hover:border-foreground disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Episode"}
        </button>
      </form>
      {state?.message && <p className="mt-2 text-xs text-muted">{state.message}</p>}
    </div>
  );
}
