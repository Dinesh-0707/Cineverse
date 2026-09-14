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

const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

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
      <h2 className="text-lg font-semibold">Episodes</h2>

      <div className="mt-4 flex flex-col divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {episodes.map((ep) => (
          <div key={ep.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              S{ep.seasonNumber}E{ep.episodeNumber} · {ep.name} ({ep.durationMinutes}m)
            </span>
            <form
              action={deleteEpisode}
              onSubmit={(e) => {
                if (!confirm(`Remove S${ep.seasonNumber}E${ep.episodeNumber} "${ep.name}"?`)) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="episodeId" value={ep.id} />
              <input type="hidden" name="titleId" value={titleId} />
              <button
                type="submit"
                className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
              >
                Remove
              </button>
            </form>
          </div>
        ))}
        {episodes.length === 0 && (
          <p className="px-4 py-4 text-sm text-[var(--admin-text-secondary)]">No episodes yet.</p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Season</label>
          <input name="seasonNumber" type="number" defaultValue={1} className={`w-20 ${inputClass}`} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Episode</label>
          <input name="episodeNumber" type="number" defaultValue={1} className={`w-20 ${inputClass}`} />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Name</label>
          <input name="name" className={`w-full ${inputClass}`} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">
            Duration (min)
          </label>
          <input
            name="durationMinutes"
            type="number"
            defaultValue={30}
            className={`w-24 ${inputClass}`}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm hover:border-[var(--admin-accent)] disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Episode"}
        </button>
      </form>
      {state?.message && (
        <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">{state.message}</p>
      )}
    </div>
  );
}
