import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/utils";

const ACTION_LABELS: Record<string, string> = {
  "title.create": "Title created",
  "title.update": "Title updated",
  "title.delete": "Title deleted",
  "episode.create": "Episode added",
  "episode.delete": "Episode deleted",
  "genre.create": "Genre added",
  "genre.delete": "Genre deleted",
  "user.role": "Role changed",
  "user.subscription": "Subscription changed",
  "promo.create": "Promo created",
  "promo.toggle": "Promo toggled",
  "promo.delete": "Promo deleted",
};

export default async function AdminAuditPage() {
  const entries = await prisma.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">Audit Log</h1>
      <p className="mt-1 text-sm text-muted">
        The last 100 admin actions across Cineverse.
      </p>

      <div className="mt-8 flex flex-col divide-y divide-border rounded-lg border border-border">
        {entries.map((entry) => (
          <div key={entry.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
            <div>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                {ACTION_LABELS[entry.action] ?? entry.action}
              </span>
              <p className="mt-1.5">{entry.description}</p>
              <p className="mt-1 text-xs text-muted">{entry.adminEmail}</p>
            </div>
            <span className="shrink-0 whitespace-nowrap text-xs text-muted">
              {timeAgo(entry.createdAt)}
            </span>
          </div>
        ))}
        {entries.length === 0 && (
          <p className="px-4 py-8 text-center text-muted">No admin activity yet.</p>
        )}
      </div>
    </div>
  );
}
