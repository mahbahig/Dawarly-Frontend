"use client";

import { Languages } from "lucide-react";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, otherLocale, type Locale } from "@/lib/i18n/config";
import { cx } from "@/lib/cx";

interface SwitchProps {
  locale: Locale;
  /** The other language's name, written in that language. */
  label: string;
  /** Accessible description, written in the other language. */
  switchLabel: string;
  className?: string;
  /** "inverse" on dark brand surfaces; "icon" adds a languages icon (app header). */
  tone?: "default" | "inverse";
  withIcon?: boolean;
}

/** Saves the language choice (the server reads it on every request; see proxy.ts). */
export function saveLocale(locale: Locale): void {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax${secure}`;
}

/**
 * Shows the same page in the other language. The URL never changes: the
 * choice is saved in the language cookie and the page is loaded again, so
 * the server renders every text, `lang` and `dir` in the new language (no
 * flash of the old one). The address, query and scroll position stay.
 */
export function LanguageSwitch({ locale, label, switchLabel, className, tone = "default", withIcon = false }: SwitchProps) {
  const target = otherLocale(locale);
  return (
    <button
      type="button"
      lang={target}
      aria-label={switchLabel}
      data-testid="language-switch"
      onClick={() => {
        saveLocale(target);
        window.location.reload();
      }}
      className={cx(
        "inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
        tone === "inverse" ? "text-white hover:bg-white/10" : "text-fg-muted hover:bg-surface-muted hover:text-fg",
        className,
      )}
    >
      {withIcon && <Languages aria-hidden="true" className="size-4" />}
      {label}
    </button>
  );
}

/** Same as LanguageSwitch (kept for server-rendered headers that used a link before). */
export const LanguageLink = LanguageSwitch;
