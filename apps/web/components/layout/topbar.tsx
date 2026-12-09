"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CalendarCheck, CheckCheck, Menu, PackageCheck, Search, Star } from "lucide-react";
import type { NotificationDTO } from "@turventa/shared";
import { apiClient } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

interface TopbarProps {
  title: string;
  onMenuClick?: () => void;
  userInitials?: string;
}

const NOTIFICATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  booking_request: CalendarCheck,
  departure_full: PackageCheck,
  new_review: Star,
};

// Polling rather than a push channel — notifications are operationally
// useful within a minute or two of happening (a new booking request, a
// departure filling up), not instantaneous, so a lightweight interval keeps
// the bell current without adding a websocket/SSE layer to the stack.
const POLL_INTERVAL_MS = 45_000;

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "az önce";
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  return `${days} gün önce`;
}

export function Topbar({ title, onMenuClick, userInitials = "?" }: TopbarProps) {
  const { token } = useAuthContext();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  function load() {
    if (!token) return;
    apiClient
      .get<{ items: NotificationDTO[]; unreadCount: number }>("/notifications", token)
      .then((data) => {
        setItems(data.items);
        setUnreadCount(data.unreadCount);
      })
      .catch(() => undefined)
      .finally(() => setHasLoadedOnce(true));
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleOpen() {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) load();
      return next;
    });
  }

  async function handleItemClick(notification: NotificationDTO) {
    if (!token) return;
    setItems((prev) => prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)));
    if (!notification.isRead) setUnreadCount((prev) => Math.max(0, prev - 1));
    setIsOpen(false);
    if (notification.link) router.push(notification.link);
    if (!notification.isRead) {
      apiClient.patch(`/notifications/${notification.id}/read`, undefined, token).catch(() => undefined);
    }
  }

  async function handleMarkAllRead() {
    if (!token) return;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    apiClient.post("/notifications/read-all", undefined, token).catch(() => undefined);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-white/80 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        aria-label="Menüyü aç"
        className="text-muted hover:text-dark md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <h2 className="text-base font-semibold text-dark md:hidden">{title}</h2>

      <div className="hidden flex-1 items-center md:flex">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder="Ara..."
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-dark placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div ref={rootRef} className="relative">
          <button
            onClick={toggleOpen}
            aria-label="Bildirimler"
            className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </button>

          {isOpen ? (
            <div className="absolute right-0 top-11 z-40 w-80 overflow-hidden rounded-lg border border-border bg-white shadow-lifted">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-semibold text-dark">Bildirimler</p>
                {unreadCount > 0 ? (
                  <button
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tümünü okundu işaretle
                  </button>
                ) : null}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {!hasLoadedOnce ? (
                  <p className="px-4 py-6 text-center text-sm text-muted">Yükleniyor...</p>
                ) : items.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-muted">Yeni bildiriminiz yok.</p>
                ) : (
                  items.map((notification) => {
                    const Icon = NOTIFICATION_ICONS[notification.type] ?? Bell;
                    return (
                      <button
                        key={notification.id}
                        onClick={() => handleItemClick(notification)}
                        className={cn(
                          "flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left last:border-b-0 hover:bg-surface",
                          !notification.isRead && "bg-brand/5"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                            notification.isRead ? "bg-surface text-muted" : "bg-brand/10 text-brand"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-dark">{notification.title}</span>
                            {!notification.isRead ? (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">{notification.message}</span>
                          <span className="mt-1 block text-[11px] text-muted/70">{timeAgo(notification.createdAt)}</span>
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white sm:flex">
          {userInitials}
        </div>
      </div>
    </header>
  );
}
