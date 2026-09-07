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
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-xs text-accent">{state.errors.name[0]}</p>
        )}
        {state?.message && state.message !== "Genre added." && (
          <p className="mt-1 text-xs text-accent">{state.message}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg rounded-md px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Genre"}
      </button>
    </form>
  );
}
