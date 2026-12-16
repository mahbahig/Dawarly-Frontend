"use client";

import {
  Banknote,
  ClipboardList,
  History,
  UserPlus,
  Bike,
  Boxes,
  Building2,
  Car,
  ChevronsUpDown,
  FileDown,
  FileSpreadsheet,
  Gauge,
  House,
  Inbox,
  LifeBuoy,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tags,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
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
  shopOrders: ClipboardList,
  disputes: Scale,
  adminShops: Building2,
  riders: Bike,
  deliveries: Truck,
  money: Banknote,
  leads: UserPlus,
  audit: History,
  shopDisputes: Scale,
  offers: Tags,
  imports: FileSpreadsheet,
  exports: FileDown,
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
    <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} aria-label={collapsed ? t.nav[item.key] : undefined} className="shell-nav-item">
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="sidebar-label min-w-0 truncate">{t.nav[item.key]}</span>
    </Link>
  );
  // Collapsed: the label moves into a tooltip; expanded: the hint explains the destination.
  const tip = collapsed ? t.nav[item.key] : item.hint ? t.hints[item.hint] : null;
  return (
    <li>
      {tip ? (
        <Tooltip content={tip} side="end" delay={collapsed ? 150 : 700} block>
          {link}
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

function Group({ label, children }: { label?: ReactNode; children: ReactNode }) {
  return (
    <div className="shell-group">
      {label && <div className="shell-section-label">{label}</div>}
      <ul className="grid gap-1">{children}</ul>
    </div>
  );
}

/**
 * The navigation, grouped. Only what this person can use is shown: the shop
 * group needs a membership, its orders link orders.read and its staff link
 * members.read (the API and each page check again). Used in the desktop sidebar and the mobile drawer.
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
        ...(shop.permissions.includes("orders.read")
          ? [
              { key: "shopOrders" as const, href: `/shop/${shop.id}/orders`, icon: "shopOrders" as const, match: "prefix" as const, hint: "shopOrders" as const },
              { key: "shopDisputes" as const, href: `/shop/${shop.id}/disputes`, icon: "shopDisputes" as const, match: "prefix" as const, hint: "shopDisputes" as const },
            ]
          : []),
        { key: "offers", href: `/shop/${shop.id}/offers`, icon: "offers", match: "prefix", hint: "offers" },
        { key: "imports", href: `/shop/${shop.id}/imports`, icon: "imports", match: "prefix", hint: "imports" },
        ...(shop.permissions.includes("exports.run") ? [{ key: "exports" as const, href: `/shop/${shop.id}/exports`, icon: "exports" as const, match: "prefix" as const, hint: "exports" as const }] : []),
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
    <nav aria-label={t.navLabel} className="shell-nav">
      {signedIn && <ul className="shell-group grid gap-1">{link({ key: "dashboard", href: "/home", icon: "home", match: "exact" })}</ul>}
      {adminRole && (
        <Group label={t.groups.admin}>
          {link({ key: "controlPlane", href: "/admin", icon: "controlPlane", match: "exact", hint: "controlPlane" })}
          {link({ key: "adminShops", href: "/admin/shops", icon: "adminShops", match: "prefix", hint: "adminShops" })}
          {link({ key: "riders", href: "/admin/riders", icon: "riders", match: "prefix", hint: "riders" })}
          {link({ key: "deliveries", href: "/admin/deliveries", icon: "deliveries", match: "prefix", hint: "deliveries" })}
          {link({ key: "money", href: "/admin/money", icon: "money", match: "prefix", hint: "money" })}
          {link({ key: "tickets", href: "/admin/tickets", icon: "tickets", match: "prefix" })}
          {link({ key: "disputes", href: "/admin/disputes", icon: "disputes", match: "prefix", hint: "disputes" })}
          {link({ key: "leads", href: "/admin/leads", icon: "leads", match: "prefix", hint: "leads" })}
          {link({ key: "audit", href: "/admin/audit", icon: "audit", match: "prefix", hint: "audit" })}
          {adminRole === "super_admin" && link({ key: "admins", href: "/admin/admins", icon: "admins", match: "prefix" })}
        </Group>
      )}
      <Group label={t.groups.shopping}>
        {shopping.map(link)}
      </Group>
      {shop && (
        <Group
          label={
            shops.length > 1 && !collapsed ? (
              <DropdownMenu
                label={t.switchShop}
                align="start"
                trigger={({ ref, ...props }) => (
                  <button ref={ref} type="button" {...props} className="-ms-1 flex w-[calc(100%-20px)] items-center justify-between gap-2 rounded-sm px-1 py-0.5 text-start uppercase hover:bg-shell-hover hover:text-shell-fg">
                    <span className="truncate">
                      {t.groups.shop}: <span className="text-shell-fg normal-case">{shop.name}</span>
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
                <span className="truncate normal-case">{shop.name}</span>
              </span>
            )
          }
        >
          {shopItems.map(link)}
        </Group>
      )}
      {signedIn && (
        <Group label={t.groups.account}>
          {account.map(link)}
        </Group>
      )}
    </nav>
  );
}

export interface SidebarProps {
  t: Messages["shell"];
  brand: string;
  shops: NavShop[];
  signedIn: boolean;
  adminRole?: AdminRole | null;
  /** The footer card (nShare's storage card): the buyer's vehicle, the shop, or the admin's role. */
  context?: ReactNode;
  /** The profile button that opens the account menu. */
  profile?: ReactNode;
}

/** The brand mark: a rounded tile with the first letter (Dawarly has no separate logo file yet). */
/**
 * The sidebar's contents (nShare): logo and tagline, navigation, then the
 * context card and the profile button. Used by the desktop sidebar and the
 * phone drawer.
 */
export function SidebarBody({ t, brand, shops, signedIn, adminRole = null, context, profile, collapsed = false, onNavigate, toggle }: SidebarProps & { collapsed?: boolean; onNavigate?: () => void; toggle?: ReactNode }) {
  return (
    <div className="shell-frame flex h-full flex-col">
      {collapsed ? (
        // Rail (nShare): the mark centred at the top, the toggle centred under it.
        <div className="flex shrink-0 flex-col items-center gap-3 pt-7 pb-4">
          <Link href={signedIn ? "/dashboard" : "/"} onClick={onNavigate} aria-label={brand} className="rounded-md">
            <BrandMark />
          </Link>
          {toggle}
        </div>
      ) : (
        // Expanded (nShare): the logo row level with the round toggle at the reading end, the tagline under the logo.
        <div className="flex shrink-0 items-start justify-between gap-3 ps-6 pe-4 pt-8 pb-5">
          <div className="flex min-w-0 flex-col gap-1.5">
            {/* The logo leads to the person's home ("/" redirects signed-in visitors there too). */}
            <Link href={signedIn ? "/dashboard" : "/"} onClick={onNavigate} className="flex h-10 items-center gap-2 rounded-md font-display text-2xl font-extrabold tracking-tight text-shell-fg italic">
              <BrandMark />
              <span className="truncate">{brand}</span>
            </Link>
            <span className="text-[10px] leading-3 font-semibold tracking-[0.24em] text-shell-muted uppercase">{t.tagline}</span>
          </div>
          {toggle}
        </div>
      )}
      {/* The scrollbar sits on the sidebar's outer edge in both languages (nShare), away from the active tab's side. */}
      <div className="shell-scroll min-h-0 flex-1 overflow-y-auto py-4">
        <div>
          <SidebarNav t={t} shops={shops} signedIn={signedIn} adminRole={adminRole} collapsed={collapsed} onNavigate={onNavigate} />
        </div>
      </div>
      {(context || profile) && (
        <div className={cx("shrink-0", collapsed ? "px-2 pb-5" : "px-5 pb-6")}>
          {context && <div className={cx("mb-3", collapsed && "sidebar-label")}>{context}</div>}
          {profile && <div className="border-t border-shell-divider pt-4">{profile}</div>}
        </div>
      )}
    </div>
  );
}

/** The desktop sidebar: nShare's dark frame, 280px or an 80px rail. Hidden on phones (the drawer takes over). */
export function Sidebar(props: SidebarProps) {
  const { t } = props;
  const collapsed = useSidebarCollapsed();
  const toggle = (
    <Tooltip content={collapsed ? t.expand : t.collapse} side="end">
      <button
        type="button"
        onClick={() => setSidebarCollapsed(!collapsed)}
        aria-label={collapsed ? t.expand : t.collapse}
        aria-expanded={!collapsed}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-shell-fg hover:bg-shell-hover focus-visible:outline-accent-bright"
      >
        {collapsed ? <PanelLeftOpen aria-hidden="true" className="flip-rtl size-5" /> : <PanelLeftClose aria-hidden="true" className="flip-rtl size-5" />}
      </button>
    </Tooltip>
  );
  return (
    <aside className="app-sidebar sticky top-0 z-(--z-sidebar) hidden h-dvh shrink-0 md:block">
      <SidebarBody {...props} collapsed={collapsed} toggle={toggle} />
    </aside>
  );
}
