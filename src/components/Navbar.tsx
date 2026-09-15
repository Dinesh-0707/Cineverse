import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getAdminEntryHref } from "@/lib/admin-routing";
import NotificationBell from "@/components/NotificationBell";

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
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-gradient-to-b from-black/90 to-transparent px-6 py-4 sm:px-12">
      <div className="flex items-center gap-8">
        <Link href="/browse" className="text-xl font-bold cv-gradient-text">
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

      <div className="flex items-center gap-4">
        {!isKids && (
          <Link href="/browse/search" className="text-muted hover:text-foreground sm:hidden">
            Search
          </Link>
        )}
        {!isKids && <NotificationBell />}
        <Link href="/account" className="flex items-center gap-2 text-sm text-muted hover:text-foreground">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-semibold text-white"
            style={{ backgroundColor: avatarColor }}
          >
            {profileName.charAt(0).toUpperCase()}
          </span>
          <span className="hidden sm:inline">{profileName}</span>
        </Link>
        <form action={logout}>
          <button type="submit" className="text-sm text-muted hover:text-foreground">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
