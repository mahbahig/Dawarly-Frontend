"use client";

import { usePathname } from "next/navigation";
import { languageSwitchPath, otherLocale, type Locale } from "@/lib/i18n/config";
import { cx } from "@/lib/cx";

/**
 * Shows the same page in the other language. Links to "/en/<page>": proxy.ts
 * saves the choice in the language cookie and redirects to the clean URL.
 * A plain <a>, not next/link: a full page load is needed so <html lang dir>
 * and every server-rendered text change, and it works without JavaScript.
 */
interface SwitchProps {
  locale: Locale;
  /** The other language's name, written in that language. */
  label: string;
  /** Accessible description, written in the other language. */
  switchLabel: string;
  className?: string;
}

export function LanguageSwitch(props: SwitchProps) {
  const pathname = usePathname() ?? "/";
  return <LanguageLink {...props} href={languageSwitchPath(pathname, otherLocale(props.locale))} />;
}

/**
 * The link itself, without reading the path. On dynamic routes the path is
 * request data, so the switch streams in and this link to the other
 * language's home page shows until then (Cache Components).
 */
export function LanguageLink({ locale, label, switchLabel, className, href }: SwitchProps & { href?: string }) {
  const target = otherLocale(locale);
  return (
    <a
      href={href ?? `/${target}`}
      hrefLang={target}
      lang={target}
      aria-label={switchLabel}
      className={cx(
        "inline-flex min-h-11 items-center rounded-md px-3 font-medium text-brand transition-colors duration-200 hover:bg-surface-muted",
        className,
      )}
    >
      {label}
    </a>
  );
}
