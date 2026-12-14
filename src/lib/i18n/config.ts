export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Arabic first (ui-context: Principles). */
export const DEFAULT_LOCALE: Locale = "ar";

/**
 * The visitor's language. URLs carry no language: proxy.ts reads this cookie
 * (then Accept-Language, then Arabic) and serves the page in that language.
 * A cookie, not localStorage, because the server renders the page (text, lang
 * and dir) before any script runs. Not sensitive.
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

/**
 * Picks the best supported locale from an Accept-Language header, honouring
 * q-values. "ar-EG" matches "ar". Falls back to the default locale.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .slice(0, 20)
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const q = qParam ? Number(qParam.slice(2)) : 1;
      return { base: tag.trim().toLowerCase().split("-")[0], q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);

  const best = ranked.find((entry) => isLocale(entry.base));
  return best && isLocale(best.base) ? best.base : DEFAULT_LOCALE;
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
 * The link that switches language on the current page: "/en/parts/1". The
 * proxy saves the choice in the cookie and redirects to the clean URL, so it
 * works without JavaScript.
 */
export function languageSwitchPath(pathname: string, target: Locale): string {
  const rest = stripLocale(pathname);
  return `/${target}${rest === "/" ? "" : rest}`;
}
