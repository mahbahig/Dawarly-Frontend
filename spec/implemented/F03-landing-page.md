# F3: Landing page and sign-up forms

**Status:** Implemented (2026-12-14; copy is a draft for Mahmoud) · **Repo:** Frontend · **Depends on:** F2, Backend B5

## Summary

A fast, SEO-friendly landing page that explains Dawarly to buyers, shops and riders and collects shop and rider sign-ups before launch.

## Documentation

- **Route:** `/ar` and `/en` (`src/app/[locale]/(marketing)/page.tsx`), fully static (prerendered for both languages).
- **Sections** (`src/components/landing/sections.tsx`): header with in-page links and language switch; hero with an example offer card ("preview", not real data) and two calls to action; how it works for buyers (3 steps); for shops plus sign-up form (`#shops`); for riders plus sign-up form (`#riders`); Alexandria pilot; FAQ (native `<details>`); footer.
- **Forms** (`src/components/landing/LeadForm.tsx`, the only client component):
  - Shop: name, shop name, mobile, area, shop type (parts shop, repair shop, both), consent.
  - Rider: name, mobile, area, vehicle (motorcycle, car), consent.
  - Area is a list of Alexandria districts (`src/lib/leads/areas.ts`); the English name is sent so stored leads compare across languages.
  - Mobile numbers use the API's rules (`src/lib/phone.ts`), accept Arabic digits and spaces, and are sent as `+20…`.
  - Checked in the browser first (`src/lib/leads/leads.ts`); every problem is shown next to its field, linked with `aria-describedby`, with a summary alert, and the first bad field gets focus. Field errors from the API (`details[].path`) are shown the same way. Other errors (`RATE_LIMITED`, network, server) show the translated message from the `errors` dictionary, and the input is kept.
  - A hidden honeypot field (`website`) is passed to the API, which drops bot submissions.
  - Success replaces the form with a thank-you message that receives focus.
  - Calls `POST /v1/leads` (Backend spec B05).
- **SEO:** per-language title and description, canonical and `hreflang` links, Open Graph (`ar_EG` / `en_EG`), Twitter card, and JSON-LD (`Organization` plus `FAQPage`) through `src/components/seo/JsonLd.tsx`, which escapes `<`, `>`, `&` and line separators. It is the only file allowed to use `dangerouslySetInnerHTML` (conventions test). `NEXT_PUBLIC_SITE_URL` sets the absolute base for these links.
- **New UI primitives:** `Select`, `Checkbox`, `RadioGroup` in `src/components/ui`.

## Plan

1. ~~Content draft in both languages for Mahmoud to review.~~ (in `ar.ts` / `en.ts` under `landing` and `leads`)
2. ~~Static page under `(marketing)`; forms as small client components.~~
3. ~~Performance and axe checks.~~

## Acceptance criteria

- [x] LCP under 2.5 s on a throttled mobile profile. Evidence: Playwright on Pixel 7 with slow 4G (150 ms, 1.6 Mbps) and 4x CPU throttling against `next start`: `/ar` 744–784 ms, `/en` 684–696 ms, 355 KB transferred. Lighthouse itself is not installed; run it before launch on the real host.
- [x] Forms validate on the client and show API errors per field. Evidence: `src/components/landing/LeadForm.test.tsx`, `src/lib/leads/leads.test.ts`, `e2e/landing.spec.ts`.
- [x] No serious axe violations in either language. Evidence: `e2e/foundation.spec.ts` runs axe on `/ar` and `/en`, on desktop and phone.

## Tests

- Unit: phone normalisation (`src/lib/phone.test.ts`), lead validation and request body (`src/lib/leads/leads.test.ts`), JSON-LD escaping, form controls.
- Component: missing fields, bad phone, success and focus, API field error, rate limit, server error, network error, rider vs shop fields, honeypot hidden.
- Playwright (`e2e/landing.spec.ts`, API mocked with `page.route`): Arabic shop sign-up with Arabic digits; English rider sign-up with errors then rate limit; canonical, Open Graph and JSON-LD.

## Open questions

- Copy, logo and imagery from Mahmoud. The current text is a draft; promises in it (shops paid in cash at pickup, free sign-up, fixed fee per delivery) must match the final business terms before launch.
- Contact channels to show (WhatsApp, phone, social).
- Privacy policy page to link from the consent line (needed before launch).
