import { prisma } from "@/lib/prisma";
import { timeAgo } from "@/lib/utils";
import StatusBadge from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/dal";

const ACTION_LABELS: Record<string, string> = {
  "title.create": "Title created",
  "title.update": "Title updated",
  "title.delete": "Title deleted",
  "episode.create": "Episode added",
  "episode.delete": "Episode deleted",
  "genre.create": "Genre added",
  "genre.delete": "Genre deleted",
  "genre.rename": "Genre renamed",
  "title.publish": "Title published",
  "title.unpublish": "Title unpublished",
  "user.forceLogout": "Forced logout",
  "user.selfDelete": "Admin deleted own account",
  "2fa.enable": "Two-factor turned on",
  "2fa.disable": "Two-factor turned off",
  "2fa.backupCodes": "Backup codes regenerated",
  "2fa.reset": "Two-factor reset",
  "user.role": "Role changed",
  "user.subscription": "Subscription changed",
  "promo.create": "Promo created",
  "promo.toggle": "Promo toggled",
  "promo.delete": "Promo deleted",
};

export default async function AdminAuditPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const entries = await prisma.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h1 className="text-xl font-semibold">Audit Log</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        The last 100 admin actions across Cineverse.
      </p>

      <div className="mt-6 flex flex-col divide-y divide-[var(--admin-border)] rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {entries.map((entry) => (
          <div key={entry.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
            <div>
              <StatusBadge label={ACTION_LABELS[entry.action] ?? entry.action} variant="outline" />
              <p className="mt-1.5">{entry.description}</p>
              <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{entry.adminEmail}</p>
            </div>
            <span className="shrink-0 whitespace-nowrap text-xs text-[var(--admin-text-secondary)]">
              {timeAgo(entry.createdAt)}
            </span>
          </div>
        ))}
        {entries.length === 0 && (
          <p className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
            No admin activity yet.
          </p>
        )}
      </div>
    </div>
  );
}
