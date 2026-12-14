import type { Locale } from "@/lib/i18n/config";

/** Common searches offered by the search box (a draft; replace with real popular searches later). */
export const SEARCH_SUGGESTIONS: Record<Locale, readonly string[]> = {
  ar: ["فلتر زيت", "فلتر هواء", "تيل فرامل", "طنابير", "بوجيهات", "مساعدين", "بطارية", "دينامو", "مارش", "طقم دبرياج", "رادياتير", "طرمبة مية", "فانوس", "مساحات", "كاوتش", "جنزير وتروس"],
  en: ["Oil filter", "Air filter", "Brake pads", "Brake discs", "Spark plugs", "Shock absorbers", "Battery", "Alternator", "Starter", "Clutch kit", "Radiator", "Water pump", "Headlight", "Wiper blades", "Tyres", "Chain and sprockets"],
};
