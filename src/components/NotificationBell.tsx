"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  fetchNotifications,
  markAllNotificationsRead,
} from "@/app/actions/notifications";
import { timeAgo } from "@/lib/utils";

type Notification = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: Date;
};

const POLL_MS = 30000;

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const data = await fetchNotifications();
      if (!cancelled) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    }
    load();
    const interval = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function handleOpen() {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0) {
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      await markAllNotificationsRead();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={handleOpen}
        aria-label="Notifications"
        className="relative flex h-11 w-11 items-center justify-center rounded-md text-lg text-muted hover:text-foreground"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-black">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-40 rounded-lg border border-border bg-surface/95 backdrop-blur sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">
                You&apos;re all caught up.
              </p>
            ) : (
              notifications.map((n) => {
                const body = (
                  <>
                    <p className="font-medium">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{n.body}</p>
                    <p className="mt-1 text-[10px] text-muted/70">
                      {timeAgo(new Date(n.createdAt))}
                    </p>
                  </>
                );
                const className = `block border-b border-border/60 px-4 py-3 text-sm transition hover:bg-white/5 ${
                  n.read ? "opacity-60" : ""
                }`;
                return n.link ? (
                  <Link
                    key={n.id}
                    href={n.link}
                    onClick={() => setOpen(false)}
                    className={className}
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={n.id} className={className}>
                    {body}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
