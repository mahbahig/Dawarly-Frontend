import Link from "next/link";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

/** Header for signed-in areas. Static: it reads no session, so it stays in the prerendered shell. */
export function AppHeader({ locale, t }: { locale: Locale; t: Messages }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-16 w-full max-w-(--container-max) items-center justify-between gap-4 px-4">
        <Link href={`/${locale}`} className="text-xl font-bold text-brand">
          {t.common.brand}
        </Link>
        <nav aria-label={t.auth.account} className="flex gap-1">
          <Link href={`/${locale}/account`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.auth.account}
          </Link>
          <Link href={`/${locale}/shop`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.auth.shopTitle}
          </Link>
        </nav>
        <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
      </div>
    </header>
  );
}
