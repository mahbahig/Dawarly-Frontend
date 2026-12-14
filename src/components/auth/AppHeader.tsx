import Link from "next/link";
import { Suspense } from "react";
import { LanguageLink, LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { vehicleTitle } from "@/lib/vehicles/names";
import { getGarage } from "@/lib/vehicles/server";

/** The active vehicle, under the header; it streams in because it needs the session. */
async function ActiveVehicleBar({ locale, t }: { locale: Locale; t: Messages }) {
  const active = (await getGarage()).find((v) => v.isActive);
  return (
    <div className="border-t border-border bg-surface-muted">
      <div className="mx-auto flex min-h-10 w-full max-w-(--container-max) items-center gap-2 px-4 text-sm">
        <span className="text-fg-muted">{t.garage.active}:</span>
        <Link href={`/${locale}/garage`} className="font-medium text-brand underline-offset-2 hover:underline" data-testid="active-vehicle">
          {active ? (active.nickname ?? vehicleTitle(locale, active)) : t.garage.noActive}
        </Link>
      </div>
    </div>
  );
}

/** Header for signed-in areas. The links are static; the active vehicle streams in. */
export function AppHeader({ locale, t }: { locale: Locale; t: Messages }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-16 w-full max-w-(--container-max) flex-wrap items-center justify-between gap-x-4 px-4">
        <Link href={`/${locale}`} className="text-xl font-bold text-brand">
          {t.common.brand}
        </Link>
        {/* On phones the links take their own row under the brand and language switch. */}
        <nav aria-label={t.auth.account} className="order-last -mx-3 flex w-full flex-wrap gap-x-1 md:order-none md:mx-0 md:w-auto">
          <Link href={`/${locale}/search`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.search.navLabel}
          </Link>
          <Link href={`/${locale}/garage`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.garage.navLabel}
          </Link>
          <Link href={`/${locale}/account`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.auth.account}
          </Link>
          <Link href={`/${locale}/shop`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.auth.shopTitle}
          </Link>
        </nav>
        <Suspense fallback={<LanguageLink locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />}>
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <ActiveVehicleBar locale={locale} t={t} />
      </Suspense>
    </header>
  );
}
