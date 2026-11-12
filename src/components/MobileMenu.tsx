"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";

type MenuLink = { href: string; label: string; highlight?: boolean };

// The desktop nav is hidden on phones, so this is how a phone reaches
// Theatre, history, tickets, Wrapped, account and sign-out.
export default function MobileMenu({
  links,
  profileName,
  avatarColor,
}: {
  links: MenuLink[];
  profileName: string;
  avatarColor: string;
}) {
  const pathname = usePathname();
  // Remember which page the menu was opened on: navigating anywhere closes
  // it without needing an effect to reset state.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-11 w-11 items-center justify-center rounded-md text-foreground hover:bg-white/10"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpenOn(null)}
            className="fixed inset-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-30 bg-black/60"
          />
          <nav
            id="mobile-menu"
            aria-label="Main menu"
            className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-40 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-border bg-background px-4 pb-4 pt-2 shadow-xl"
          >
            <ul className="flex flex-col">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpenOn(null)}
                    className={`flex min-h-12 items-center border-b border-border/60 text-base ${
                      l.highlight ? "cv-gradient-text font-semibold" : "text-foreground"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold text-white"
                  style={{ backgroundColor: avatarColor }}
                >
                  {profileName.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{profileName}</span>
              </span>
              <form action={logout}>
                <SubmitButton
                  pendingLabel="Signing out…"
                  className="min-h-11 rounded-md border border-border px-4 text-sm text-foreground"
                >
                  Sign out
                </SubmitButton>
              </form>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
