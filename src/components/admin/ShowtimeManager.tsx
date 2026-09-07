"use client";

import { useActionState } from "react";
import { createShowtime, deleteShowtime } from "@/app/actions/admin";
import type { ShowtimeFormState } from "@/lib/definitions";

type Showtime = {
  id: string;
  startsAt: Date;
  screenName: string;
  totalSeats: number;
};

export default function ShowtimeManager({
  titleId,
  slug,
  showtimes,
}: {
  titleId: string;
  slug: string;
  showtimes: Showtime[];
}) {
  const boundCreate = createShowtime.bind(null, titleId, slug);
  const [state, formAction, pending] = useActionState<ShowtimeFormState, FormData>(
    boundCreate,
    undefined
  );

  return (
    <div className="mt-10 max-w-2xl">
      <h2 className="text-xl font-semibold">Showtimes</h2>
      <p className="mt-1 text-xs text-muted">
        Viewers without a Theatre Ultra plan book tickets against these slots.
      </p>

      <div className="mt-4 flex flex-col divide-y divide-border rounded-lg border border-border">
        {showtimes.map((s) => (
          <div key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              {s.startsAt.toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              · {s.screenName} · {s.totalSeats} seats
            </span>
            <form action={deleteShowtime}>
              <input type="hidden" name="showtimeId" value={s.id} />
              <input type="hidden" name="titleId" value={titleId} />
              <input type="hidden" name="slug" value={slug} />
              <button type="submit" className="text-muted hover:text-accent">
                Remove
              </button>
            </form>
          </div>
        ))}
        {showtimes.length === 0 && (
          <p className="px-4 py-4 text-sm text-muted">No showtimes yet.</p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted">Date & time</label>
          <input
            name="startsAt"
            type="datetime-local"
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
          {state?.errors?.startsAt && (
            <p className="mt-1 text-xs text-accent">{state.errors.startsAt[0]}</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Screen</label>
          <input
            name="screenName"
            placeholder="Screen 1"
            defaultValue="Screen 1"
            className="w-28 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Seats</label>
          <input
            name="totalSeats"
            type="number"
            defaultValue={60}
            className="w-20 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-border px-4 py-2 text-sm hover:border-foreground disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Showtime"}
        </button>
      </form>
      {state?.message && <p className="mt-2 text-xs text-muted">{state.message}</p>}
    </div>
  );
}
