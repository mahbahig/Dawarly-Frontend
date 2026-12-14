export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Arabic first (ui-context: Principles). */
export const DEFAULT_LOCALE: Locale = "ar";

/**
 * The visitor's saved language choice (set by the language switch). URLs are
 * the source of truth for search engines: Arabic pages live at clean URLs
 * (/search) and English pages under /en (/en/search). The cookie only sends a
 * visitor who chose English from a clean URL to its /en twin (proxy.ts).
 * A cookie, not localStorage, because the server decides before any script runs.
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

/**
 * The URL of a page in a language: Arabic at the clean path, English under
 * /en. "/cart" → "/cart" (ar) or "/en/cart" (en); "/" → "/" or "/en".
 * Paths that already carry a language prefix are returned unchanged.
 */
export function localePath(locale: Locale, path: string): string {
  if (!path.startsWith("/") || localeFromPathname(path.split(/[?#]/)[0])) return path;
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : path.startsWith("/?") || path.startsWith("/#") ? `/${locale}${path.slice(1)}` : `/${locale}${path}`;
}

/**
 * The link that switches language on the current page. English is its /en
 * URL. Arabic goes through /ar/…, where the proxy saves the choice and
 * redirects to the clean URL (so a saved English choice no longer sends the
 * visitor back to /en). Works without JavaScript.
 */
export function languageSwitchPath(pathname: string, target: Locale): string {
  const rest = stripLocale(pathname);
  return `/${target}${rest === "/" ? "" : rest}`;
}

/** The absolute URL of a page in a language (canonical links, hreflang, sitemap). */
export function absoluteUrl(locale: Locale, path: string, base: string = siteUrl()): string {
  return new URL(localePath(locale, path), base).toString();
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** hreflang tags: Arabic for Egypt, English, and Arabic as the default for everyone else. */
export const HREFLANG: Record<Locale, string> = { ar: "ar-EG", en: "en" };
