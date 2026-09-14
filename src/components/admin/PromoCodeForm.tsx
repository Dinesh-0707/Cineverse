"use client";

import { useActionState, useRef, useEffect } from "react";
import { createPromoCode } from "@/app/actions/admin";

const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

export default function PromoCodeForm() {
  const [state, formAction, pending] = useActionState(createPromoCode, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.message === "Promo code created.") {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-6 flex max-w-2xl flex-wrap items-start gap-3">
      <div>
        <input name="code" placeholder="CODE" className={`w-40 uppercase ${inputClass}`} />
        {state?.errors?.code && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{state.errors.code[0]}</p>
        )}
      </div>
      <div>
        <input
          name="discountPercent"
          type="number"
          placeholder="% off"
          min={1}
          max={100}
          className={`w-28 ${inputClass}`}
        />
        {state?.errors?.discountPercent && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
            {state.errors.discountPercent[0]}
          </p>
        )}
      </div>
      <div>
        <input
          name="maxRedemptions"
          type="number"
          placeholder="Max uses (optional)"
          min={1}
          className={`w-44 ${inputClass}`}
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Code"}
      </button>
      {state?.message && state.message !== "Promo code created." && (
        <p className="w-full text-xs text-[var(--admin-text-secondary)]">{state.message}</p>
      )}
    </form>
  );
}
