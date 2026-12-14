# F1: Foundation: design tokens, primitives, test harness

**Status:** Implemented (2026-12-14) · **Repo:** Frontend · **Depends on:** F0

## Summary

Turn ui-context.md into CSS variables, build the first UI primitives, and set up tests, CI and security headers before any feature screen.

## Documentation

- **Tokens.** Every token from `ui-context.md` is in `src/app/globals.css` inside Tailwind's `@theme`, so it is both a CSS variable (`var(--color-brand)`) and a utility (`bg-brand`, `text-fg-muted`, `rounded-md`, `shadow-sm`, `text-lg`). Tailwind's default colours, fonts, type scale, radii, shadows and easings are cleared (`--color-*: initial` …), so classes like `bg-red-500` produce nothing. Spacing keeps Tailwind's 4px step, which matches the `--space-*` scale. Dark theme values exist under `<html data-theme="dark">` (phase 2).
- **Contrast fix.** The starting `--color-success` (#1E8E3E) and `--color-warning` (#B26A00) failed WCAG AA as text (4.2:1). The axe check caught it; they are now #1A7F37 (5.1:1) and #9A5B00 (5.4:1). ui-context.md updated.
- **Fonts.** IBM Plex Sans Arabic (Arabic and Latin, 400/500/700) and IBM Plex Mono via `next/font/google`, self-hosted at build time.
- **Root layout.** `lang="ar" dir="rtl"` for now; F2 moves both to the `[locale]` segment.
- **Primitives** in `src/components/ui/`: Button (primary, secondary, ghost, danger; sm/md/lg, all at least 44px tall; loading state with `aria-busy`), Spinner, Input (visible label, hint and error linked with `aria-describedby`, `aria-invalid`), Card, Badge, ConditionBadge (new/used/refurbished in words), Money (piastres → EGP, Western digits, `<bdi dir="ltr">`), Alert (status, or alert for danger), Skeleton, EmptyState.
- **Helpers.** `src/lib/format.ts` (`formatMoney`, `formatDateTime` in Africa/Cairo, `formatNumber`), `src/lib/cx.ts`.
- **API client.** `src/lib/api/client.ts` `apiRequest()`: `/v1` prefix, path safety check, `credentials: "include"`, `cache: "no-store"`, `Idempotency-Key`, cookie forwarding for Server Components, Zod parsing of every response, `ApiError { status, code, requestId, details }` with `fieldIssues()`; `NETWORK_ERROR` and `INVALID_RESPONSE` for failures that never got a valid API answer. First contract: `src/lib/api/health.ts` for `GET /v1/health`.
- **Security headers** (`next.config.ts`) on every route: CSP without nonces (keeps public pages static; `'unsafe-inline'` scripts, to be tightened with nonces or SRI in F13), `connect-src` limited to self and the API origin, `frame-ancestors 'none'`, HSTS, `X-Frame-Options: DENY`, `nosniff`, strict referrer policy, Permissions-Policy denying camera/mic/geolocation/payment/usb (F11 will allow camera and geolocation on rider routes), no `X-Powered-By`.
- **UI gallery** at `/dev/ui`: every primitive in Arabic (RTL) and English (LTR). Returns 404 in production builds unless `ENABLE_UI_GALLERY=true` (set only for the Playwright build); `noindex`.
- **Tests.** `npm test` (Vitest 5 + Testing Library + jsdom), `npm run test:cov`, `npm run test:e2e` (Playwright on a production build, desktop Chrome and Pixel 7 profiles, axe). `test/conventions.test.ts` fails the build on raw colours outside globals.css, physical direction classes (`ml-`, `text-left`…), `localStorage`/`sessionStorage`, or `dangerouslySetInnerHTML`.
- **CI** (`.github/workflows/ci.yml`, committed, not pushed): lint, type check, unit tests with coverage, Playwright, `npm audit`, gitleaks.
- **Scaffold options kept:** `cacheComponents: true`, `partialPrefetching: true`, Tailwind via the `@tailwindcss/turbopack` loader.

## Plan

1. ~~Read the installed Next.js docs: Vitest, Playwright, CSP.~~
2. ~~Tokens into `globals.css`; replace the starter page and Geist fonts.~~
3. ~~Vitest + Testing Library, Playwright, axe; npm scripts.~~
4. ~~Primitives with component tests; gallery page.~~
5. ~~API client base, `.env.example`.~~
6. ~~Security headers and CSP.~~
7. ~~CI workflow.~~
8. Moved out of F1: the remaining primitives are built in the unit that first needs them (OTP and phone input → F4; Select, Tabs, Modal/Sheet, Toast → F4/F5; Vehicle picker → F5; Fitment badge, Rating, Pagination, Table → F6/F8; Language switch → F2). Client data library (TanStack Query proposed) is decided in F4, the first unit with client-side mutations.

## Acceptance criteria

- [x] No hard-coded colours or physical direction classes in components. Evidence: `test/conventions.test.ts` (checked to fail on a temporary file using `ml-2 text-left bg-[#fff]`).
- [x] Gallery renders every primitive in ar and en without serious or critical axe violations. Evidence: `e2e/foundation.spec.ts` "/dev/ui has no serious or critical accessibility violations", desktop and phone (it failed on colour contrast before the token fix).
- [x] Arabic lays out right-to-left and English left-to-right. Evidence: `e2e/foundation.spec.ts` "the gallery lays out Arabic right-to-left…"; screenshot reviewed.
- [x] Buttons meet the 44px touch target. Evidence: `e2e/foundation.spec.ts` "buttons meet the 44px touch target" (it failed while Tailwind was not processing CSS) and `Button.test.tsx`.
- [x] CSP and security headers present. Evidence: `e2e/foundation.spec.ts` "security headers are set".
- [x] CI workflow commands pass locally: lint, typecheck, `test:cov` (38 tests, 90.8% lines), `test:e2e` (12 passed), `npm audit --omit=dev` (0 vulnerabilities). Not yet run on GitHub (no remote).

## Tests

- Unit and component (38): format helpers, API client (URL building, cookies, no-store, idempotency key, error mapping, schema mismatch, network failure, missing config), Button, Input, ConditionBadge, Money, Alert, EmptyState, conventions.
- E2E (12 = 6 × desktop and phone): axe on `/` and `/dev/ui`, default `lang`/`dir`, security headers, RTL/LTR layout with screenshots, touch targets.

## Open questions

- Brand identity (logo, final colours).
- Western or Arabic-Indic digits in Arabic (Western for now).
