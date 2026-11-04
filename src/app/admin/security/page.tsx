import { prisma } from "@/lib/prisma";
import { requireAdminAllowingSetup } from "@/lib/dal";
import { isAdminTwoFactorRequired } from "@/lib/two-factor";
import TwoFactorPanel from "@/components/admin/TwoFactorPanel";

export default async function AdminSecurityPage() {
  // The one admin page that must stay reachable before 2FA is set up.
  const session = await requireAdminAllowingSetup();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.userId },
    select: { twoFactorEnabledAt: true, _count: { select: { twoFactorBackupCodes: { where: { usedAt: null } } } } },
  });
  const required = isAdminTwoFactorRequired();

  return (
    <div className="max-w-xl">
      <h1 className="text-xl font-semibold">Security</h1>

      {required && !user.twoFactorEnabledAt && (
        <p role="alert" className="mt-4 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 text-sm">
          Administrators must use two-factor sign-in. Set it up below to get into the rest of the
          backoffice.
        </p>
      )}

      <section className="mt-6 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--admin-text-secondary)]">
          Two-factor sign-in
        </h2>
        <div className="mt-3">
          <TwoFactorPanel enabled={!!user.twoFactorEnabledAt} required={required} />
        </div>
        {user.twoFactorEnabledAt && (
          <p className="mt-4 text-xs text-[var(--admin-text-secondary)]">
            Backup codes left: {user._count.twoFactorBackupCodes}
          </p>
        )}
      </section>
    </div>
  );
}
