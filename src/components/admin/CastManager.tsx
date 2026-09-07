"use client";

import { useActionState } from "react";
import { addCastMember, deleteCastMember } from "@/app/actions/admin";
import type { CastFormState } from "@/lib/definitions";

type CastMember = {
  role: string;
  characterName: string | null;
  person: { id: string; name: string };
};

const ROLES = ["Actor", "Director", "Writer", "Producer"] as const;

export default function CastManager({
  titleId,
  cast,
}: {
  titleId: string;
  cast: CastMember[];
}) {
  const boundAdd = addCastMember.bind(null, titleId);
  const [state, formAction, pending] = useActionState<CastFormState, FormData>(
    boundAdd,
    undefined
  );

  return (
    <div className="mt-10 max-w-2xl">
      <h2 className="text-xl font-semibold">Cast &amp; Crew</h2>

      <div className="mt-4 flex flex-col divide-y divide-border rounded-lg border border-border">
        {cast.map((c) => (
          <div
            key={`${c.person.id}-${c.role}`}
            className="flex items-center justify-between px-4 py-3 text-sm"
          >
            <span>
              {c.person.name} · {c.role}
              {c.characterName ? ` as ${c.characterName}` : ""}
            </span>
            <form action={deleteCastMember}>
              <input type="hidden" name="titleId" value={titleId} />
              <input type="hidden" name="personId" value={c.person.id} />
              <input type="hidden" name="role" value={c.role} />
              <button type="submit" className="text-muted hover:text-accent">
                Remove
              </button>
            </form>
          </div>
        ))}
        {cast.length === 0 && (
          <p className="px-4 py-4 text-sm text-muted">No cast or crew credited yet.</p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-xs text-muted">Person</label>
          <input
            name="personName"
            placeholder="Full name"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Role</label>
          <select
            name="role"
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs text-muted">Character (optional)</label>
          <input
            name="characterName"
            placeholder="e.g. Detective Reyes"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-border px-4 py-2 text-sm hover:border-foreground disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Credit"}
        </button>
      </form>
      {state?.message && <p className="mt-2 text-xs text-muted">{state.message}</p>}
    </div>
  );
}
