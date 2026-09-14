"use client";

import { useActionState, useRef, useEffect } from "react";
import { createCollection } from "@/app/actions/admin";

export default function CollectionForm() {
  const [state, formAction, pending] = useActionState(createCollection, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.message === "Collection created.") {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-6 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex-1">
        <input
          name="name"
          placeholder="Collection name, e.g. Weekend Binge"
          className="w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{state.errors.name[0]}</p>
        )}
      </div>
      <div className="flex-1">
        <input
          name="description"
          placeholder="Description (optional)"
          className="w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Collection"}
      </button>
    </form>
  );
}
