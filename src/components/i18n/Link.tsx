"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { DEFAULT_LOCALE, localePath, type Locale } from "@/lib/i18n/config";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/**
 * Set once in the root layout. A context rather than useParams(): the
 * language is a root parameter known at build time, while useParams() also
 * reads dynamic segments and would stop pages from prerendering.
 */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The language of the page being shown. */
export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/**
 * next/link that keeps the visitor in their language: "/cart" stays "/cart"
 * on Arabic pages and becomes "/en/cart" on English ones (proxy.ts). Use it
 * for every internal link; external and already-prefixed links pass through.
 */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const target = typeof href === "string" ? localePath(locale, href) : href;
  return <NextLink href={target} {...rest} />;
}

/** useRouter with the same rule for push and replace. */
export function useLocaleRouter() {
  const router = useRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        options ? router.push(localePath(locale, href), options) : router.push(localePath(locale, href)),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        options ? router.replace(localePath(locale, href), options) : router.replace(localePath(locale, href)),
    }),
    [router, locale],
  );
}
