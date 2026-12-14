# F2: Arabic/English and RTL

**Status:** Implemented (2026-12-14) · **Repo:** Frontend · **Depends on:** F1

## Summary

Every page exists in Arabic (default, RTL) and English (LTR), with the locale in the URL.

## Documentation

- **Routing.** All pages live under `src/app/[locale]/` (`ar`, `en`). `src/proxy.ts` redirects any path without a locale (keeping the rest of the path and the query) using, in order: the `dawarly_locale` cookie, `Accept-Language` (q-values honoured, `ar-EG` → `ar`), then Arabic. On a locale path it saves the locale in the cookie (1 year, `SameSite=Lax`, `Secure` on https). A tampered cookie value is ignored. Proxy skips `_next`, `api` and any path with a file extension.
- **Layout.** `src/app/[locale]/layout.tsx` is the root layout: `<html lang dir>` from the locale, both locales prerendered with `generateStaticParams`, per-locale title/description and `hreflang` alternates, and a skip-to-content link. An unknown first segment falls back to Arabic so even a stray 404 is styled.
- **404s.** `[locale]/[...rest]/page.tsx` calls `notFound()`, so unknown pages render `[locale]/not-found.tsx` in the right language (reads the locale with `next/root-params`).
- **Messages (decision: plain dictionaries, no library).** `src/lib/i18n/messages/ar.ts` is the source of truth; `en.ts` is typed `Messages`, so a missing or extra key fails type checking, and `i18n.test.ts` checks key parity, no empty strings and that Arabic strings are Arabic. Loaded in Server Components with `getDictionary(locale)`; Client Components receive strings as props, so dictionaries never ship to the browser. Revisit (next-intl) only if plurals/ICU become common. TypeScript modules instead of the planned JSON files, to get the type check.
- **API errors.** `errorMessage(messages, error)` maps `ApiError.code` to a translated message, with a fallback.
- **Language switch.** `src/components/i18n/LanguageSwitch.tsx`: a plain link to the same path in the other language (`hrefLang`, `lang`, accessible label in the target language); works without JavaScript.
- **Formatting.** `src/lib/format.ts` (from F1) now takes `Locale` from `src/lib/i18n/config.ts`. `ConditionBadge` takes its label from the dictionary.

## Plan

1. ~~Read the i18n, Proxy, not-found and root-params docs in `node_modules/next/dist/docs/`.~~
2. ~~Decide: plain typed dictionaries.~~
3. ~~`proxy.ts`, `[locale]` segment, message files, 404s, language switch.~~
4. ~~Unit tests (config, proxy, switch, key parity) and Playwright tests.~~

## Acceptance criteria

- [x] Both locales render every page with correct `dir`. Evidence: `e2e/i18n.spec.ts`, `e2e/foundation.spec.ts` (axe on `/ar`, `/en`, `/ar/dev/ui`).
- [x] Message files have identical keys. Evidence: `Messages` type on `en.ts`; `src/lib/i18n/i18n.test.ts`.
- [x] Language choice persists across visits. Evidence: `e2e/i18n.spec.ts` "the language switch keeps the page and is remembered"; `src/proxy.test.ts`.

## Tests

- Unit: `src/lib/i18n/i18n.test.ts`, `src/proxy.test.ts`, `src/components/i18n/LanguageSwitch.test.tsx` (73 unit tests in total).
- Playwright: `e2e/i18n.spec.ts` (redirects by default/`Accept-Language`/cookie, switch, metadata and hreflang, localized 404s, skip link), 30 passed on desktop and phone.

## Open questions

- Western or Arabic-Indic digits in Arabic (Western for now).
