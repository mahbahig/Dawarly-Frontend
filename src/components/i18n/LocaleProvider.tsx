"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/**
 * The page's language for client components, set once in the root layout.
 * A context rather than useParams(): the language is a root parameter known
 * at build time, while useParams() also reads dynamic segments and would stop
 * pages from prerendering. URLs never carry the language (proxy.ts).
 */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}
