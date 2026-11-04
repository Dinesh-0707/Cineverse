"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { isVisibleToViewer } from "@/lib/catalog";
import {
  TICKET_PRICE,
  TICKET_VALID_HOURS,
  isShowtimeBookable,
  isValidSeatLabel,
} from "@/lib/tickets";
import { createNotification } from "@/lib/notifications";
import { reportError, withErrorReporting } from "@/lib/monitoring";

// Theatre tickets are for theatre-release titles that are live for viewers
// — not drafts, not regular catalogue titles. Admins may preview anything.
function canTicketTitle(
  title: { theatreRelease: boolean; status: string; releaseAt: Date },
  role: string
) {
  return title.theatreRelease && (isVisibleToViewer(title) || role === "ADMIN");
}

export async function bookShowtimeTicket(formData: FormData) {
  const session = await verifySession();
  const profile = await getCurrentProfile();
  // Mirrors the tickets page, which kids profiles can't reach.
  if (profile.isKids) redirect("/browse");

  const showtimeId = formData.get("showtimeId");
  const seatLabel = formData.get("seatLabel");

  if (typeof showtimeId !== "string" || typeof seatLabel !== "string") {
    throw new Error("Invalid booking request.");
  }

  const showtime = await prisma.showtime.findUnique({
    where: { id: showtimeId },
    include: {
      title: {
        select: { name: true, slug: true, theatreRelease: true, status: true, releaseAt: true },
      },
    },
  });
  if (!showtime || !canTicketTitle(showtime.title, session.role)) {
    throw new Error("Showtime not found.");
  }

  // Redirect back using the slug from the database, never the one the form
  // submitted.
  const slug = showtime.title.slug;

  if (!isShowtimeBookable(showtime.startsAt)) {
    redirect(`/theatre/${slug}/tickets?error=showtime-closed`);
  }
  // Only seats that exist on this showtime's seat map — otherwise a crafted
  // request could book "Z99" and oversell the screen past totalSeats.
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
    if (profile.isKids) redirect("/browse");

    const titleId = formData.get("titleId");
    if (typeof titleId !== "string") {
      throw new Error("Invalid ticket request.");
    }

    const title = await prisma.title.findUnique({
      where: { id: titleId },
      select: { id: true, name: true, slug: true, theatreRelease: true, status: true, releaseAt: true },
    });
    if (!title || !canTicketTitle(title, session.role)) {
      throw new Error("Title not found.");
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
