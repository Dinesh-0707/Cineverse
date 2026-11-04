import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { adminPath } from "@/lib/admin-path";
import ConfirmForm from "@/components/admin/ConfirmForm";
import StatusBadge from "@/components/admin/StatusBadge";
import { forceLogoutUser, resetUserTwoFactor, setUserSubscriptionStatus, toggleUserRole } from "@/app/actions/admin";

export default async function AdminUserDetailPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const [session, user, base] = await Promise.all([
    requireAdmin(),
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        subscriptionStatus: true,
        subscriptionPlan: true,
        twoFactorEnabledAt: true,
        createdAt: true,
        _count: { select: { profiles: true } },
      },
    }),
    adminPath("/users"),
  ]);
  if (!user) notFound();

  const isSelf = user.id === session.userId;
  const isActive = user.subscriptionStatus === "ACTIVE";
  const joined = user.createdAt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const buttonClass =
    "w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]";

  return (
    <div className="max-w-md">
      <Link href={base} className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]">
        ← Users
      </Link>
      <h1 className="mt-2 text-xl font-semibold">{user.name}</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">{user.email}</p>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Plan: {user.subscriptionPlan ?? "None"} · Joined {joined} · {user._count.profiles}{" "}
        {user._count.profiles === 1 ? "profile" : "profiles"}
      </p>

      <div className="mt-4 flex items-center gap-2">
        {isActive ? (
          <StatusBadge label="Active" variant="solid" />
        ) : user.subscriptionStatus === "CANCELED" ? (
          <StatusBadge label="Suspended" variant="outline" />
        ) : (
          <StatusBadge label="No subscription" variant="dashed" />
        )}
        {user.role === "ADMIN" && <StatusBadge label="Admin" variant="outline" />}
        {user.twoFactorEnabledAt && <StatusBadge label="2FA on" variant="outline" />}
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {!isSelf && (
          <ConfirmForm
            action={setUserSubscriptionStatus}
            hiddenFields={{ userId: user.id, status: isActive ? "CANCELED" : "ACTIVE" }}
            buttonLabel={isActive ? "Suspend account" : "Activate account"}
            buttonClassName={buttonClass}
            confirmMessage={
              isActive
                ? `Suspend ${user.name}'s account? They lose access until you activate it again.`
                : `Activate ${user.name}'s account?`
            }
          />
        )}
        <ConfirmForm
          action={forceLogoutUser}
          hiddenFields={{ userId: user.id }}
          buttonLabel="Force logout everywhere"
          buttonClassName={buttonClass}
          confirmMessage={`Log ${user.name} out of every device? They will have to sign in again.`}
        />
        {!isSelf && user.twoFactorEnabledAt && (
          <ConfirmForm
            action={resetUserTwoFactor}
            hiddenFields={{ userId: user.id }}
            buttonLabel="Reset two-factor"
            buttonClassName={buttonClass}
            confirmMessage={`Reset two-factor sign-in for ${user.name}? They are signed out everywhere and can sign in with just their password until they set it up again.`}
          />
        )}
        {!isSelf && (
          <ConfirmForm
            action={toggleUserRole}
            hiddenFields={{ userId: user.id }}
            buttonLabel={user.role === "ADMIN" ? "Remove admin" : "Make admin"}
            buttonClassName={buttonClass}
            confirmMessage={
              user.role === "ADMIN"
                ? `Remove admin access from ${user.name}?`
                : `Make ${user.name} an admin? They get full access to this backoffice.`
            }
          />
        )}
      </div>
      <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">
        Every action asks to confirm and is recorded in the audit log.
        {isSelf && " You can't suspend or change the role of your own account."}
      </p>
    </div>
  );
}
