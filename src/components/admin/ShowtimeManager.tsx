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

const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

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
      <h2 className="text-lg font-semibold">Showtimes</h2>
      <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
        Viewers without a Theatre Ultra plan book tickets against these slots.
      </p>

      <div className="mt-4 flex flex-col divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {showtimes.map((s) => (
          <div key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              {s.startsAt.toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              · {s.screenName} · {s.totalSeats} seats
            </span>
            <form
              action={deleteShowtime}
              onSubmit={(e) => {
                if (
                  !confirm(
                    `Remove the ${s.startsAt.toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })} showtime? Any booked tickets for it will be affected.`
                  )
                ) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="showtimeId" value={s.id} />
              <input type="hidden" name="titleId" value={titleId} />
              <input type="hidden" name="slug" value={slug} />
              <button
                type="submit"
                className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
              >
                Remove
              </button>
            </form>
          </div>
        ))}
        {showtimes.length === 0 && (
          <p className="px-4 py-4 text-sm text-[var(--admin-text-secondary)]">No showtimes yet.</p>
        )}
      </div>

      <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">
            Date &amp; time
          </label>
          <input name="startsAt" type="datetime-local" className={inputClass} />
          {state?.errors?.startsAt && (
            <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
              {state.errors.startsAt[0]}
            </p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Screen</label>
          <input
            name="screenName"
            placeholder="Screen 1"
            defaultValue="Screen 1"
            className={`w-28 ${inputClass}`}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--admin-text-secondary)]">Seats</label>
          <input name="totalSeats" type="number" defaultValue={60} className={`w-20 ${inputClass}`} />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm hover:border-[var(--admin-accent)] disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add Showtime"}
        </button>
      </form>
      {state?.message && (
        <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">{state.message}</p>
      )}
    </div>
  );
}
