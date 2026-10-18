import { CONTENT_CATEGORIES, type ContentCategoryValue } from "@/lib/content-categories";

// Pure (no server-only, no DB) so the date maths is unit-testable. All day
// boundaries are UTC — the same clock the stored timestamps use — so a
// report reads the same for every admin regardless of their timezone.

const DAY_MS = 24 * 60 * 60 * 1000;

export const RANGE_PRESETS = [
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "30", label: "Last 30 days", days: 30 },
  { value: "90", label: "Last 90 days", days: 90 },
  { value: "365", label: "Last 12 months", days: 365 },
] as const;

export const DEFAULT_RANGE = "30";
// A custom range can't exceed this, so a typo like year 1900 can't ask the
// database to scan everything.
export const MAX_CUSTOM_DAYS = 800;

export type ResolvedFilters = {
  rangeKey: string; // a preset value, or "custom"
  start: Date; // inclusive
  end: Date; // exclusive
  prevStart: Date;
  prevEnd: Date;
  fromInput: string; // YYYY-MM-DD, for the form's date inputs
  toInput: string;
  label: string;
  category?: ContentCategoryValue;
  genre?: string;
};

type Params = Record<string, string | string[] | undefined>;

function first(params: Params, key: string): string {
  const v = params[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

export function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatDay(d: Date, withYear: boolean) {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export function parseAnalyticsFilters(params: Params, now = new Date()): ResolvedFilters {
  const category = CONTENT_CATEGORIES.find((c) => c.value === first(params, "category"))?.value;
  const genreRaw = first(params, "genre");
  const genre = genreRaw && genreRaw.length <= 40 ? genreRaw : undefined;

  const requested = first(params, "range");
  const customStart = parseDateInput(first(params, "from"));
  const customEndDay = parseDateInput(first(params, "to"));
  const customValid =
    requested === "custom" &&
    customStart &&
    customEndDay &&
    customStart <= customEndDay &&
    (customEndDay.getTime() - customStart.getTime()) / DAY_MS < MAX_CUSTOM_DAYS;

  let rangeKey: string;
  let start: Date;
  let end: Date;
  let label: string;

  if (customValid) {
    rangeKey = "custom";
    start = customStart;
    end = new Date(customEndDay.getTime() + DAY_MS);
    label = `${formatDay(start, start.getUTCFullYear() !== customEndDay.getUTCFullYear())} – ${formatDay(customEndDay, true)}`;
  } else {
    const preset =
      RANGE_PRESETS.find((p) => p.value === requested) ??
      RANGE_PRESETS.find((p) => p.value === DEFAULT_RANGE)!;
    rangeKey = preset.value;
    // Today counts as the last day of the range, so "Last 7 days" is 7 bars.
    end = new Date(startOfUtcDay(now).getTime() + DAY_MS);
    start = new Date(end.getTime() - preset.days * DAY_MS);
    label = preset.label;
  }

  const length = end.getTime() - start.getTime();
  return {
    rangeKey,
    start,
    end,
    prevStart: new Date(start.getTime() - length),
    prevEnd: start,
    fromInput: toDateInput(start),
    toInput: toDateInput(new Date(end.getTime() - DAY_MS)),
    label,
    category,
    genre,
  };
}

// Daily buckets for ranges up to ~2 months, weekly (Monday-start) beyond —
// 365 hairline bars aren't readable.
export function buildBuckets(start: Date, end: Date) {
  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const weekly = days > 62;

  const keyOf = (d: Date) => {
    const day = startOfUtcDay(d);
    if (!weekly) return toDateInput(day);
    const sinceMonday = (day.getUTCDay() + 6) % 7;
    return toDateInput(new Date(day.getTime() - sinceMonday * DAY_MS));
  };

  const keys: string[] = [];
  for (let t = start.getTime(); t < end.getTime(); t += DAY_MS) {
    const key = keyOf(new Date(t));
    if (keys[keys.length - 1] !== key) keys.push(key);
  }
  return { weekly, keys, keyOf };
}

// Percent change vs. the previous period; null when there's nothing to
// compare against (previous was zero).
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
