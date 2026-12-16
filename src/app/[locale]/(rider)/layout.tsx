import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandMark } from "@/components/brand/BrandMark";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { RiderTabs } from "@/components/rider/RiderTabs";
import { FollowSystemTheme } from "@/components/shell/ThemeMenu";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The rider app (F11): its own frame, made for a phone held in one hand
 * outdoors. The dark bar and tabs are the shell's colours, so it reads as
 * Dawarly; the page between them does one thing at a time.
 */
export default async function RiderLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const r = t.riderApp;
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <FollowSystemTheme />
      <header className="sticky top-0 z-30 bg-shell text-shell-fg">
        <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-3">
          <Link href="/rider" className="flex items-center gap-2 rounded-md p-1 focus-visible:outline-2 focus-visible:outline-focus">
            <BrandMark tone="shell" height="h-7" />
            <span className="font-display text-lg font-bold">
              <span className="sr-only">{t.common.brand} </span>
              {r.name}
            </span>
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} tone="inverse" />
            <Link
              href="/home"
              aria-label={r.nav.leave}
              title={r.nav.leave}
              className="inline-flex size-12 items-center justify-center rounded-md text-shell-muted hover:bg-shell-hover hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-focus"
            >
              <LogOut aria-hidden="true" className="size-5 rtl:-scale-x-100" />
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-5 pb-24 text-lg">
        {children}
      </main>
      <RiderTabs labels={{ work: r.nav.work, wallet: r.nav.wallet }} nav={r.name} />
    </div>
  );
}
