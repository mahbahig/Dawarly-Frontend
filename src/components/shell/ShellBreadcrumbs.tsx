"use client";

import { Gauge, House, Store, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Messages } from "@/lib/i18n/messages/ar";
import { usePageCrumbs } from "./crumbs";

interface Trail {
  icon: LucideIcon;
  root: string;
  rootHref: string;
  page: string | null;
  pageHref: string | null;
}

/** Where a path sits: the area (icon and name) and the navigation item it belongs to. */
function trailOf(pathname: string, t: Messages["shell"], signedIn: boolean): Trail {
  const home = signedIn ? "/home" : "/";
  const area = (icon: LucideIcon, root: string, rootHref: string, page: string | null, pageHref: string | null): Trail => ({ icon, root, rootHref, page, pageHref });
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (under("/admin/shops")) return area(Gauge, t.groups.admin, "/admin", t.nav.adminShops, "/admin/shops");
  if (under("/admin/riders")) return area(Gauge, t.groups.admin, "/admin", t.nav.riders, "/admin/riders");
  if (under("/admin/deliveries")) return area(Gauge, t.groups.admin, "/admin", t.nav.deliveries, "/admin/deliveries");
  if (under("/admin/money")) return area(Gauge, t.groups.admin, "/admin", t.nav.money, "/admin/money");
  if (under("/admin/leads")) return area(Gauge, t.groups.admin, "/admin", t.nav.leads, "/admin/leads");
  if (under("/admin/audit")) return area(Gauge, t.groups.admin, "/admin", t.nav.audit, "/admin/audit");
  if (under("/admin/tickets")) return area(Gauge, t.groups.admin, "/admin", t.nav.tickets, "/admin/tickets");
  if (under("/admin/disputes")) return area(Gauge, t.groups.admin, "/admin", t.nav.disputes, "/admin/disputes");
  if (under("/admin/admins")) return area(Gauge, t.groups.admin, "/admin", t.nav.admins, "/admin/admins");
  if (under("/admin")) return area(Gauge, t.groups.admin, "/admin", t.nav.controlPlane, "/admin");
  if (under("/account/security")) return area(UserRound, t.groups.account, "/account", t.nav.security, "/account/security");
  if (under("/account")) return area(UserRound, t.groups.account, "/account", t.nav.profile, "/account");
  if (under("/support") || under("/disputes")) return area(UserRound, t.groups.account, "/account", t.nav.support, "/support");
  const shop = pathname.match(/^\/shop\/([^/]+)(?:\/([^/]+))?/);
  if (shop) {
    const section = shop[2] as "orders" | "disputes" | "offers" | "imports" | "exports" | "staff" | undefined;
    const base = `/shop/${shop[1]}`;
    const label = section === "orders" ? t.nav.shopOrders : section === "disputes" ? t.nav.shopDisputes : section ? t.nav[section] : t.nav.overview;
    return area(Store, t.groups.shop, base, label, section ? `${base}/${section}` : base);
  }
  if (under("/shop")) return area(Store, t.groups.shop, "/shop", t.nav.shops, "/shop");
  if (under("/search") || under("/parts")) return area(House, t.root, home, t.nav.search, "/search");
  if (under("/garage")) return area(House, t.root, home, t.nav.garage, "/garage");
  if (under("/cart") || under("/checkout")) return area(House, t.root, home, t.nav.cart, "/cart");
  if (under("/orders")) return area(House, t.root, home, t.nav.orders, "/orders");
  return area(House, t.root, home, pathname === "/home" ? t.nav.dashboard : null, null);
}

/**
 * The header row's breadcrumbs (nShare): the area with its icon, then the
 * page; detail pages add their own trail through PageHeader. The last crumb
 * is the current page.
 */
export function ShellBreadcrumbs({ t, signedIn }: { t: Messages["shell"]; signedIn: boolean }) {
  const pathname = usePathname() ?? "/";
  const registered = usePageCrumbs();
  const trail = trailOf(pathname, t, signedIn);
  const Icon = trail.icon;
  const rest = registered ?? (trail.page ? [{ label: trail.page, href: trail.pageHref ?? undefined }] : []);
  const items = [{ label: trail.root, href: trail.rootHref, icon: true }, ...rest.map((c) => ({ ...c, icon: false }))];
  return (
    <nav aria-label={t.breadcrumbs} className="min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-base text-fg-muted">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
              {index > 0 && (
                <span aria-hidden="true" className="text-fg-subtle">
                  /
                </span>
              )}
              {item.href && !last ? (
                <Link href={item.href} className="flex items-center gap-2 truncate rounded-sm hover:text-fg hover:underline">
                  {item.icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "flex items-center gap-2 truncate font-semibold text-fg" : "flex items-center gap-2 truncate"}>
                  {item.icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

