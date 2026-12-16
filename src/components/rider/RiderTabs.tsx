"use client";

import { Bike, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { stripLocale } from "@/lib/i18n/config";

/** Two places only, under the thumb: the work in hand and the money. */
export function RiderTabs({ labels, nav }: { labels: { work: string; wallet: string }; nav: string }) {
  const path = stripLocale(usePathname() ?? "/rider");
  const tabs = [
    { href: "/rider", label: labels.work, icon: Bike, current: path === "/rider" },
    { href: "/rider/wallet", label: labels.wallet, icon: Wallet, current: path.startsWith("/rider/wallet") },
  ];
  return (
    <nav aria-label={nav} className="fixed inset-x-0 bottom-0 z-30 border-t border-shell-divider bg-shell pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-md grid-cols-2">
        {tabs.map(({ href, label, icon: Icon, current }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cx(
                "flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-focus",
                current ? "text-shell-fg" : "text-shell-muted hover:text-shell-fg",
              )}
            >
              <Icon aria-hidden="true" className="size-6" />
              {label}
              <span aria-hidden="true" className={cx("mt-0.5 h-0.5 w-6 rounded-full", current ? "bg-brand" : "bg-transparent")} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
