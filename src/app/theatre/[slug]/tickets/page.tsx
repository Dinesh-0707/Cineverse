import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getTitleBySlug, isVisibleToViewer } from "@/lib/catalog";
import {
  TICKET_PRICE,
  getSeatMap,
  getUpcomingShowtimes,
  hasTheatreAccess,
  isTheatreUltraPlan,
} from "@/lib/tickets";
import { buyInstantTicket } from "@/app/actions/tickets";
import Navbar from "@/components/Navbar";
import SubmitButton from "@/components/SubmitButton";
import SeatPicker from "@/components/SeatPicker";

export default async function TicketsPage({
  params,
  searchParams,
}: PageProps<"/theatre/[slug]/tickets">) {
  const { slug } = await params;
  const sp = await searchParams;
  const showtimeId = typeof sp.showtime === "string" ? sp.showtime : undefined;
  const booked = sp.booked === "1";
  const seatTaken = sp.error === "seat-taken";
  const bookingFailed = sp.error === "booking-failed";
  const showtimeClosed = sp.error === "showtime-closed";

  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");

  const title = await getTitleBySlug(slug);
  // A draft or not-yet-released theatre title must not leak its showtimes or seat map.
  if (!title || !title.theatreRelease) notFound();
  if (!isVisibleToViewer(title) && user.role !== "ADMIN") notFound();

  const alreadyHasAccess = await hasTheatreAccess(user, profile.id, title.id);
  const showtimes = await getUpcomingShowtimes(title.id);
  const selectedSeatMap = showtimeId ? await getSeatMap(showtimeId) : null;

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="relative -mt-20 h-[32vw] max-h-[360px] min-h-[220px] w-full">
        <Image src={title.backdropUrl} alt={title.name} fill priority className="object-cover" sizes="100vw" />
        <div className="absolute inset-0 cv-hero-fade" />
      </div>

      <div className="relative -mt-20 bg-gradient-to-t from-background via-background/85 to-transparent pt-14">
        <div className="mx-auto max-w-2xl px-6 sm:px-12">
          <span className="cv-gradient-text text-xs font-bold uppercase tracking-[0.3em]">
            Cineverse Theatre
          </span>
          <h1 className="mt-2 text-3xl font-extrabold drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
            {title.name}
          </h1>

          {booked && (
            <p className="mt-4 rounded-md border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent">
              🎟 Booking confirmed! Your ticket is ready — find it under Recently Watched / My
              Tickets any time.
            </p>
          )}
          {seatTaken && (
            <p className="mt-4 rounded-md border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent">
              That seat was just taken by someone else — pick another.
            </p>
          )}
          {showtimeClosed && (
            <p className="mt-4 rounded-md border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent">
              That showtime has already started and is no longer taking bookings — pick another.
            </p>
          )}
          {bookingFailed && (
            <p className="mt-4 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              Something went wrong booking that seat. Please try again.
            </p>
          )}

          {alreadyHasAccess ? (
            <div className="mt-8 rounded-lg border border-border bg-surface p-6">
              <p className="text-sm">
                {isTheatreUltraPlan(user.subscriptionPlan) || user.role === "ADMIN"
                  ? "Your Theatre Ultra plan includes this movie — no ticket needed."
                  : "You already have a valid ticket for this movie."}
              </p>
              <Link
                href={`/watch/${title.slug}`}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/85"
              >
                ▶ Play Now
              </Link>
            </div>
          ) : selectedSeatMap ? (
            <div className="mt-8">
              <Link
                href={`/theatre/${title.slug}/tickets`}
                className="text-sm text-muted hover:text-foreground"
              >
                ← Choose a different showtime
              </Link>
              <p className="mt-4 text-sm text-muted">
                {selectedSeatMap.showtime.startsAt.toLocaleString(undefined, {
                  dateStyle: "full",
                  timeStyle: "short",
                })}{" "}
                · {selectedSeatMap.showtime.screenName}
              </p>
              <div className="mt-6">
                <SeatPicker
                  showtimeId={selectedSeatMap.showtime.id}
                  slug={title.slug}
                  seats={selectedSeatMap.seats}
                  price={TICKET_PRICE}
                />
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-6">
              <div>
                <h2 className="mb-3 text-lg font-semibold">Book a Showtime</h2>
                {showtimes.length === 0 && (
                  <p className="text-sm text-muted">
                    No showtimes scheduled yet — buy an instant ticket below instead.
                  </p>
                )}
                <div className="flex flex-col gap-3">
                  {showtimes.map((s) => {
                    const seatsLeft = s.totalSeats - s.seatsTaken;
                    return (
                      <Link
                        key={s.id}
                        href={`/theatre/${title.slug}/tickets?showtime=${s.id}`}
                        className="flex items-center justify-between rounded-lg border border-border bg-surface p-4 transition hover:border-accent"
                      >
                        <div>
                          <p className="text-sm font-semibold">
                            {s.startsAt.toLocaleString(undefined, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </p>
                          <p className="mt-1 text-xs text-muted">{s.screenName}</p>
                        </div>
                        <span
                          className={`text-xs ${seatsLeft === 0 ? "text-muted" : "text-accent"}`}
                        >
                          {seatsLeft === 0 ? "Sold out" : `${seatsLeft} seats left`}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-6">
                <h2 className="text-lg font-semibold">Or Watch Instantly</h2>
                <p className="mt-1 text-sm text-muted">
                  Skip the showtime — buy a digital ticket and watch right now. Valid for 48
                  hours.
                </p>
                <form action={buyInstantTicket} className="mt-4 flex items-center gap-4">
                  <input type="hidden" name="titleId" value={title.id} />
                  <input type="hidden" name="slug" value={title.slug} />
                  <span className="text-lg font-semibold">${TICKET_PRICE.toFixed(2)}</span>
                  <SubmitButton
                    pendingLabel="Buying…"
                    className="cv-gradient-bg rounded-md px-6 py-2.5 text-sm font-semibold text-black"
                  >
                    Buy Instant Ticket
                  </SubmitButton>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
