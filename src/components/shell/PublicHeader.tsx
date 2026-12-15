import { Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { ButtonLink } from "@/components/ui";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ActiveVehicle } from "./ActiveVehicle";
import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeMenu } from "./ThemeMenu";
import { UserMenu } from "./UserMenu";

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

/**
 * The storefront header for public pages (landing, search, parts): plain,
 * crawlable links; appearance and language; the account area streams in
 * (it needs the session) without blocking the static page.
 */
export function PublicHeader({ locale, t, links }: { locale: Locale; t: Messages; links?: Array<{ href: string; label: string }> }) {
  return (
    <header className="sticky top-0 z-(--z-topbar) border-b border-border bg-surface">
      <div className="mx-auto flex h-(--topbar-height) w-full max-w-(--container-wide) items-center gap-2 px-4 md:px-8">
        <Link href="/" aria-label={t.common.brand} className="me-1 flex shrink-0 items-center gap-2 rounded-md font-display text-xl font-extrabold tracking-tight text-fg italic sm:me-2">
          <BrandMark tone="auto" className="h-8" />
          {/* Phones: the mark alone, so the header's actions fit (the hero shows the full logo). */}
          <span aria-hidden="true" className="hidden sm:inline">
            {t.common.brand}
          </span>
        </Link>
        {/* The marketplace search, on every public page (GET /search: works without JavaScript). */}
        <form action="/search" method="get" role="search" className="mx-2 hidden max-w-xl flex-1 md:block">
          <label htmlFor="header-q" className="sr-only">
            {t.landing.home.searchLabel}
          </label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4.5 text-fg-subtle" />
            <input
              id="header-q"
              name="q"
              type="search"
              required
              maxLength={100}
              placeholder={t.landing.home.searchPlaceholder}
              className="h-11 w-full rounded-full border border-border bg-surface-subtle ps-10 pe-4 text-sm text-fg placeholder:text-fg-subtle focus-visible:border-brand focus-visible:bg-surface focus-visible:outline-none"
            />
          </div>
        </form>
        <nav aria-label={t.shell.navLabel} className="hidden items-center gap-1 xl:flex">
          {(links ?? [{ href: "/#shops", label: t.landing.nav.shops }]).map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-fg-muted hover:bg-surface-muted hover:text-fg">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <Suspense fallback={null}>
            <ActiveVehicle locale={locale} t={t} />
          </Suspense>
          <Link href="/search" aria-label={t.search.navLabel} className="inline-flex size-11 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted md:hidden">
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <ThemeMenu t={t.shell.theme} />
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} withIcon />
          <Suspense fallback={<span className="inline-block h-10 w-20" />}>
            <Account t={t} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
