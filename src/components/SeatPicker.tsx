"use client";

import { useState } from "react";
import { bookShowtimeTicket } from "@/app/actions/tickets";
import SubmitButton from "@/components/SubmitButton";

export default function SeatPicker({
  showtimeId,
  slug,
  seats,
  price,
}: {
  showtimeId: string;
  slug: string;
  seats: { label: string; taken: boolean }[];
  price: number;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const rows = new Map<string, { label: string; taken: boolean }[]>();
  for (const seat of seats) {
    const row = seat.label[0];
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row)!.push(seat);
  }

  return (
    <form action={bookShowtimeTicket}>
      <input type="hidden" name="showtimeId" value={showtimeId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="seatLabel" value={selected ?? ""} />

      <div className="mx-auto max-w-md">
        <div className="mb-6 h-2 w-full rounded-full bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
        <p className="mb-6 text-center text-xs uppercase tracking-[0.3em] text-muted">Screen</p>

        <div className="flex flex-col items-center gap-2">
          {Array.from(rows.entries()).map(([row, rowSeats]) => (
            <div key={row} className="flex items-center gap-2">
              <span className="w-4 text-xs text-muted">{row}</span>
              <div className="flex gap-1.5">
                {rowSeats.map((seat) => {
                  const isSelected = selected === seat.label;
                  return (
                    <button
                      key={seat.label}
                      type="button"
                      disabled={seat.taken}
                      onClick={() => setSelected(seat.label)}
                      aria-label={`Seat ${seat.label}`}
                      className={`flex h-7 w-7 items-center justify-center rounded text-[10px] font-medium transition ${
                        seat.taken
                          ? "cursor-not-allowed bg-border text-muted/50"
                          : isSelected
                            ? "cv-gradient-bg text-black"
                            : "border border-border text-muted hover:border-accent hover:text-foreground"
                      }`}
                    >
                      {seat.label.slice(1)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-center gap-6 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-border" /> Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="cv-gradient-bg h-3 w-3 rounded" /> Selected
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-border" /> Taken
          </span>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between rounded-lg border border-border bg-surface p-4">
        <div>
          <p className="text-sm text-muted">Selected seat</p>
          <p className="text-lg font-semibold">{selected ?? "None"}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Total</p>
          <p className="text-lg font-semibold">${price.toFixed(2)}</p>
        </div>
      </div>

      <SubmitButton
        disabled={!selected}
        pendingLabel="Booking…"
        className="cv-gradient-bg mt-4 w-full rounded-md py-3 text-sm font-semibold text-black"
      >
        Confirm Booking
      </SubmitButton>
    </form>
  );
}
