"use client";

import { Car, House, Package, Search, ShoppingCart, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Messages } from "@/lib/i18n/messages/ar";
import { isActive } from "./nav";

/**
 * Phones (store pages): the five places a buyer goes, as a bottom tab bar
 * within thumb reach. Signed out, the last tab is sign in. The current tab is
 * marked with a carbon cap; the cart carries its count.
 */
export function BottomNav({ t, signedIn, cart }: { t: Messages["shell"]; signedIn: boolean; cart: number }) {
  const pathname = usePathname() ?? "/";
  const tabs = [
    { href: signedIn ? "/home" : "/", label: t.nav.home, Icon: House, match: "exact" as const },
    { href: "/search", label: t.nav.search, Icon: Search, match: "prefix" as const },
    { href: "/garage", label: t.nav.garage, Icon: Car, match: "prefix" as const },
    { href: "/cart", label: t.nav.cart, Icon: ShoppingCart, match: "prefix" as const, count: cart },
    signedIn ? { href: "/orders", label: t.nav.orders, Icon: Package, match: "prefix" as const } : { href: "/login", label: t.user.signIn, Icon: UserRound, match: "prefix" as const },
  ];
  return (
    <nav aria-label={t.navLabel} className="fixed inset-x-0 bottom-0 z-(--z-topbar) border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="flex">
        {tabs.map(({ href, label, Icon, match, count }) => (
          <li key={href} className="flex flex-1">
            <Link href={href} aria-current={isActive(pathname, href, match) ? "page" : undefined} className="store-tab">
              <span className="relative">
                <Icon aria-hidden="true" className="size-5.5" />
                {count ? (
                  <span aria-hidden="true" className="absolute -top-1.5 -end-2.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 font-display text-xs font-bold text-brand-fg">
                    {count > 9 ? "9+" : count}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate px-1">{label}</span>
              {count ? <span className="sr-only">({count})</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
