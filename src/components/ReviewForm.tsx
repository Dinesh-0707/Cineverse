"use client";

import { useActionState, useState } from "react";
import { submitReview } from "@/app/actions/review";
import type { ReviewFormState } from "@/lib/definitions";

export default function ReviewForm({
  titleId,
  slug,
  initialRating,
  initialComment,
}: {
  titleId: string;
  slug: string;
  initialRating?: number;
  initialComment?: string | null;
}) {
  const boundAction = submitReview.bind(null, titleId, slug);
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(
    boundAction,
    undefined
  );
  const [rating, setRating] = useState(initialRating ?? 0);
  const [hovered, setHovered] = useState(0);

  return (
    <form action={formAction} className="rounded-lg border border-border bg-surface p-5">
      <p className="mb-2 text-sm font-medium">
        {initialRating ? "Update your rating" : "Rate this title"}
      </p>
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            className={`flex h-11 min-w-11 items-center justify-center ${n <= (hovered || rating) ? "text-accent" : "text-border"}`}
            aria-label={`Rate ${n} stars`}
          >
            ★
          </button>
        ))}
      </div>
      {state?.errors?.rating && (
        <p className="mt-1 text-xs text-accent">{state.errors.rating[0]}</p>
      )}

      <textarea
        name="comment"
        defaultValue={initialComment ?? ""}
        placeholder="Optional comment…"
        rows={2}
        className="mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-base outline-none focus:border-accent sm:text-sm"
      />

      {state?.message && <p className="mt-2 text-xs text-muted">{state.message}</p>}

      <button
        type="submit"
        disabled={pending || rating === 0}
        className="cv-gradient-bg mt-3 min-h-11 rounded-md px-5 py-2 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Saving…" : "Submit Review"}
      </button>
    </form>
  );
}
