"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { deleteSession } from "@/lib/session";
import { getClientIp } from "@/lib/client-ip";
import { checkAuthRateLimit } from "@/lib/rate-limit";
import { sendAccountDeletedEmail } from "@/lib/email";
import { withErrorReporting } from "@/lib/monitoring";
import { blockKidsProfile } from "@/lib/kids";
import { verifyPassword } from "@/lib/passwords";
import { DeleteAccountFormSchema, type DeleteAccountFormState } from "@/lib/definitions";

// Permanent, self-serve account deletion. Requires the current password, so a
// stolen session alone (or a child on a Kids profile) can't wipe an account.
export const deleteAccount = withErrorReporting(
  "account.delete",
  async function deleteAccount(
    _state: DeleteAccountFormState,
    formData: FormData
  ): Promise<DeleteAccountFormState> {
    const session = await verifySession();
    await blockKidsProfile();

    const ip = await getClientIp();
    const limited = await checkAuthRateLimit(`delete-account:${session.userId}:${ip}`);
    if (!limited.success) {
      return { message: "Too many attempts. Please wait a minute and try again." };
    }

    const validated = DeleteAccountFormSchema.safeParse({ password: formData.get("password") });
    if (!validated.success) {
      return { errors: validated.error.flatten().fieldErrors };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        role: true,
        passwordHash: true,
        profiles: { select: { id: true } },
      },
    });
    if (!user) redirect("/goodbye");

    if (!(await verifyPassword(validated.data.password, user.passwordHash))) {
      return { errors: { password: ["That password is incorrect."] } };
    }

    // Never leave the backoffice without an administrator.
    if (user.role === "ADMIN") {
      const otherAdmins = await prisma.user.count({
        where: { role: "ADMIN", id: { not: user.id } },
      });
      if (otherAdmins === 0) {
        return {
          message:
            "You're the only administrator. Make someone else an admin first, then delete this account.",
        };
      }
    }

    const profileIds = user.profiles.map((p) => p.id);

    // Profiles, notifications, lists, history, ratings, tickets, reset codes
    // and TV pairings all go with the user (they cascade). These don't, so
    // they are handled here:
    //  - views are kept for the title's totals but detached from the profile;
    //  - showtime reactions belong to the profile, so they are removed;
    //  - the user's own referral code carried their email, so it is removed.
    await prisma.$transaction([
      prisma.view.updateMany({ where: { profileId: { in: profileIds } }, data: { profileId: null } }),
      prisma.showtimeReaction.deleteMany({ where: { profileId: { in: profileIds } } }),
      prisma.promoCode.deleteMany({ where: { ownerUserId: user.id } }),
      prisma.user.delete({ where: { id: user.id } }),
    ]);

    if (user.role === "ADMIN") {
      // Written directly: logAdminAction looks the email up on the user row,
      // which no longer exists.
      await prisma.adminAuditLog.create({
        data: {
          adminId: user.id,
          adminEmail: user.email,
          action: "user.selfDelete",
          description: `Administrator ${user.email} deleted their own account`,
        },
      });
    }

    await deleteSession();
    after(() => sendAccountDeletedEmail(user.email));
    redirect("/goodbye");
  }
);
