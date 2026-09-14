"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminNavLink({
  href,
  label,
  exact = false,
}: {
  href: string;
  label: string;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block rounded-[var(--admin-radius)] px-3 py-1.5 text-sm transition-colors ${
        active
          ? "bg-white/10 font-medium text-white"
          : "text-[var(--admin-sidebar-text)] hover:bg-white/5 hover:text-white"
      }`}
      style={active ? { boxShadow: `inset 2px 0 0 var(--admin-accent)` } : undefined}
    >
      {label}
    </Link>
  );
}
