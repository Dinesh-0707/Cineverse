"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { getNotifications, getUnreadCount } from "@/lib/notifications";

export async function fetchNotifications() {
  const session = await verifySession();
  const [notifications, unreadCount] = await Promise.all([
    getNotifications(session.userId),
    getUnreadCount(session.userId),
  ]);
  return { notifications, unreadCount };
}

export async function markAllNotificationsRead() {
  const session = await verifySession();
  await prisma.notification.updateMany({
    where: { userId: session.userId, read: false },
    data: { read: true },
  });
  revalidatePath("/", "layout");
}
