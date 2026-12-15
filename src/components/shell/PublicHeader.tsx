import { LayoutGrid, Search, Store } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { ButtonLink } from "@/components/ui";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import { getCategories } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn } from "@/lib/vehicles/names";
import { ActiveVehicle } from "./ActiveVehicle";
import { PublicMenu } from "./PublicMenu";
import { ThemeMenu, ThemePicker } from "./ThemeMenu";
import { UserMenu } from "./UserMenu";

type Links = Array<{ href: string; label: string }>;

const container = "mx-auto w-full max-w-(--container-wide) px-4 md:px-8";

async function Account({ t }: { t: Messages }) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <ButtonLink href="/login" size="sm">
        {t.shell.user.signIn}
      </ButtonLink>
    );
  }
  const shops = (await getMyOrganizations()).map((o) => ({ id: o.id, name: o.name, role: o.role, permissions: o.permissions, verificationStatus: o.verificationStatus }));
  return <UserMenu t={t.shell} roles={t.auth.roles} user={{ displayName: user.displayName, phone: user.phone }} shops={shops} />;
}

/** The search form: a pill with the submit button inside (GET /search, works without JavaScript). */
function SearchForm({ t, id, className }: { t: Messages; id: string; className?: string }) {
  return (
    <form action="/search" method="get" role="search" className={className}>
      <label htmlFor={id} className="sr-only">
        {t.landing.home.searchLabel}
      </label>
      <div className="flex h-11 items-center rounded-md border border-border bg-surface-subtle p-1 ps-3 transition-colors focus-within:border-brand focus-within:bg-surface">
        <Search aria-hidden="true" className="size-4.5 shrink-0 text-fg-subtle" />
        <input
          id={id}
          name="q"
          type="search"
          required
          maxLength={100}
          placeholder={t.landing.home.searchPlaceholder}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-none"
        />
        <button type="submit" className="btn-primary h-full shrink-0 rounded-sm bg-brand px-4 text-sm font-medium text-brand-fg transition-colors hover:bg-brand-hover">
          {t.landing.home.searchSubmit}
        </button>
      </div>
    </form>
  );
}

/** The category bar under the header (live catalog data; nothing when the API cannot answer). */
async function CategoryBar({ locale, t, links }: { locale: Locale; t: Messages; links: Links }) {
  const categories = await getCategories().catch(() => []);
  const item = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg";
  return (
    <div className={`${container} flex h-12 items-center gap-1`}>
      <Link href="/search" className={`${item} text-fg`}>
        <LayoutGrid aria-hidden="true" className="size-4" />
        {t.landing.market.allParts}
      </Link>
      <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-border" />
      <ul className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
        {categories.slice(0, 8).map((category) => (
          <li key={category.id}>
            <Link href={searchHref({ q: "", categoryId: category.id, page: 1 })} className={item}>
              {nameIn(locale, category)}
            </Link>
          </li>
        ))}
      </ul>
      {links.length > 0 && (
        <ul className="hidden shrink-0 items-center gap-1 xl:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className={item}>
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
 * The storefront header for public pages (the landing): logo, the search, and
 * the account; on wide screens a second row with the categories. Phones get
 * one row (menu, logo, search, language, sign in) and the rest in the menu.
 */
export function PublicHeader({ locale, t, links = [] }: { locale: Locale; t: Messages; links?: Links }) {
  const language = <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />;
  return (
    <header className="sticky top-0 z-(--z-topbar) border-b border-border bg-surface">
      <div className={`${container} flex h-16 items-center gap-2 md:gap-4`}>
        <PublicMenu openLabel={t.shell.openMenu} title={t.shell.menuTitle} closeLabel={t.common.close}>
          <SearchForm t={t} id="menu-q" />
          {links.length > 0 && (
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
          )}
          <ThemePicker t={t.shell.theme} legend={t.shell.theme.label} compact />
        </PublicMenu>
        <Link href="/" aria-label={t.common.brand} className="flex shrink-0 items-center gap-2 rounded-md font-display text-xl font-bold tracking-tight text-fg italic">
          <BrandMark tone="auto" className="h-9" />
          <span aria-hidden="true" className="hidden sm:inline">
            {t.common.brand}
          </span>
        </Link>
        <SearchForm t={t} id="header-q" className="hidden max-w-2xl flex-1 md:block" />
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <Link href="/search" aria-label={t.search.navLabel} className="inline-flex size-11 items-center justify-center rounded-md text-fg hover:bg-surface-muted md:hidden">
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <a href="#shops" className="hidden h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-fg hover:bg-surface-muted lg:inline-flex">
            <Store aria-hidden="true" className="size-4" />
            {t.landing.market.sellTitle}
          </a>
          <Suspense fallback={null}>
            <ActiveVehicle locale={locale} t={t} />
          </Suspense>
          <span className="hidden md:inline-flex">
            <ThemeMenu t={t.shell.theme} />
          </span>
          {language}
          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border md:block" />
          <Suspense fallback={<span className="inline-block h-10 w-20" />}>
            <Account t={t} />
          </Suspense>
        </div>
      </div>
      <nav aria-label={t.landing.market.categoriesTitle} className="hidden border-t border-border lg:block">
        <Suspense fallback={<div className="h-12" />}>
          <CategoryBar locale={locale} t={t} links={links} />
        </Suspense>
      </nav>
    </header>
  );
}
