import { Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { ButtonLink } from "@/components/ui";
import { getCurrentUser, getMyOrganizations } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ActiveVehicle } from "./ActiveVehicle";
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
        <Link href="/" className="me-2 flex items-center gap-2 text-lg font-bold text-brand">
          <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-md bg-brand text-sm font-bold text-brand-fg">
            {t.common.brand.slice(0, 1)}
          </span>
          {t.common.brand}
        </Link>
        <nav aria-label={t.shell.navLabel} className="hidden items-center gap-1 md:flex">
          <Link href="/search" className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-fg-muted hover:bg-surface-muted hover:text-fg">
            <Search aria-hidden="true" className="size-4" />
            {t.search.navLabel}
          </Link>
          {(links ?? [{ href: "/#shops", label: t.landing.nav.shops }]).map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium text-fg-muted hover:bg-surface-muted hover:text-fg">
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
