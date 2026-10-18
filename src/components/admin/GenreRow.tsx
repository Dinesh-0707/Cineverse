"use client";

import { useActionState, useState } from "react";
import { deleteGenre, renameGenre } from "@/app/actions/admin";
import ConfirmForm from "@/components/admin/ConfirmForm";

const linkButton =
  "text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]";

export default function GenreRow({
  id,
  name,
  titleCount,
}: {
  id: string;
  name: string;
  titleCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(renameGenre, undefined);

  // A successful rename closes the editor; opening it again re-arms it.
  const [doneState, setDoneState] = useState(state);
  const renamed = state?.message === "Genre renamed." && state !== doneState;
  const editing = open && !renamed;
  const setEditing = (next: boolean) => {
    setOpen(next);
    if (next) setDoneState(state);
  };

  const error = state?.errors?.name?.[0] ?? (state?.message !== "Genre renamed." ? state?.message : undefined);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      {editing ? (
        <form action={formAction} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <input type="hidden" name="genreId" value={id} />
          <input
            name="name"
            defaultValue={name}
            aria-label={`New name for ${name}`}
            autoFocus
            className="w-48 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-sm outline-none focus:border-[var(--admin-accent)]"
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-3 py-1.5 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={() => setEditing(false)} className={linkButton}>
            Cancel
          </button>
          {error && <p className="w-full text-xs text-[var(--admin-text-secondary)]">{error}</p>}
        </form>
      ) : (
        <>
          <span className="min-w-0 flex-1 font-medium">{name}</span>
          <span className="text-sm text-[var(--admin-text-secondary)]">
            {titleCount} {titleCount === 1 ? "title" : "titles"}
          </span>
          <button type="button" onClick={() => setEditing(true)} className={linkButton}>
            Rename
          </button>
          {titleCount > 0 ? (
            <button
              type="button"
              disabled
              title="Remove this genre from its titles before deleting it."
              className="cursor-not-allowed text-sm text-[var(--admin-text-secondary)] opacity-50"
            >
              Delete
            </button>
          ) : (
            <ConfirmForm
              action={deleteGenre}
              hiddenFields={{ genreId: id }}
              buttonLabel="Delete"
              buttonClassName={linkButton}
              confirmMessage={`Delete genre "${name}"?`}
            />
          )}
        </>
      )}
    </li>
  );
}
