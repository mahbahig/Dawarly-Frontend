"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DropdownMenu, Tooltip } from "@/components/ui";
import { cx } from "@/lib/cx";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getMyNotifications, markAllNotificationsRead, type NotificationFeed } from "@/lib/notifications/api";

/**
 * The bell: the unread count (from the API) and the latest notifications,
 * read when the menu opens. Opening a notification follows its link; "mark
 * all as read" is confirmed by the API before the count clears.
 */
export function NotificationsMenu({ locale, t }: { locale: Locale; t: Messages["shell"]["notifications"] }) {
  const [feed, setFeed] = useState<NotificationFeed | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFeed(await getMyNotifications(locale));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [locale]);

  // The unread count for the bell, once on mount (the list is read again on open).
  useEffect(() => {
    let alive = true;
    getMyNotifications(locale)
      .then((next) => alive && setFeed(next))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [locale]);

  const unread = feed?.unreadCount ?? 0;
  return (
    <DropdownMenu
      label={t.title}
      className="max-h-[min(36rem,80dvh)] w-[min(25rem,calc(100vw-2rem))] overflow-y-auto p-0"
      trigger={({ ref, onClick, ...props }) => (
        <Tooltip content={t.hint} side="bottom">
          <button
            ref={ref}
            type="button"
            aria-label={unread > 0 ? `${t.label}, ${fillTemplate(t.unread, { count: formatNumber(unread, locale) })}` : t.label}
            onClick={() => {
              void load();
              onClick();
            }}
            {...props}
            className="relative inline-flex size-11 items-center justify-center rounded-full text-fg hover:bg-brand-subtle pointer-fine:size-10"
          >
            <Bell aria-hidden="true" className="size-5" />
            {unread > 0 && (
              <span aria-hidden="true" data-testid="unread-count" className="absolute end-0.5 top-0.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4.5 font-bold text-white ring-2 ring-content">
                {unread > 9 ? "9+" : formatNumber(unread, locale)}
              </span>
            )}
          </button>
        </Tooltip>
      )}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3.5">
        <span className="text-base font-semibold">{t.title}</span>
        {unread > 0 && (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={async () => {
              await markAllNotificationsRead().catch(() => null);
              await load();
            }}
            className="rounded-sm text-sm font-semibold text-brand-ink hover:underline focus-visible:underline"
          >
            {t.markAll}
          </button>
        )}
      </div>
      <div aria-hidden="true" className="h-px bg-border" />
      {failed && <p className="px-2.5 py-6 text-center text-sm text-fg-muted">{t.loadFailed}</p>}
      {!failed && feed && feed.items.length === 0 && <p className="px-2.5 py-6 text-center text-sm text-fg-muted">{t.empty}</p>}
      {!failed && !feed && <p className="px-2.5 py-6 text-center text-sm text-fg-muted">{t.loading}</p>}
      {feed?.items.map((n) => {
        const body = (
          <>
            <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand")} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-fg">{n.title}</span>
              <span className="line-clamp-2 block text-sm text-fg-muted">{n.body}</span>
              <span className="mt-1 block text-xs text-fg-muted">{formatDateTime(n.createdAt, locale)}</span>
            </span>
          </>
        );
        const classes = "flex w-full items-start gap-3 px-4 py-3.5 text-start text-base hover:bg-brand-subtle focus-visible:bg-brand-subtle focus:bg-brand-subtle outline-none";
        return n.link ? (
          <Link key={n.id} role="menuitem" tabIndex={-1} href={n.link} className={classes} data-testid="notification">
            {body}
          </Link>
        ) : (
          <div key={n.id} role="menuitem" tabIndex={-1} className={classes} data-testid="notification">
            {body}
          </div>
        );
      })}
    </DropdownMenu>
  );
}
