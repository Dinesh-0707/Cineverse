"use client";

import { useActionState, useRef, useEffect } from "react";
import { createPromoCode } from "@/app/actions/admin";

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
        <input
          name="code"
          placeholder="CODE"
          className="w-40 rounded-md border border-border bg-surface px-4 py-2.5 text-sm uppercase outline-none focus:border-accent"
        />
        {state?.errors?.code && <p className="mt-1 text-xs text-accent">{state.errors.code[0]}</p>}
      </div>
      <div>
        <input
          name="discountPercent"
          type="number"
          placeholder="% off"
          min={1}
          max={100}
          className="w-28 rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
        {state?.errors?.discountPercent && (
          <p className="mt-1 text-xs text-accent">{state.errors.discountPercent[0]}</p>
        )}
      </div>
      <div>
        <input
          name="maxRedemptions"
          type="number"
          placeholder="Max uses (optional)"
          min={1}
          className="w-44 rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg rounded-md px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add Code"}
      </button>
      {state?.message && state.message !== "Promo code created." && (
        <p className="w-full text-xs text-accent">{state.message}</p>
      )}
    </form>
  );
}
