import type { Page } from "@playwright/test";

/** The app under test (playwright.config.ts). */
export const BASE = "http://localhost:3100";

/**
 * Opens a page in English. URLs never carry a language: the choice is the
 * dawarly_locale cookie, as the language switch saves it.
 */
export async function gotoEn(page: Page, path: string) {
  await page.context().addCookies([{ name: "dawarly_locale", value: "en", url: BASE }]);
  return page.goto(path);
}

/** Opens a page in Arabic (the default; needed after an English page in the same browser). */
export async function gotoAr(page: Page, path: string) {
  await page.context().addCookies([{ name: "dawarly_locale", value: "ar", url: BASE }]);
  return page.goto(path);
}

/** Saves a language for a test's browser before it opens anything. */
export async function useLanguage(page: Page, locale: "ar" | "en") {
  await page.context().addCookies([{ name: "dawarly_locale", value: locale, url: BASE }]);
}
