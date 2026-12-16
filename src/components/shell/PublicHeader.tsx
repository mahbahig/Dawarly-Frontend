import { Gauge, LayoutGrid, Search, ShoppingCart, Store } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { ButtonLink } from "@/components/ui";
import { getAdminStatus } from "@/lib/admin/server";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import { getCategories } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getCart } from "@/lib/orders/server";
import { nameIn } from "@/lib/vehicles/names";
import { ActiveVehicle } from "./ActiveVehicle";
import { NotificationsMenu } from "./NotificationsMenu";
import { PublicMenu } from "./PublicMenu";
import { FollowSystemTheme, ThemeMenu, ThemePicker } from "./ThemeMenu";
import { UserMenu } from "./UserMenu";

type Links = Array<{ href: string; label: string }>;

const container = "mx-auto w-full max-w-(--container-wide) px-4 md:px-8";
const iconButton = "relative inline-flex size-11 shrink-0 items-center justify-center rounded-md text-fg hover:bg-surface-muted";

/** How many items are in the cart (0 when it cannot be read: the header never fails a page). */
export async function cartCount(): Promise<number> {
  try {
    return (await getCart()).items.reduce((sum, item) => sum + item.quantity, 0);
  } catch {
    return 0;
  }
}

/** The cart with its count on a petrol tag. */
export function CartLink({ count, label, className = iconButton }: { count: number; label: string; className?: string }) {
  return (
    <Link href="/cart" aria-label={count > 0 ? `${label} (${count})` : label} className={className} data-testid="header-cart">
      <ShoppingCart aria-hidden="true" className="size-5" />
      {count > 0 && (
        <span aria-hidden="true" className="absolute -top-0.5 -end-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 font-display text-xs font-bold text-brand-fg tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

/** The header's end: signed out, language, theme and sign in; signed in, the workspace, notifications, cart and account. */
async function Actions({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await getCurrentUser();
  const language = <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />;
  if (!user) {
    return (
      <>
        <span className="hidden md:inline-flex">
          <ThemeMenu t={t.shell.theme} />
        </span>
        {language}
        {/* On phones, sign in is the last tab of the bottom bar. */}
        <ButtonLink href="/login" size="sm" className="ms-1 max-sm:hidden">
          {t.shell.user.signIn}
        </ButtonLink>
      </>
    );
  }
  const [orgs, admin, count] = await Promise.all([getMyOrganizations(), getAdminStatus(), cartCount()]);
  const shops = orgs.map((o) => ({ id: o.id, name: o.name, role: o.role, permissions: o.permissions, verificationStatus: o.verificationStatus }));
  const workspace = "hidden h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium whitespace-nowrap text-fg hover:border-border-strong hover:bg-surface-muted lg:inline-flex";
  return (
    <>
      <FollowSystemTheme />
      {admin && (
        <Link href="/admin" className={workspace}>
          <Gauge aria-hidden="true" className="size-4" />
          {t.shell.nav.controlPlane}
        </Link>
      )}
      {shops.length > 0 && (
        <Link href={shops.length === 1 ? `/shop/${shops[0].id}` : "/shop"} className={workspace}>
          <Store aria-hidden="true" className="size-4" />
          {shops.length === 1 ? shops[0].name : t.shell.nav.shops}
        </Link>
      )}
      <NotificationsMenu locale={locale} t={t.shell.notifications} />
      <span className="hidden md:inline-flex">
        <CartLink count={count} label={t.shell.nav.cart} />
      </span>
      <UserMenu t={t.shell} roles={t.auth.roles} user={{ displayName: user.displayName, phone: user.phone }} shops={shops} adminRole={admin?.role ?? null} />
    </>
  );
}

/** The search: one field and a petrol Search button (GET /search, works without JavaScript). */
function SearchForm({ t, id, className }: { t: Messages; id: string; className?: string }) {
  return (
    <form action="/search" method="get" role="search" className={className}>
      <label htmlFor={id} className="sr-only">
        {t.landing.home.searchLabel}
      </label>
      <div className="flex h-11 items-center rounded-md border border-border-control bg-surface p-1 ps-3 transition-colors focus-within:border-fg focus-within:ring-2 focus-within:ring-brand">
        <Search aria-hidden="true" className="size-4.5 shrink-0 text-fg-subtle" />
        <input
          id={id}
          name="q"
          type="search"
          required
          maxLength={100}
          placeholder={t.landing.home.searchPlaceholder}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-base text-fg placeholder:text-fg-subtle focus-visible:outline-none"
        />
        <button type="submit" className="h-full shrink-0 rounded-sm bg-brand px-4 font-display text-sm font-semibold text-brand-fg transition-colors hover:bg-brand-hover active:bg-brand-active">
          {t.landing.home.searchSubmit}
        </button>
      </div>
    </form>
  );
}

/** The category row: the vehicle results are fitted to, then the catalog's top categories (live; nothing when the API cannot answer). */
async function CategoryBar({ locale, t, links }: { locale: Locale; t: Messages; links: Links }) {
  const categories = await getCategories().catch(() => []);
  return (
    <div className={`${container} flex items-center gap-5 overflow-x-auto [scrollbar-width:none]`}>
      <Suspense fallback={null}>
        <ActiveVehicle locale={locale} t={t} />
      </Suspense>
      <Link href="/search" className="store-cat text-fg">
        <LayoutGrid aria-hidden="true" className="size-4" />
        {t.landing.market.allParts}
      </Link>
      <ul className="flex items-center gap-5">
        {categories.slice(0, 9).map((category) => (
          <li key={category.id}>
            <Link href={searchHref({ q: "", categoryId: category.id, page: 1 })} className="store-cat">
              {nameIn(locale, category)}
            </Link>
          </li>
        ))}
      </ul>
      {links.length > 0 && (
        <ul className="ms-auto hidden shrink-0 items-center gap-5 xl:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="store-cat">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The landing page's header: the logo, the search, and the account; a
 * second row with the vehicle and the categories. Phones get the search on
 * its own row and the bottom tab bar. App pages use the sidebar (AppShell).
 * `links` are in-page anchors.
 */
export function PublicHeader({ locale, t, links = [] }: { locale: Locale; t: Messages; links?: Links }) {
  return (
    <header className="sticky top-0 z-(--z-topbar) border-b border-border bg-surface">
      <div className={`${container} flex h-(--topbar-height) items-center gap-3 md:gap-6`}>
        {links.length > 0 && (
          <PublicMenu openLabel={t.shell.openMenu} title={t.shell.menuTitle} closeLabel={t.common.close}>
            <nav aria-label={t.shell.navLabel}>
              <ul className="flex flex-col">
                {[{ href: "/search", label: t.landing.market.allParts }, ...links].map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="flex min-h-12 items-center rounded-md px-3 font-medium text-fg hover:bg-surface-muted">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <ThemePicker t={t.shell.theme} legend={t.shell.theme.label} compact />
          </PublicMenu>
        )}
        <Link href="/" className="flex shrink-0 items-center rounded-md">
          <Logo />
        </Link>
        <div className="hidden max-w-(--search-max-width) flex-1 md:block">
          <SearchForm t={t} id="header-q" />
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <Suspense fallback={<span className="inline-block h-10 w-24" />}>
            <Actions locale={locale} t={t} />
          </Suspense>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchForm t={t} id="header-q-phone" />
      </div>
      <nav aria-label={t.landing.market.categoriesTitle} className="border-t border-border">
        <Suspense fallback={<div className="h-(--storebar-height)" />}>
          <CategoryBar locale={locale} t={t} links={links} />
        </Suspense>
      </nav>
    </header>
  );
}
