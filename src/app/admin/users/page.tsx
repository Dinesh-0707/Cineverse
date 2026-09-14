import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { forceLogoutUser, setUserSubscriptionStatus, toggleUserRole } from "@/app/actions/admin";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminUsersPage() {
  const session = await verifySession();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      subscriptionStatus: true,
      subscriptionPlan: true,
      createdAt: true,
      _count: { select: { profiles: true } },
    },
  });

  return (
    <div>
      <h1 className="text-xl font-semibold">Users</h1>
      <div className="mt-6 overflow-x-auto rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--admin-border)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Name
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Email
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Role
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Subscription
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Profiles
              </th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 font-medium">{user.name}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{user.email}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">{user.role}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {user.subscriptionStatus === "ACTIVE" ? (
                      <StatusBadge label="Active" variant="solid" />
                    ) : user.subscriptionStatus === "CANCELED" ? (
                      <StatusBadge label="Suspended" variant="outline" />
                    ) : (
                      <StatusBadge label="None" variant="dashed" />
                    )}
                    {user.subscriptionPlan && (
                      <span className="text-xs text-[var(--admin-text-secondary)]">
                        {user.subscriptionPlan}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {user._count.profiles}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex justify-end gap-3 whitespace-nowrap text-sm">
                    {user.id !== session.userId && (
                      <form action={toggleUserRole}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button
                          type="submit"
                          className="text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                        >
                          {user.role === "ADMIN" ? "Demote" : "Make Admin"}
                        </button>
                      </form>
                    )}
                    <form action={setUserSubscriptionStatus}>
                      <input type="hidden" name="userId" value={user.id} />
                      <input
                        type="hidden"
                        name="status"
                        value={user.subscriptionStatus === "ACTIVE" ? "CANCELED" : "ACTIVE"}
                      />
                      <button
                        type="submit"
                        className="text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                      >
                        {user.subscriptionStatus === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    </form>
                    <form action={forceLogoutUser}>
                      <input type="hidden" name="userId" value={user.id} />
                      <button
                        type="submit"
                        className="text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                      >
                        Force Logout
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
