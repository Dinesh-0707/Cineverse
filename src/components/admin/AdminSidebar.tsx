import Link from "next/link";
import { adminPath } from "@/lib/admin-path";
import AdminNavLink from "@/components/admin/AdminNavLink";

export default async function AdminSidebar() {
  const [contentsHref, uploadHref, analyticsHref, genresHref, usersHref, promosHref, collectionsHref, auditHref] = await Promise.all([
    adminPath("/contents"),
    adminPath("/upload"),
    adminPath("/analytics"),
    adminPath("/genres"),
    adminPath("/users"),
    adminPath("/promos"),
    adminPath("/collections"),
    adminPath("/audit"),
  ]);

  return (
    <aside className="w-full shrink-0 bg-[var(--admin-sidebar-bg)] p-6 sm:h-screen sm:w-60 sm:overflow-y-auto sm:p-5">
      <Link href="/browse" className="text-lg font-semibold tracking-tight text-white">
        CINEVERSE
      </Link>
      <p className="mt-0.5 text-xs text-[var(--admin-sidebar-text-muted)]">Admin</p>

      <nav className="mt-8 flex flex-col gap-1 text-sm">
        <AdminNavLink href={contentsHref} label="Access contents" />
        <AdminNavLink href={uploadHref} label="Upload New" />
        <AdminNavLink href={analyticsHref} label="Analytics" />
        <AdminNavLink href={genresHref} label="Genres" />
        <AdminNavLink href={usersHref} label="Users" />
        <AdminNavLink href={promosHref} label="Promo codes" />
        <AdminNavLink href={collectionsHref} label="Collections" />
        <AdminNavLink href={auditHref} label="Audit log" />
      </nav>
    </aside>
  );
}
