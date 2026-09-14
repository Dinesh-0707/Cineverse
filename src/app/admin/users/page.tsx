import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { forceLogoutUser, setUserSubscriptionStatus, toggleUserRole } from "@/app/actions/admin";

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
      <h1 className="text-3xl font-bold">Users</h1>
      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Subscription</th>
              <th className="px-4 py-3 font-medium">Profiles</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3">{user.name}</td>
                <td className="px-4 py-3 text-muted">{user.email}</td>
                <td className="px-4 py-3 text-muted">{user.role}</td>
                <td className="px-4 py-3 text-muted">
                  {user.subscriptionStatus}
                  {user.subscriptionPlan ? ` (${user.subscriptionPlan})` : ""}
                </td>
                <td className="px-4 py-3 text-muted">{user._count.profiles}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 whitespace-nowrap">
                    {user.id !== session.userId && (
                      <form action={toggleUserRole}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button type="submit" className="text-muted hover:text-foreground">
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
                      <button type="submit" className="text-muted hover:text-accent">
                        {user.subscriptionStatus === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    </form>
                    <form action={forceLogoutUser}>
                      <input type="hidden" name="userId" value={user.id} />
                      <button type="submit" className="text-muted hover:text-red-400">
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
