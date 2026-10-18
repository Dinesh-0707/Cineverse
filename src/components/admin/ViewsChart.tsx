"use client";

import { useState } from "react";

type DayCount = { date: string; count: number };

export default function ViewsChart({ data }: { data: DayCount[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative">
      <div className="relative h-48">
        {gridSteps.map((step) => (
          <div
            key={step}
            className="absolute left-0 right-0 border-t border-[var(--admin-border)]"
            style={{ bottom: `${step * 100}%` }}
          />
        ))}

        <div className="relative flex h-full items-end gap-1.5 sm:gap-2">
          {data.map((d, i) => {
            const heightPct = (d.count / max) * 100;
            return (
              <div
                key={d.date}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered((h) => (h === i ? null : h))}
              >
                {hovered === i && (
                  <div className="absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-xs shadow-sm">
                    <span className="font-semibold">{d.count}</span> views
                    <div className="text-[var(--admin-text-secondary)]">
                      {new Date(d.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                    </div>
                  </div>
                )}
                <div
                  className="w-full rounded-t-[2px] bg-[var(--admin-text)] transition-opacity"
                  style={{
                    height: `${Math.max(heightPct, d.count > 0 ? 3 : 0)}%`,
                    opacity: hovered === null || hovered === i ? 1 : 0.55,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex gap-1.5 text-[10px] text-[var(--admin-text-secondary)] sm:gap-2">
        {data.map((d, i) => (
          <div key={d.date} className="flex-1 text-center">
            {i % Math.ceil(data.length / 7) === 0 || i === data.length - 1
              ? new Date(d.date).toLocaleDateString("en-US", {
                  ...(data.length > 14 ? { month: "short" } : {}),
                  day: "numeric",
                  timeZone: "UTC",
                })
              : ""}
          </div>
        ))}
      </div>
    </div>
  );
}
