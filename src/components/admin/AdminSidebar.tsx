import Link from "next/link";

export default function AdminSidebar() {
  return (
    <aside className="w-full shrink-0 border-b border-border p-6 sm:w-56 sm:border-b-0 sm:border-r sm:p-8">
      <Link href="/browse" className="text-xl font-bold cv-gradient-text">
        CINEVERSE
      </Link>
      <p className="mt-1 text-xs text-muted">Admin</p>
      <nav className="mt-8 flex gap-4 text-sm sm:flex-col sm:gap-3">
        <Link href="/admin" className="text-muted hover:text-foreground">
          Dashboard
        </Link>
        <Link href="/admin/analytics" className="text-muted hover:text-foreground">
          Analytics
        </Link>
        <Link href="/admin/titles" className="text-muted hover:text-foreground">
          Titles
        </Link>
        <Link href="/admin/genres" className="text-muted hover:text-foreground">
          Genres
        </Link>
        <Link href="/admin/collections" className="text-muted hover:text-foreground">
          Collections
        </Link>
        <Link href="/admin/users" className="text-muted hover:text-foreground">
          Users
        </Link>
        <Link href="/admin/promos" className="text-muted hover:text-foreground">
          Promo Codes
        </Link>
        <Link href="/admin/audit" className="text-muted hover:text-foreground">
          Audit Log
        </Link>
        <Link href="/browse" className="text-muted hover:text-foreground">
          ← Back to app
        </Link>
      </nav>
    </aside>
  );
}
