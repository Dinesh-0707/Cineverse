import "server-only";
import { prisma } from "@/lib/prisma";

export async function logAdminAction(
  admin: { userId: string },
  action: string,
  description: string
) {
  const user = await prisma.user.findUnique({
    where: { id: admin.userId },
    select: { email: true },
  });

  await prisma.adminAuditLog.create({
    data: {
      adminId: admin.userId,
      adminEmail: user?.email ?? "unknown",
      action,
      description,
    },
  });
}
