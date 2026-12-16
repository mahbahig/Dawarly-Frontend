import type { Locale } from "@/lib/i18n/config";

export type { Locale };

const INTL_LOCALE: Record<Locale, string> = {
  // Western digits (0-9) in both languages for now (ui-context: Numbers).
  ar: "ar-EG-u-nu-latn",
  en: "en-EG",
};

export const TIME_ZONE = "Africa/Cairo";

/**
 * Formats an amount the API sent in piastres (integer, 100 piastres = 1 EGP).
 * Display only: the UI never does money maths (architecture: Invariant 1).
 */
export function formatMoney(piastres: number, locale: Locale): string {
  if (!Number.isSafeInteger(piastres)) {
    throw new Error("Money amounts must be whole piastres.");
  }
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: piastres % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(piastres / 100);
}

/** A calendar day ("2026-12-01", no time) as a date, never shifted by time zones. */
export function formatDay(day: string, locale: Locale): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

export function formatDateTime(value: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(typeof value === "string" ? new Date(value) : value);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale]).format(value);
}

/** Fills `{name}` placeholders in a message. Unknown names become empty. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
