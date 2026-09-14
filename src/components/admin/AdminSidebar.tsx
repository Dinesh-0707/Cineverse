import Link from "next/link";
import { adminPath } from "@/lib/admin-path";

export default async function AdminSidebar() {
  const links = await Promise.all(
    [
      ["/", "Dashboard"],
      ["/analytics", "Analytics"],
      ["/titles", "Titles"],
      ["/genres", "Genres"],
      ["/collections", "Collections"],
      ["/users", "Users"],
      ["/promos", "Promo Codes"],
      ["/audit", "Audit Log"],
    ].map(async ([path, label]) => [await adminPath(path === "/" ? "" : path), label] as const)
  );

  return (
    <aside className="w-full shrink-0 border-b border-border p-6 sm:w-56 sm:border-b-0 sm:border-r sm:p-8">
      <Link href="/browse" className="text-xl font-bold cv-gradient-text">
        CINEVERSE
      </Link>
      <p className="mt-1 text-xs text-muted">Admin</p>
      <nav className="mt-8 flex gap-4 text-sm sm:flex-col sm:gap-3">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="text-muted hover:text-foreground">
            {label}
          </Link>
        ))}
        <Link href="/browse" className="text-muted hover:text-foreground">
          ← Back to app
        </Link>
      </nav>
    </aside>
  );
}
