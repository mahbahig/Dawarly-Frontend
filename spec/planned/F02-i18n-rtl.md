# F2: Arabic/English and RTL

**Status:** Planned · **Repo:** Frontend · **Depends on:** F1

## Summary

Every page exists in Arabic (default, RTL) and English (LTR), with the locale in the URL.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Routes live under `/[locale]` with `ar` and `en`; `/` redirects by cookie, then `Accept-Language`, then `ar`.
- `<html lang dir>` set from the locale in the root layout.
- Language switch keeps the current page.
- Messages in `messages/ar.json` and `messages/en.json`; a missing key fails the build or tests.
- Money, numbers and dates formatted with `Intl` for `ar-EG` and `en-EG`, Cairo time zone.

## Plan

1. Read `node_modules/next/dist/docs/app/guides/internationalization.md` and the Proxy docs.
2. Choose the i18n library (next-intl or plain dictionaries) and record the decision.
3. Add `proxy.ts`, `[locale]` segment, message files, formatters.
4. Add a test that both message files have the same keys.

## Acceptance criteria

- [ ] Both locales render every page with correct `dir`.
- [ ] Message files have identical keys.
- [ ] Language choice persists across visits.

## Tests

- Unit: formatters, key parity.
- Playwright: redirect rules, switch, screenshots in both locales.

## Open questions

- None yet.
