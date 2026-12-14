"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { otherLocale, switchLocaleInPathname, type Locale } from "@/lib/i18n/config";
import { cx } from "@/lib/cx";

/**
 * Links to the same page in the other language. A plain link, so it works
 * without JavaScript; proxy.ts remembers the choice in a cookie.
 */
export function LanguageSwitch({
  locale,
  label,
  switchLabel,
  className,
}: {
  locale: Locale;
  /** The other language's name, written in that language. */
  label: string;
  /** Accessible description, written in the other language. */
  switchLabel: string;
  className?: string;
}) {
  const pathname = usePathname() ?? `/${locale}`;
  const target = otherLocale(locale);

  return (
    <Link
      href={switchLocaleInPathname(pathname, target)}
      hrefLang={target}
      lang={target}
      aria-label={switchLabel}
      prefetch={false}
      className={cx(
        "inline-flex min-h-11 items-center rounded-md px-3 font-medium text-brand hover:bg-surface-muted",
        className,
      )}
    >
      {label}
    </Link>
  );
}
