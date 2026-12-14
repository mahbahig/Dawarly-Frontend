"use client";

import {
  Boxes,
  Car,
  ChevronsUpDown,
  FileSpreadsheet,
  Gauge,
  House,
  Inbox,
  LifeBuoy,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tags,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { DropdownItem, DropdownMenu, Tooltip } from "@/components/ui";
import { cx } from "@/lib/cx";
import type { Messages } from "@/lib/i18n/messages/ar";
import { setSidebarCollapsed, sidebarCollapsed } from "@/lib/theme";
import { activeShop, isActive, type AdminRole, type NavIcon, type NavShop } from "./nav";

const ICONS: Record<NavIcon, typeof Search> = {
  home: House,
  controlPlane: Gauge,
  admins: ShieldCheck,
  tickets: Inbox,
  support: LifeBuoy,
  search: Search,
  garage: Car,
  cart: ShoppingCart,
  orders: Package,
  overview: LayoutDashboard,
  offers: Tags,
  imports: FileSpreadsheet,
  staff: Users,
  shops: Store,
  profile: UserRound,
  security: ShieldCheck,
};

/** The collapsed state lives on <html data-sidebar> (set before paint by theme.js). */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-sidebar"] });
  return () => observer.disconnect();
}
export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(subscribe, sidebarCollapsed, () => false);
}

interface Item {
  key: keyof Messages["shell"]["nav"];
  href: string;
  icon: NavIcon;
  match: "exact" | "prefix";
  hint?: keyof Messages["shell"]["hints"];
}

function NavLink({ item, t, collapsed, onNavigate, pathname }: { item: Item; t: Messages["shell"]; collapsed: boolean; onNavigate?: () => void; pathname: string }) {
  const Icon = ICONS[item.icon];
  const active = isActive(pathname, item.href, item.match);
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? t.nav[item.key] : undefined}
      className={cx(
        "group relative flex min-h-10 items-center gap-3 rounded-md px-2.5 text-sm font-medium transition-colors duration-(--duration-fast)",
        active ? "bg-brand-soft text-brand" : "text-fg-muted hover:bg-surface-muted hover:text-fg",
        collapsed && "justify-center px-0",
      )}
    >
      {active && <span aria-hidden="true" className="absolute inset-y-2 -start-3 w-1 rounded-e-full bg-brand" />}
      <Icon aria-hidden="true" className="size-4.5 shrink-0" />
      <span className="sidebar-label truncate">{t.nav[item.key]}</span>
    </Link>
  );
  // Collapsed: the label moves into a tooltip; expanded: the hint explains the destination.
  const tip = collapsed ? t.nav[item.key] : item.hint ? t.hints[item.hint] : null;
  return (
    <li>
      {tip ? (
        <Tooltip content={tip} side="end" delay={collapsed ? 150 : 700}>
          {link}
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

function Group({ label, children, collapsed }: { label?: ReactNode; children: ReactNode; collapsed: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (collapsed ? <div aria-hidden="true" className="mx-auto my-1 h-px w-6 bg-border" /> : <div className="px-2.5 pt-2 pb-1 text-xs font-medium text-fg-subtle">{label}</div>)}
      <ul className="flex flex-col gap-0.5">{children}</ul>
    </div>
  );
}

/**
 * The navigation, grouped. Only what this person can use is shown: the shop
 * group needs a membership, and its staff link needs members.read (the API
 * and each page check again). Used in the desktop sidebar and the mobile drawer.
 */
export function SidebarNav({
  t,
  shops,
  signedIn,
  adminRole = null,
  collapsed = false,
  onNavigate,
}: {
  t: Messages["shell"];
  shops: NavShop[];
  signedIn: boolean;
  /** From the API (GET /v1/admin/me); only decides which links show. */
  adminRole?: AdminRole | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "/";
  const shop = activeShop(pathname, shops);
  const shopping: Item[] = [
    { key: "search", href: "/search", icon: "search", match: "prefix", hint: "search" },
    { key: "garage", href: "/garage", icon: "garage", match: "prefix", hint: "garage" },
    { key: "cart", href: "/cart", icon: "cart", match: "prefix", hint: "cart" },
    { key: "orders", href: "/orders", icon: "orders", match: "prefix", hint: "orders" },
  ];
  const shopItems: Item[] = shop
    ? [
        { key: "overview", href: `/shop/${shop.id}`, icon: "overview", match: "exact", hint: "overview" },
        { key: "offers", href: `/shop/${shop.id}/offers`, icon: "offers", match: "prefix", hint: "offers" },
        { key: "imports", href: `/shop/${shop.id}/imports`, icon: "imports", match: "prefix", hint: "imports" },
        ...(shop.permissions.includes("members.read") ? [{ key: "staff" as const, href: `/shop/${shop.id}/staff`, icon: "staff" as const, match: "prefix" as const, hint: "staff" as const }] : []),
      ]
    : [];
  const account: Item[] = [
    { key: "profile", href: "/account", icon: "profile", match: "exact", hint: "profile" },
    { key: "security", href: "/account/security", icon: "security", match: "prefix", hint: "security" },
    { key: "support", href: "/support", icon: "support", match: "prefix" },
  ];
  const link = (item: Item) => <NavLink key={item.href} item={item} t={t} collapsed={collapsed} onNavigate={onNavigate} pathname={pathname} />;

  return (
    <nav aria-label={t.navLabel} className="flex flex-col gap-4">
      {signedIn && <ul className="flex flex-col gap-0.5">{link({ key: "dashboard", href: "/home", icon: "home", match: "exact" })}</ul>}
      {adminRole && (
        <Group label={t.groups.admin} collapsed={collapsed}>
          {link({ key: "controlPlane", href: "/admin", icon: "controlPlane", match: "exact", hint: "controlPlane" })}
          {link({ key: "tickets", href: "/admin/tickets", icon: "tickets", match: "prefix" })}
          {adminRole === "super_admin" && link({ key: "admins", href: "/admin/admins", icon: "admins", match: "prefix" })}
        </Group>
      )}
      <Group label={t.groups.shopping} collapsed={collapsed}>
        {shopping.map(link)}
      </Group>
      {shop && (
        <Group
          collapsed={collapsed}
          label={
            shops.length > 1 && !collapsed ? (
              <DropdownMenu
                label={t.switchShop}
                align="start"
                trigger={({ ref, ...props }) => (
                  <button ref={ref} type="button" {...props} className="-mx-1 flex w-full items-center justify-between gap-2 rounded-md px-1 py-0.5 text-start hover:bg-surface-muted hover:text-fg">
                    <span className="truncate">
                      {t.groups.shop}: <span className="font-semibold text-fg">{shop.name}</span>
                    </span>
                    <ChevronsUpDown aria-hidden="true" className="size-3.5 shrink-0" />
                  </button>
                )}
              >
                {shops.map((s) => (
                  <DropdownItem key={s.id} href={`/shop/${s.id}`} checked={s.id === shop.id} icon={<Store className="size-4" />}>
                    {s.name}
                  </DropdownItem>
                ))}
              </DropdownMenu>
            ) : (
              <span className="flex items-center gap-1.5 truncate">
                <Boxes aria-hidden="true" className="size-3.5" />
                <span className="truncate font-semibold text-fg-muted">{shop.name}</span>
              </span>
            )
          }
        >
          {shopItems.map(link)}
        </Group>
      )}
      {signedIn && (
        <Group label={t.groups.account} collapsed={collapsed}>
          {account.map(link)}
        </Group>
      )}
    </nav>
  );
}

/** The desktop sidebar: brand, navigation, and the collapse control. Hidden on phones (the drawer takes over). */
export function Sidebar({ t, brand, shops, signedIn, adminRole = null }: { t: Messages["shell"]; brand: string; shops: NavShop[]; signedIn: boolean; adminRole?: AdminRole | null }) {
  const collapsed = useSidebarCollapsed();
  return (
    <aside className="app-sidebar sticky top-0 z-(--z-sidebar) hidden h-dvh shrink-0 flex-col border-e border-border bg-sidebar md:flex">
      <div className={cx("flex h-(--topbar-height) shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "px-5")}>
        {/* The logo leads to the person's home ("/" redirects signed-in visitors there too). */}
        <Link href={signedIn ? "/home" : "/"} className="flex items-center gap-2 text-lg font-bold text-brand">
          <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-md bg-brand text-sm font-bold text-brand-fg">
            {brand.slice(0, 1)}
          </span>
          <span className="sidebar-label">{brand}</span>
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav t={t} shops={shops} signedIn={signedIn} adminRole={adminRole} collapsed={collapsed} />
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <Tooltip content={collapsed ? t.expand : t.collapse} side="end">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!collapsed)}
            aria-label={collapsed ? t.expand : t.collapse}
            aria-expanded={!collapsed}
            className={cx("flex min-h-10 w-full items-center gap-3 rounded-md px-2.5 text-sm text-fg-muted hover:bg-surface-muted hover:text-fg", collapsed && "justify-center px-0")}
          >
            {collapsed ? <PanelLeftOpen aria-hidden="true" className="flip-rtl size-4.5" /> : <PanelLeftClose aria-hidden="true" className="flip-rtl size-4.5" />}
            <span className="sidebar-label">{t.collapse}</span>
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}
