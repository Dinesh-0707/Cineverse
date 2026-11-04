import Image from "next/image";
import Link from "next/link";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getMyTickets } from "@/lib/tickets";
import Navbar from "@/components/Navbar";
import { redirect } from "next/navigation";

export default async function MyTicketsPage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");
  const tickets = await getMyTickets(profile.id);
  // eslint-disable-next-line react-hooks/purity -- Server Component: renders once per request, not a reactive client render
  const now = Date.now();

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="px-6 pt-4 sm:px-12">
        <h1 className="text-3xl font-bold">My Tickets</h1>
        <p className="mt-1 text-sm text-muted">
          Every Theatre ticket {profile.name} has booked, active or past.
        </p>

        <div className="mt-8 flex flex-col divide-y divide-border rounded-lg border border-border">
          {tickets.map((ticket) => {
            const active = ticket.validFrom.getTime() <= now && ticket.validUntil.getTime() >= now;
            const upcoming = ticket.validFrom.getTime() > now;
            const expired = ticket.validUntil.getTime() < now;

            return (
              <div key={ticket.id} className="flex items-center gap-4 px-4 py-4">
                <div className="relative h-16 w-28 flex-shrink-0 overflow-hidden rounded-md bg-background">
                  <Image
                    src={ticket.title.posterUrl}
                    alt={ticket.title.name}
                    fill
                    className="object-cover"
                    sizes="112px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{ticket.title.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    {ticket.showtime
                      ? `${ticket.showtime.screenName} · Seat ${ticket.seatLabel} · ${ticket.showtime.startsAt.toLocaleString(
                          undefined,
                          { dateStyle: "medium", timeStyle: "short" }
                        )}`
                      : `Instant ticket · Purchased ${ticket.purchasedAt.toLocaleString(
                          undefined,
                          { dateStyle: "medium", timeStyle: "short" }
                        )}`}
                  </p>
                  <p className="mt-1 text-xs text-muted">${ticket.price.toFixed(2)}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs ${
                      active
                        ? "border-accent/40 text-accent"
                        : upcoming
                          ? "border-border text-muted"
                          : "border-border text-muted/60"
                    }`}
                  >
                    {active ? "Active" : upcoming ? "Upcoming" : "Expired"}
                  </span>
                  {active && (
                    <Link
                      href={`/watch/${ticket.title.slug}`}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      ▶ Play
                    </Link>
                  )}
                  {expired && (
                    <Link
                      href={`/theatre/${ticket.title.slug}/tickets`}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      Book again
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {tickets.length === 0 && (
          <p className="mt-16 text-center text-muted">
            No tickets yet — check out{" "}
            <Link href="/theatre" className="text-accent hover:underline">
              Cineverse Theatre
            </Link>{" "}
            to book one.
          </p>
        )}
      </div>
    </div>
  );
}
