export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Arabic first (ui-context: Principles). */
export const DEFAULT_LOCALE: Locale = "ar";

/** Remembers the visitor's last language; set by proxy.ts. Not sensitive. */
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

/** Swaps (or adds) the locale prefix of a pathname, keeping the rest. */
export function switchLocaleInPathname(pathname: string, target: Locale): string {
  const current = localeFromPathname(pathname);
  const rest = current ? pathname.slice(current.length + 1) : pathname;
  const tail = rest === "/" ? "" : rest;
  return `/${target}${tail}`;
}
