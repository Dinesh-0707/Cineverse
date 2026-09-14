"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { TICKET_PRICE, TICKET_VALID_HOURS } from "@/lib/tickets";
import { createNotification } from "@/lib/notifications";
import { reportError, withErrorReporting } from "@/lib/monitoring";

export async function bookShowtimeTicket(formData: FormData) {
  const profile = await getCurrentProfile();
  const showtimeId = formData.get("showtimeId");
  const seatLabel = formData.get("seatLabel");
  const slug = formData.get("slug");

  if (
    typeof showtimeId !== "string" ||
    typeof seatLabel !== "string" ||
    typeof slug !== "string"
  ) {
    throw new Error("Invalid booking request.");
  }

  const showtime = await prisma.showtime.findUnique({
    where: { id: showtimeId },
    include: { title: { select: { name: true } } },
  });
  if (!showtime) throw new Error("Showtime not found.");

  const validFrom = showtime.startsAt;
  const validUntil = new Date(validFrom.getTime() + TICKET_VALID_HOURS * 60 * 60 * 1000);

  try {
    await prisma.ticket.create({
      data: {
        profileId: profile.id,
        titleId: showtime.titleId,
        showtimeId: showtime.id,
        seatLabel,
        price: TICKET_PRICE,
        validFrom,
        validUntil,
      },
    });
  } catch (err) {
    // A unique-constraint conflict here just means someone else booked the
    // same seat a moment ago — expected, not a bug, so it's not reported.
    // Anything else is a real failure and was previously silently treated
    // as "seat taken" too, hiding genuine errors from monitoring.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      redirect(`/theatre/${slug}/tickets?error=seat-taken`);
    }
    reportError(err, { flow: "theatre.bookShowtime", showtimeId, seatLabel });
    redirect(`/theatre/${slug}/tickets?error=booking-failed`);
  }

  const session = await verifySession();
  await createNotification(
    session.userId,
    "TICKET_CONFIRMED",
    "Ticket confirmed 🎟",
    `Seat ${seatLabel} for ${showtime.title.name} is booked.`,
    `/browse/tickets`
  );

  revalidatePath(`/theatre/${slug}/tickets`);
  revalidatePath("/browse/tickets");
  redirect(`/theatre/${slug}/tickets?booked=1`);
}

export const buyInstantTicket = withErrorReporting(
  "theatre.buyInstantTicket",
  async function buyInstantTicket(formData: FormData) {
  const profile = await getCurrentProfile();
  const titleId = formData.get("titleId");
  const slug = formData.get("slug");

  if (typeof titleId !== "string" || typeof slug !== "string") {
    throw new Error("Invalid ticket request.");
  }

  const validFrom = new Date();
  const validUntil = new Date(validFrom.getTime() + TICKET_VALID_HOURS * 60 * 60 * 1000);

  const [, title] = await Promise.all([
    prisma.ticket.create({
      data: {
        profileId: profile.id,
        titleId,
        price: TICKET_PRICE,
        validFrom,
        validUntil,
      },
    }),
    prisma.title.findUnique({ where: { id: titleId }, select: { name: true } }),
  ]);

  const session = await verifySession();
  await createNotification(
    session.userId,
    "TICKET_CONFIRMED",
    "Ticket confirmed 🎟",
    `Your instant ticket for ${title?.name ?? "your movie"} is ready — valid for 48 hours.`,
    `/browse/tickets`
  );

  revalidatePath(`/theatre/${slug}/tickets`);
  revalidatePath(`/title/${slug}`);
  revalidatePath("/browse/tickets");
  redirect(`/watch/${slug}`);
  }
);
