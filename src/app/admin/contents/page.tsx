import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { adminPath } from "@/lib/admin-path";
import { CONTENT_CATEGORIES } from "@/lib/content-categories";
import { requireAdmin } from "@/lib/dal";

export default async function AccessContentsPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const [counts, base] = await Promise.all([
    prisma.title.groupBy({ by: ["category"], _count: { _all: true } }),
    adminPath("/contents"),
  ]);
  const countFor = (value: string) =>
    counts.find((c) => c.category === value)?._count._all ?? 0;

  return (
    <div>
      <h1 className="text-xl font-semibold">Access contents</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Choose a type of content to manage.
      </p>

      <div className="mt-6 flex max-w-sm flex-col gap-2">
        {CONTENT_CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={`${base}/${c.slug}`}
            className="flex items-center justify-between rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 text-sm font-medium hover:border-[var(--admin-accent)]"
          >
            {c.plural}
            <span className="text-xs font-normal text-[var(--admin-text-secondary)]">
              {countFor(c.value)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
