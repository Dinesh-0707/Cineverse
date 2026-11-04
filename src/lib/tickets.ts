import "server-only";
import { prisma } from "@/lib/prisma";

export const TICKET_PRICE = 9.99;
export const TICKET_VALID_HOURS = 48;

const SEATS_PER_ROW = 10;

export function isTheatreUltraPlan(subscriptionPlan: string | null) {
  return !!subscriptionPlan && subscriptionPlan.startsWith("Theatre Ultra");
}

export async function hasTheatreAccess(
  user: { role: string; subscriptionPlan: string | null },
  profileId: string,
  titleId: string
) {
  if (user.role === "ADMIN") return true;
  if (isTheatreUltraPlan(user.subscriptionPlan)) return true;

  const ticket = await prisma.ticket.findFirst({
    where: {
      profileId,
      titleId,
      validFrom: { lte: new Date() },
      validUntil: { gte: new Date() },
    },
  });
  return !!ticket;
}

// A showtime stays bookable until this long after it starts (late arrivals),
// matching what the showtimes list on the tickets page offers.
export const SHOWTIME_BOOKABLE_AFTER_START_MS = 3 * 60 * 60 * 1000;

export function isShowtimeBookable(startsAt: Date) {
  return startsAt.getTime() >= Date.now() - SHOWTIME_BOOKABLE_AFTER_START_MS;
}

export function isValidSeatLabel(totalSeats: number, label: string) {
  return seatLabels(totalSeats).includes(label);
}

export async function getUpcomingShowtimes(titleId: string) {
  const showtimes = await prisma.showtime.findMany({
    where: { titleId, startsAt: { gte: new Date(Date.now() - SHOWTIME_BOOKABLE_AFTER_START_MS) } },
    include: { _count: { select: { tickets: true } } },
    orderBy: { startsAt: "asc" },
  });

  return showtimes.map((s) => ({
    id: s.id,
    startsAt: s.startsAt,
    screenName: s.screenName,
    totalSeats: s.totalSeats,
    seatsTaken: s._count.tickets,
  }));
}

function seatLabels(totalSeats: number) {
  const labels: string[] = [];
  const rows = Math.ceil(totalSeats / SEATS_PER_ROW);
  let remaining = totalSeats;
  for (let r = 0; r < rows; r++) {
    const rowLetter = String.fromCharCode(65 + r);
    const seatsInRow = Math.min(SEATS_PER_ROW, remaining);
    for (let n = 1; n <= seatsInRow; n++) {
      labels.push(`${rowLetter}${n}`);
    }
    remaining -= seatsInRow;
  }
  return labels;
}

export async function getSeatMap(showtimeId: string) {
  const showtime = await prisma.showtime.findUnique({ where: { id: showtimeId } });
  if (!showtime) return null;

  const takenTickets = await prisma.ticket.findMany({
    where: { showtimeId },
    select: { seatLabel: true },
  });
  const taken = new Set(takenTickets.map((t) => t.seatLabel));

  const seats = seatLabels(showtime.totalSeats).map((label) => ({
    label,
    taken: taken.has(label),
  }));

  return { showtime, seats };
}

export async function getActiveShowtimeTicket(profileId: string, titleId: string) {
  return prisma.ticket.findFirst({
    where: {
      profileId,
      titleId,
      showtimeId: { not: null },
      validFrom: { lte: new Date() },
      validUntil: { gte: new Date() },
    },
    include: { showtime: true },
    orderBy: { purchasedAt: "desc" },
  });
}

export async function getMyTickets(profileId: string) {
  return prisma.ticket.findMany({
    where: { profileId },
    include: { title: true, showtime: true },
    orderBy: { purchasedAt: "desc" },
  });
}
