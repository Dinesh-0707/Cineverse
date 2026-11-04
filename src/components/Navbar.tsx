import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getAdminEntryHref } from "@/lib/admin-routing";
import NotificationBell from "@/components/NotificationBell";
import MobileMenu from "@/components/MobileMenu";
import SubmitButton from "@/components/SubmitButton";

export default function Navbar({
  profileName,
  avatarColor,
  isAdmin,
  isKids = false,
}: {
  profileName: string;
  avatarColor: string;
  isAdmin: boolean;
  isKids?: boolean;
}) {
  const menuLinks = [
    { href: "/browse", label: "Home" },
    ...(isKids
      ? []
      : [
          { href: "/theatre", label: "Theatre", highlight: true },
          { href: "/browse/history", label: "Recently Watched" },
          { href: "/browse/wrapped", label: "✨ Wrapped" },
          { href: "/browse/tickets", label: "My Tickets" },
        ]),
    ...(isAdmin ? [{ href: getAdminEntryHref(), label: "Admin" }] : []),
    { href: "/account", label: "Account" },
    { href: "/profiles", label: "Switch profile" },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/90 to-transparent px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-12 sm:py-4">
      <div className="flex items-center gap-8">
        <Link href="/browse" className="inline-flex min-h-11 items-center text-lg font-bold cv-gradient-text sm:text-xl">
          CINEVERSE
        </Link>
        <nav className="hidden gap-5 text-sm text-muted sm:flex">
          <Link href="/browse" className="hover:text-foreground">
            Home
          </Link>
          {!isKids && (
            <>
              <Link href="/theatre" className="cv-gradient-text font-semibold hover:opacity-80">
                Theatre
              </Link>
              <Link href="/browse/search" className="hover:text-foreground">
                Search
              </Link>
              <Link href="/browse/history" className="hover:text-foreground">
                Recently Watched
              </Link>
              <Link href="/browse/wrapped" className="hover:text-foreground">
                ✨ Wrapped
              </Link>
              <Link href="/browse/tickets" className="hover:text-foreground">
                My Tickets
              </Link>
            </>
          )}
          {isAdmin && (
            <Link href={getAdminEntryHref()} className="hover:text-foreground">
              Admin
            </Link>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-1 sm:gap-4">
        {!isKids && (
          <Link href="/browse/search" className="inline-flex min-h-11 items-center px-1.5 text-muted hover:text-foreground sm:hidden">
            Search
          </Link>
        )}
        {!isKids && <NotificationBell />}
        <Link href="/account" className="hidden min-h-11 min-w-11 items-center justify-center gap-2 text-sm text-muted hover:text-foreground sm:flex">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-semibold text-white"
            style={{ backgroundColor: avatarColor }}
          >
            {profileName.charAt(0).toUpperCase()}
          </span>
          <span className="hidden sm:inline">{profileName}</span>
        </Link>
        <form action={logout} className="hidden sm:block">
          <SubmitButton
            pendingLabel="Signing out…"
            className="inline-flex min-h-11 items-center whitespace-nowrap px-1.5 text-sm text-muted hover:text-foreground"
          >
            Sign out
          </SubmitButton>
        </form>
        <MobileMenu links={menuLinks} profileName={profileName} avatarColor={avatarColor} />
      </div>
    </header>
  );
}
