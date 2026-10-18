import { test, expect } from "@playwright/test";
import { buildBuckets, parseAnalyticsFilters, percentChange } from "../src/lib/analytics-filters";
import { csvCell, toCsv } from "../src/lib/csv";

const NOW = new Date("2026-10-17T15:30:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

test.describe("analytics date filters", () => {
  test("defaults to the last 30 days, ending today, with an equal-length previous period", () => {
    const f = parseAnalyticsFilters({}, NOW);
    expect(f.rangeKey).toBe("30");
    expect(f.fromInput).toBe("2026-09-18");
    expect(f.toInput).toBe("2026-10-17");
    expect(f.end.getTime() - f.start.getTime()).toBe(30 * DAY);
    expect(f.prevEnd.getTime()).toBe(f.start.getTime());
    expect(f.prevEnd.getTime() - f.prevStart.getTime()).toBe(30 * DAY);
  });

  test("an unknown preset falls back to the default", () => {
    expect(parseAnalyticsFilters({ range: "banana" }, NOW).rangeKey).toBe("30");
    expect(parseAnalyticsFilters({ range: "7" }, NOW).rangeKey).toBe("7");
  });

  test("a valid custom range is used and includes the whole last day", () => {
    const f = parseAnalyticsFilters({ range: "custom", from: "2026-09-20", to: "2026-09-30" }, NOW);
    expect(f.rangeKey).toBe("custom");
    expect(f.start.toISOString()).toBe("2026-09-20T00:00:00.000Z");
    expect(f.end.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(f.label).toBe("Sep 20 – Sep 30, 2026");
    expect(f.prevEnd.getTime() - f.prevStart.getTime()).toBe(11 * DAY);
  });

  test("bad custom ranges fall back instead of querying something huge", () => {
    const fallback = (p: Record<string, string>) => parseAnalyticsFilters({ range: "custom", ...p }, NOW).rangeKey;
    expect(fallback({ from: "2026-09-30", to: "2026-09-20" })).toBe("30"); // reversed
    expect(fallback({ from: "nope", to: "2026-09-20" })).toBe("30"); // not a date
    expect(fallback({ from: "2026-02-31", to: "2026-03-05" })).toBe("30"); // impossible date
    expect(fallback({ from: "1900-01-01", to: "2026-09-20" })).toBe("30"); // far too long
    expect(fallback({ from: "2026-09-20" })).toBe("30"); // missing end
    // Dates alone, without choosing "custom", don't switch the mode.
    expect(parseAnalyticsFilters({ from: "2026-09-20", to: "2026-09-30" }, NOW).rangeKey).toBe("30");
  });

  test("only real content types and sane genre ids are accepted", () => {
    expect(parseAnalyticsFilters({ category: "CARTOON" }, NOW).category).toBe("CARTOON");
    expect(parseAnalyticsFilters({ category: "'; DROP TABLE" }, NOW).category).toBeUndefined();
    expect(parseAnalyticsFilters({ genre: "abc123" }, NOW).genre).toBe("abc123");
    expect(parseAnalyticsFilters({ genre: "x".repeat(41) }, NOW).genre).toBeUndefined();
    expect(parseAnalyticsFilters({ genre: "" }, NOW).genre).toBeUndefined();
  });
});

test.describe("analytics buckets and change", () => {
  test("short ranges bucket by day", () => {
    const f = parseAnalyticsFilters({ range: "7" }, NOW);
    const { weekly, keys } = buildBuckets(f.start, f.end);
    expect(weekly).toBe(false);
    expect(keys).toHaveLength(7);
    expect(keys[6]).toBe("2026-10-17");
  });

  test("long ranges bucket by week, each starting on a Monday, with no duplicates", () => {
    const f = parseAnalyticsFilters({ range: "365" }, NOW);
    const { weekly, keys, keyOf } = buildBuckets(f.start, f.end);
    expect(weekly).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(new Date(`${k}T00:00:00Z`).getUTCDay()).toBe(1);
    // Every day in the range maps to one of the buckets.
    for (let t = f.start.getTime(); t < f.end.getTime(); t += DAY) {
      expect(keys).toContain(keyOf(new Date(t)));
    }
  });

  test("percentChange handles growth, decline and an empty previous period", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
  });
});

test.describe("CSV export safety", () => {
  test("cells that would run as spreadsheet formulas are neutralised", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe(`"'=HYPERLINK(""http://evil"")"`);
    expect(csvCell("+1")).toBe(`"'+1"`);
    expect(csvCell("-1")).toBe(`"'-1"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(csvCell("Crimson Horizon")).toBe(`"Crimson Horizon"`);
  });

  test("quotes and commas are escaped and rows end in CRLF", () => {
    expect(toCsv(["Title", "Views"], [['Say "hi", ok', 3]])).toBe(
      `"Title","Views"\r\n"Say ""hi"", ok","3"\r\n`
    );
  });
});

test("a non-admin cannot download the analytics export", async ({ request }) => {
  // This project's storage state is the regular demo user.
  const res = await request.get("/api/admin/analytics/export?range=30&kind=titles");
  expect(res.headers()["content-type"] ?? "").not.toContain("text/csv");
  expect(res.headers()["content-disposition"]).toBeUndefined();
});
