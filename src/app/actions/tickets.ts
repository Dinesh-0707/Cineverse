"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { TICKET_PRICE, TICKET_VALID_HOURS, isShowtimeBookable } from "@/lib/tickets";
import { isValidSeatLabel } from "@/lib/seats";
import { isVisibleToViewer } from "@/lib/catalog";
import { createNotification } from "@/lib/notifications";
import { reportError, withErrorReporting } from "@/lib/monitoring";

export async function bookShowtimeTicket(formData: FormData) {
  const session = await verifySession();
  const profile = await getCurrentProfile();
  // Tickets are a purchase: not available to a Kids profile.
  if (profile.isKids) redirect("/browse");

  const showtimeId = formData.get("showtimeId");
  const seatLabel = formData.get("seatLabel");

  if (typeof showtimeId !== "string" || typeof seatLabel !== "string") {
    throw new Error("Invalid booking request.");
  }

  const showtime = await prisma.showtime.findUnique({
    where: { id: showtimeId },
    include: { title: { select: { name: true, slug: true, theatreRelease: true, status: true, releaseAt: true } } },
  });
  if (!showtime) throw new Error("Showtime not found.");
  // Everything below comes from the database, not the form: the page address we
  // send people back to, whether the title is really on sale, and the seat.
  const slug = showtime.title.slug;
  if (!showtime.title.theatreRelease || !isVisibleToViewer(showtime.title)) {
    throw new Error("Showtime not found.");
  }
  if (!isShowtimeBookable(showtime.startsAt)) {
    redirect(`/theatre/${slug}/tickets?error=showtime-closed`);
  }
  if (!isValidSeatLabel(showtime.totalSeats, seatLabel)) {
    redirect(`/theatre/${slug}/tickets?showtime=${showtime.id}&error=booking-failed`);
  }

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
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      redirect(`/theatre/${slug}/tickets?error=seat-taken`);
    }
    reportError(err, { flow: "theatre.bookShowtime", showtimeId, seatLabel });
    redirect(`/theatre/${slug}/tickets?error=booking-failed`);
  }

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
    const session = await verifySession();
    const profile = await getCurrentProfile();
    // Tickets are a purchase: not available to a Kids profile.
    if (profile.isKids) redirect("/browse");

    const titleId = formData.get("titleId");
    if (typeof titleId !== "string") {
      throw new Error("Invalid ticket request.");
    }

    // The id is a hidden form field, so anyone can change it: only a live
    // Theatre title can be bought, and the page we return to comes from the
    // database rather than from the form.
    const title = await prisma.title.findUnique({
      where: { id: titleId },
      select: { id: true, name: true, slug: true, theatreRelease: true, status: true, releaseAt: true },
    });
    if (!title || !title.theatreRelease || !isVisibleToViewer(title)) {
      throw new Error("Invalid ticket request.");
    }

    const validFrom = new Date();
    const validUntil = new Date(validFrom.getTime() + TICKET_VALID_HOURS * 60 * 60 * 1000);

    await prisma.ticket.create({
      data: {
        profileId: profile.id,
        titleId: title.id,
        price: TICKET_PRICE,
        validFrom,
        validUntil,
      },
    });

    await createNotification(
      session.userId,
      "TICKET_CONFIRMED",
      "Ticket confirmed 🎟",
      `Your instant ticket for ${title.name} is ready — valid for ${TICKET_VALID_HOURS} hours.`,
      `/browse/tickets`
    );

    revalidatePath(`/theatre/${title.slug}/tickets`);
    revalidatePath(`/title/${title.slug}`);
    revalidatePath("/browse/tickets");
    redirect(`/watch/${title.slug}`);
  }
);
