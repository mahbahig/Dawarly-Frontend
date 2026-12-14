export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Arabic first (ui-context: Principles). */
export const DEFAULT_LOCALE: Locale = "ar";

/**
 * The visitor's language. URLs never carry a language (one URL per page):
 * proxy.ts reads this cookie and serves the page in that language, Arabic when
 * there is no saved choice. Browser language is never used. A cookie, not
 * localStorage, because the server renders text, lang and dir before any
 * script runs. Not sensitive; long-lived; set by the language switch.
 */
export const LOCALE_COOKIE = "dawarly_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

/** Returns the locale prefix of a pathname, or null. "/en/parts" → "en". */
export function localeFromPathname(pathname: string): Locale | null {
  const first = pathname.split("/")[1];
  return isLocale(first) ? first : null;
}

/** Removes a locale prefix, if any: "/en/parts" → "/parts", "/en" → "/". */
export function stripLocale(pathname: string): string {
  const current = localeFromPathname(pathname);
  if (!current) return pathname || "/";
  return pathname.slice(current.length + 1) || "/";
}

export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** The absolute, language-independent URL of a page (canonical links, sitemap). */
export function absoluteUrl(path: string, base: string = siteUrl()): string {
  return new URL(path, base).toString();
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}
