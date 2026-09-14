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

const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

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
      <h2 className="text-lg font-semibold">Cast &amp; Crew</h2>

      <div className="mt-4 flex flex-col divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {cast.map((c) => (
          <div
            key={`${c.person.id}-${c.role}`}
            className="flex items-center justify-between px-4 py-3 text-sm"
          >
            <span>
              {c.person.name} · {c.role}
              {c.characterName ? ` as ${c.characterName}` : ""}
            </span>
            <form
              action={deleteCastMember}
              onSubmit={(e) => {
                if (!confirm(`Remove ${c.person.name} (${c.role}) from the credits?`)) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="titleId" value={titleId} />
              <input type="hidden" name="personId" value={c.person.id} />
              <input type="hidden" name="role" value={c.role} />
              <button
                type="submit"
                className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
              >
                Remove
              </button>
            </form>
          </div>
        ))}
        {cast.length === 0 && (
          <p className="px-4 py-4 text-sm text-[var(--admin-text-secondary)]">
            No cast or crew credited yet.
          </p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Person</label>
          <input name="personName" placeholder="Full name" className={`w-full ${inputClass}`} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Role</label>
          <select name="role" className={inputClass}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">
            Character (optional)
          </label>
          <input
            name="characterName"
            placeholder="e.g. Detective Reyes"
            className={`w-full ${inputClass}`}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm hover:border-[var(--admin-accent)] disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Credit"}
        </button>
      </form>
      {state?.message && (
        <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">{state.message}</p>
      )}
    </div>
  );
}
