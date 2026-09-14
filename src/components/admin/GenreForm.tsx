"use client";

import { useActionState, useRef, useEffect } from "react";
import { createGenre } from "@/app/actions/admin";

export default function GenreForm() {
  const [state, formAction, pending] = useActionState(createGenre, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.message === "Genre added.") {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-6 flex max-w-md items-start gap-3">
      <div className="flex-1">
        <input
          name="name"
          placeholder="New genre name"
          className="w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{state.errors.name[0]}</p>
        )}
        {state?.message && state.message !== "Genre added." && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{state.message}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Genre"}
      </button>
    </form>
  );
}
