import type { Locale } from "@/lib/i18n/config";
import type { GarageVehicle } from "./schemas";

/** The name in the page's language. */
export function nameIn(locale: Locale, item: { nameEn: string; nameAr: string }): string {
  return locale === "ar" ? item.nameAr : item.nameEn;
}

/**
 * Folds text for matching: case, Arabic diacritics and the common spelling
 * variants (أ/إ/آ → ا, ة → ه, ى → ي), and Arabic-Indic digits.
 */
export function foldForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .trim();
}

/** Items whose Arabic or English name contains the query, in both languages. */
export function filterByName<T extends { nameEn: string; nameAr: string }>(items: readonly T[], query: string): T[] {
  const q = foldForSearch(query);
  if (!q) return [...items];
  return items.filter((item) => foldForSearch(item.nameEn).includes(q) || foldForSearch(item.nameAr).includes(q));
}

/** "Toyota Corolla 2016", in the page's language; the nickname, if any, comes first. */
export function vehicleTitle(locale: Locale, v: GarageVehicle): string {
  return `${nameIn(locale, v.make)} ${nameIn(locale, v.model)} ${v.year}`;
}

/** The years a buyer can pick for a generation (newest first); open-ended runs stop at next year. */
export function yearsOf(generation: { yearFrom: number; yearTo: number | null }, currentYear: number): number[] {
  const last = generation.yearTo ?? currentYear + 1;
  const years: number[] = [];
  for (let y = last; y >= generation.yearFrom; y--) years.push(y);
  return years;
}
