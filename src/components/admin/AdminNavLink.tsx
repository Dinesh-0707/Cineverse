"use client";

import { useEffect, useRef } from "react";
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
  const ref = useRef<HTMLAnchorElement>(null);
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  // On a phone the sections scroll sideways; keep the current one in view.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active]);

  return (
    <Link
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block shrink-0 whitespace-nowrap rounded-[var(--admin-radius)] px-3 py-2.5 text-sm transition-colors sm:py-1.5 ${
        active
          ? "bg-white/10 font-medium text-white shadow-[inset_0_-2px_0_var(--admin-accent)] sm:shadow-[inset_2px_0_0_var(--admin-accent)]"
          : "text-[var(--admin-sidebar-text)] hover:bg-white/5 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
}
