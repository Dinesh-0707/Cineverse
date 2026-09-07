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
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-xs text-accent">{state.errors.name[0]}</p>
        )}
      </div>
      <div className="flex-1">
        <input
          name="description"
          placeholder="Description (optional)"
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg rounded-md px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Collection"}
      </button>
    </form>
  );
}
