# Dawarly Frontend: Progress Tracker

The resume point. Read this first in every session; update it last.

**Current unit:** Platform transformation (Backend `spec/platform/`). Phases 1 (UI refactor) and 2 (system roles, Administrators page) done.
**Next step:** F13 launch readiness (B17 checks: ZAP baseline, read-only k6 search, internal security review). The redesign is in place; refine pages as feedback comes.

## Units

Status: Not started · In progress · Blocked · Done. Each unit has a spec in `spec/` (folder = status). Backend dependencies refer to units in the Backend repo's tracker.

| ID | Unit | Status | Spec | Depends on |
| --- | --- | --- | --- | --- |
| F0 | Scaffold Next.js app and project docs | Done | — | — |
| F1 | Foundation: design tokens, UI primitives, test harness, CI, security headers | Done | [F01](spec/implemented/F01-foundation-design-tokens.md) | F0 |
| F2 | Arabic/English and RTL | Done | [F02](spec/implemented/F02-i18n-rtl.md) | F1 |
| F3 | Landing page and sign-up forms | Done (copy is a draft) | [F03](spec/implemented/F03-landing-page.md) | F2, Backend B5 |
| F4 | Auth: phone OTP sign-in, session, route guards | Done (rider/admin guards with B13/B15) | [F04](spec/implemented/F04-auth.md) | F2, Backend B2 |
| F5 | Buyer garage and vehicle picker | Done | [F05](spec/implemented/F05-garage.md) | F4, Backend B6 |
| F6 | Search and part pages | Done | [F06](spec/implemented/F06-search-part-pages.md) | F5, Backend B10 |
| F7 | Cart, checkout (COD), order tracking | Done (polling, not WebSocket) | [F07](spec/implemented/F07-cart-checkout.md) | F6, Backend B11 |
| F8 | Shop dashboard: verification, offers, stock import | Done (document upload waits on the Backend) | [F08](spec/implemented/F08-shop-dashboard.md) | F4, Backend B8, B9 |
| F9 | Shop orders and mechanic orders for customers | Done (mechanic job pages wait on the shop ERP) | [F09](spec/implemented/F09-shop-orders.md) | F8, Backend B11 |
| F10 | Shop data export | Done (offers and orders; more datasets wait on the Backend) | [F10](spec/implemented/F10-data-export.md) | F8, Backend B14 |
| F11 | Rider app (mobile web) | Done (pickup photos wait on the Backend; real-device check pending) | [F11](spec/implemented/F11-rider-app.md) | F4, Backend B13 |
| F12 | Admin panel | Done (catalog curation and flagged listings wait on the Backend) | [F12](spec/implemented/F12-admin.md) | F4, Backend B15 |
| F13 | Launch readiness: performance, accessibility, security checks | Not started | [F13](spec/planned/F13-launch-readiness.md) | all |
| F14 | Pickup orders, live shop orders (SSE), invitation-only shops, landing and "Carbon" palette | Done | [F14](spec/implemented/F14-pickup-live-orders.md) | F7, F9, F12, Backend B22 |
| F15 | Demo accounts on the sign-in page | Done | (this tracker; Backend B23) | F4, Backend B23 |

## Open questions

- Brand identity (logo, colours). `ui-context.md` holds starting values.
- Western or Arabic-Indic digits for prices in Arabic.
- Hosting (Vercel or self-hosted).

## Session notes

Newest first.

### 2026-12-23: F15 demo accounts

- `DemoAccounts` under the sign-in card: asks `GET /v1/auth/demo` and renders nothing when the API has them off (404). One click signs in; shop accounts open `/shop`, buyers `?next=` or the dashboard. Copy in Arabic and English (`auth.demo`).
- The sign-in showcase and the site description no longer promise cash on delivery (pickup since F14).
- Evidence: tsc clean, lint 0 errors; vitest 245; Playwright `demo-accounts.spec.ts` (4 tests × 2 projects) with auth and access links, 50 passed; real run against the local API (shop owner in one click, about 1 s).

### 2026-12-23: F14 pickup and live orders

- Orders are collected at the shop (Backend B22): pickup checkout, pickup ticket with code on the order page, shop actions ready and hand over, live updates over SSE for buyer and shop, admin "invite a shop". Landing rewritten for pickup and invitation-only shops; riders removed from it. Palette "Carbon".
- Fixed: rider offer stream URL (missing `/v1`), nullable shop phone.
- Evidence: tsc and lint clean; vitest 28 files, 245 tests; Playwright 277 passed (new pickup and live-push tests); two-browser pickup run against the local API (see F14).

### 2026-12-16: redesign, the "Corniche" identity

- New tokens (petrol #0E6B61, asphalt, limestone; mint on dark; harbour for info), Alexandria for display, a new mark and lockup; see `ui-context.md`. Mahmoud swapped the first yellow for something "more matching": petrol.
- The sidebar stays on every app page (Mahmoud: "THE SIDEBAR MUST BE ON ALL PAGES"); a header-only store layout was tried and reverted. The nShare cut-out tab was rejected in the new palette, so the current page is a pill with a mint bar; in dark mode the sidebar is the darkest layer.
- Landing rebuilt around an exploded brake drawing (numbered callouts search each part) and a five-stop delivery road; search results as comparable rows; real lowest-price tag on part offers; part numbers as tags; vehicle-type tiles; prices in Alexandria; repeated eyebrows removed; responsive grids get `grid-cols-1` so phones never overflow.
- Evidence: unit 238 passed; Playwright 275 passed, 7 skipped; screenshots checked in both languages and themes, desktop and 390 px.

### 2026-12-16: F12 admin panel done

- Money (approvals, balances, history, reconciliation), sign-ups and the audit log; sidebar entries Money, Sign-ups, Audit log. Mock API: per-admin money world, `/__test/admin-team` to share one between two admins.
- Fixed while testing: "-EGP 0" (negative zero) on settled riders; the CSV download missed the `/v1` prefix (now `buildUrl`).
- Evidence: unit 238 passed; Playwright 275 passed, 7 skipped.

### 2026-12-16: F11 rider app

- `(rider)` route group with its own frame (dark bar, Work and Wallet tabs); `/rider` work: online/offline with the location explanation, offers as tickets with a draining countdown (server-sent events plus 4-second polling), the active job one step at a time (shop, buyer, return) with handover codes and refusal; `/rider/wallet`. Backend: `GET /v1/rider/availability` and `GET /v1/rider/wallet` (Backend 9fbdd80). Spec `spec/implemented/F11-rider-app.md`.
- Found by checking in the browser: the site-wide `Permissions-Policy` blocked geolocation; now `geolocation=(self)`.
- `Button` size `xl` (56 px) for the rider app. Rider e2e phones carry the worker index, so parallel workers never share a rider.
- Evidence: see the F11 spec; `e2e/rider.spec.ts` 56/56 over 4 repeats; screenshots checked (390 en light, 390 ar dark).

### 2026-12-16: F10 shop data export

- `/shop/[orgId]/exports` for owners (`exports.run`): choose offers or orders (cards saying what the file holds and that buyer details are never in it), CSV, Excel or JSON, and a date range for orders; recent exports re-read themselves while being made; a download link is made at the click; deleted or failed exports can be prepared again. Sidebar "Export data" for owners only.
- `formatDay` for calendar days. `/disputes` added to the private areas (proxy and robots), found after the disputes deploy.
- Evidence: unit 238, Playwright 225 passed (7 skipped), `e2e/exports.spec.ts` 30/30 over 3 repeats; lint and types clean; screenshots checked (1440 en light, 390 ar dark).

### 2026-12-16: disputes (platform Phase 3)

- Buyer: "Report a problem" on each shop's part of an order (after the shop answers), `/disputes` and `/disputes/[id]`. Shop: the same from its order page, `/shop/[orgId]/disputes` and detail. Control Plane: `/admin/disputes` inbox (status, priority, problem, reviewer) and detail. Spec `spec/implemented/P3-disputes.md`.
- Design (frontend-design skill): siblings of the ticket pages; the one strong idea is mediation. Dawarly's voice carries the brand mark, the side panel says who reads what, "waiting for your answer" moves the reply box to the top, and staff pick the recipient before writing (an internal note turns the box amber and names itself on the button).
- Also: `/shop/orders/[id]` and `/shop/disputes/[id]` forward notification links (they carry no shop id) to the right shop; the confirmed shop order page had two "Delivery" sections, now one; `BrandMark` takes a `height`.
- Evidence: unit 234, Playwright 215 passed (7 skipped), `e2e/disputes.spec.ts` 40/40 over 4 repeats; lint and types clean; screenshots checked (1440 en light, 390 ar dark).

### 2026-12-16: F9 shop orders, UI refinement, deployment

- F9: incoming orders list and order page (confirm, reject, cancel, pickup code, returns), sidebar link, chime and auto refresh; mock API and `e2e/shop-orders.spec.ts`. The paused stash was applied and merged.
- UI refinement (Mahmoud's spec): exact colour system, radii 4-16, 24px titles, 64px solid header, compact KPI rows, no gradients or glows; the nShare sidebar is unchanged. Contrast deviations: secondary text #5F6F85 (not #64748B), blue text #0069D9, status text in deeper "ink" shades; white on the exact #017BF6 and #DC4545 button fills is excused in `e2e/a11y.ts` only.
- Deployed: Vercel (testing-dawarly.vercel.app) and Railway (API, Postgres, Redis), branch `testing`.
- Evidence: unit 234, Playwright 205 passed (7 skipped), lint and types clean.

### 2026-12-14: nShare design replication

- nShare inspected read-only (an Employee account: its admin pages were not reachable), measured spec and 20 masked screenshots in docs/design-reference/.
- Tokens, shell, primitives, dashboards (buyer, shop, Control Plane), sign-in and settings layouts rebuilt on nShare's structure in Dawarly's palette; deviations recorded in the spec.
- Mahmoud's review round: sidebar header and scrollbar side, rail dividers, profile hover, pointer cursors, language only in settings when signed in, admin 2FA on the sign-in page with a QR code, code boxes for every one-time code, /dashboard start with /home always reachable.
- Next: the remaining shop pages (offer form, imports, staff) and the buyer detail pages against the reference; then Phase 3 continues with disputes (paused when this directive arrived; nothing was written for it yet).

### 2026-12-14: UI/UX transformation, Phase 1

- Design system (light/dark/system themes, tokens in globals.css only), app shell with sidebar on every app page (catalog pages too, still indexable), mobile drawer, top bar (vehicle, notifications, theme, language, user menu). docs/UI_UX_DESIGN_SYSTEM.md.
- Language only in the `dawarly_locale` cookie, never in URLs; Arabic default.
- Profile and security pages on real Backend endpoints (profile, password, sessions).
- Role homes: signed-in `/` and sign-in go to `/home`, which sends admins to `/admin` (Control Plane overview behind 2FA, real B15 figures), shop members to their shop overview (real figures), and shows buyers their vehicle, cart, orders (and riders their jobs).
- Landing page rebuilt; buyer pages, shop offers (table on desktop, cards on phones) refreshed.
- SEO: robots.txt, sitemap.xml from the Backend's listed parts, canonicals, noindex, real 404s, tests, docs/SEO.md with the Search Console checklist.
- Evidence at the last commit: unit 231, Playwright 181 passed (7 skipped), lint and types clean.

### 2026-12-14: F8 part 3, staff

- `/shop/:orgId/staff`: members for everyone with `members.read`; owners add by phone, change roles and remove (with a confirm step). `LAST_OWNER` and `ALREADY_MEMBER` are shown in words. The Staff link is hidden for people who cannot open the page.
- Mock API: members per owner phone, with the last-owner and already-member rules.
- F8 is done, apart from document upload, which needs a Backend endpoint (B15 open item).
- Evidence: see the commit message.

### 2026-12-14: F8 part 2, stock import

- What was built:
  - import sources (upload or Google Sheet) with columns mapped once; CSV headers are read in the browser with English and Arabic guesses;
  - uploads and "read now", pause and resume;
  - run history that refreshes while running;
  - the run page with counts, the failure in words, and errors row by row.
- Bug found by a unit test and fixed: the source's name and the "Item name" column shared an error key, so the column's error showed under the wrong field.
- `OrderAutoRefresh` became `components/AutoRefresh.tsx` (orders and imports).
- Mock API: import sources and runs per owner phone. CSV uploads are read with the mapping (row errors, the 20% rule); a run is queued until it is next read.
- Evidence: see the commit message; screenshots checked (run page, Arabic on a phone).

### 2026-12-14: F8 part 1, shop dashboard and offers

- What was built:
  - `/shop/:orgId` dashboard: verification explained, shop switcher, side navigation;
  - offers list (active or archived, search) with "why buyers do not see it" from the API;
  - new and edit offer, with a catalog part picker and prices typed in pounds;
  - photos (upload, remove); out of stock, archive, restore;
  - another shop's pages are not found.
- `apiRequest` now sends `FormData` as multipart.
- Mock API: the test shop "o1" has full owner permissions, a branch, and offers kept per owner phone. It only parses JSON bodies now (uploads are multipart).
- Found while checking screenshots: the offers search form was wider than a phone screen. Fixed; the Arabic dashboard test now checks pages do not scroll sideways.
- Evidence: see the commit message.

### 2026-12-14: F7 cart, checkout and orders

- What was built:
  - "Add to cart" on part pages, with sign-in on demand;
  - the cart grouped by shop with each shop's delivery fee (the API now returns `groups`);
  - cash-on-delivery checkout with an idempotency key, price-change and lost-stock handling, and a reference field for mechanics;
  - the order list, and an order page with status steps, the delivery code, cancel with a reason, and polling.
- Fix: API error details keep their extra fields; `CART_CHANGED` used to fail to parse.
- Mock API: carts, checkout and orders per phone. `/__test/offers/:id/price` (for one buyer) and `/__test/orders/:id/status` drive price changes and delivery states.
- A known flaky unit test: `LeadForm` "sends a complete form" can time out when the whole unit suite runs on a busy machine (passed alone and on re-run).
- Evidence: see the commit message; screenshots checked (cart, checkout and order; desktop and phone; both languages).

### 2026-12-14: /login with phone and password (Mahmoud's request)

- The sign-in page moved to `/login`; `/sign-in` and `/ar|en/sign-in` redirect permanently (query kept).
- Split layout back (showcase left, card right, in both languages); in Arabic the brand is at the far left and the language switch at the far right.
- Phone and password sign-in (Backend `POST /auth/login`), with an eye button to show or hide the password. "Create an account" and "Forgot your password?" prove the phone with a code and set a password (`POST /auth/password/setup`). New messages in Arabic and English; errors `INVALID_CREDENTIALS` and `LOGIN_LOCKED`.
- Mock API: password `secret-pass` signs in, `locked-pass` is locked; code `123456` for sign-up and reset.
- Evidence: see the commit message; screenshots checked (desktop and phone, both languages, login and sign-up steps).

### 2026-12-14: sign-in page without 3D, centred (Mahmoud's request)

- Removed the Three.js scene and the `three` dependency.
- The sign-in card is now centred on the page, horizontally and vertically, on the brand gradient with a faint grid. The brand and language switch float in a top bar; the trust points sit under the card.
- Evidence: lint and typecheck clean; unit tests and Playwright passed; screenshots checked (desktop and phone, Arabic and English).

### 2026-12-14: navbar motion and sign-in redesign (Mahmoud's request)

- In-page navbar links scroll smoothly (`scroll-behavior: smooth`, `data-scroll-behavior="smooth"` so route changes jump as before; off for reduced motion).
- Navbar links (`.nav-link`): brand colour and an accent underline that grows from the reading start, mirrored in RTL; an inverse tone for dark surfaces.
- Sign-in page: split screen with a Three.js showcase (two interlocking gears at their true ratio, accent particles, pointer tilt), headline and trust points; a band above the form on phones. Colours come from tokens. Three.js loads in the browser after the page, renders one still frame for reduced motion, pauses in hidden tabs, and leaves the CSS gradient without WebGL.
- New dependency: `three` 0.187.0 (MIT; maintained by mrdoob and Mugen87, last release 2026-10), pinned exactly because 0.x minors can break; `@types/three` (dev). Reason: requested animation. Loaded only by the sign-in page.
- Evidence: lint and typecheck clean; unit 191 passed; Playwright 96 passed (sign-in accessibility checks in both languages); screenshots checked on desktop and phone, Arabic and English.

### 2026-12-14: language without /ar and /en in the URL (Mahmoud's request)

- URLs no longer carry the language. The choice is saved in the `dawarly_locale` cookie (a cookie, not localStorage, so the server renders the right language and direction). `proxy.ts` rewrites to the internal `app/[locale]` routes. `/en/…` and `/ar/…` links save the choice and redirect to the clean URL, so old links and the switch work without JavaScript.
- Trade-offs: no per-language URLs for search engines (no hreflang; crawlers get Arabic). A CDN must vary on the language cookie.
- Evidence: lint and typecheck clean; unit 190 passed; Playwright 96 passed.

### 2026-12-14: F6 search and part pages

- Search page driven by the URL (GET forms, clean-URL redirect in the proxy), filters (garage vehicle, category, condition, price), results with fit badges, part request when nothing is found, part page with fitment confidence, live offers with photos, metadata and Product/AggregateOffer JSON-LD in both languages. "Search" in both headers.
- Bugs found and fixed:
  - A late `/ar` link prefetch could reset the language cookie after switching to English. The proxy now skips prefetches.
  - axe sometimes ran before the streamed `<title>` arrived. Fixed with a shared e2e helper.
  - The Arabic "·" separator looks like a zero; replaced.
- Lessons (Cache Components):
  - Reading `params` with an unknown dynamic segment outside `<Suspense>` fails the build. Use `next/root-params` for the locale.
  - `usePathname` is request data on dynamic routes.
  - `notFound()` after the shell has been sent gives 200 with `noindex`.
  - Metadata streams to Googlebot and goes in `<head>` only for HTML-limited bots.
  - Fully disabling JavaScript hides streamed content; GET forms still work before hydration.
- Evidence: lint and typecheck clean; vitest 183 passed; Playwright 94 passed (three full runs in a row, plus i18n ×10); checked by eye at 360 px (Arabic) and 1280 px.

### 2026-12-14: F5 garage

- Vehicle picker with search in both languages, garage page (add, use for search, name, remove), current vehicle under the signed-in header; mock API extended with the vehicle tree and a garage.
- Bug found: at 360 px the signed-in header and the landing sign-up sections overflowed (the F3 phone checks used a 412 px device). Fixed; the garage e2e now checks overflow at 360 px.
- Lesson: `NEXT_PUBLIC_API_URL` is inlined at build time; a build without it breaks every browser call.
- Evidence: lint and typecheck clean; vitest 154 passed; Playwright 72 passed (three garage runs with retries off); manual run against the real API.

### 2026-12-14: F4 auth

- Sign-in with phone and code, account page with sign out and sign out everywhere (new Backend endpoint), shop area entry with membership check, server-side session helpers, proxy shortcut, mock API for Playwright (`e2e/mock-api.mjs`, port 4010).
- Bugs caught by tests: the code field reused the phone input's DOM node (fixed with `key`); the resend countdown started one second high.
- Evidence: lint and typecheck clean; vitest 145 passed; Playwright 64 passed; manual run against the real API.

### 2026-12-14: F3 landing page

- Static landing page in both languages with shop and rider sign-up forms posting to `POST /v1/leads`; new `Select`, `Checkbox`, `RadioGroup`; escaped JSON-LD component; `NEXT_PUBLIC_SITE_URL` added to `.env.example`.
- Lesson: with Cache Components, `new Date()` in a prerendered page fails the build; keep build-time dates out of static pages.
- Evidence: lint and typecheck clean; vitest 105 passed; Playwright 36 passed (axe on `/ar` and `/en`); LCP about 0.7–0.8 s on throttled mobile.
- Copy is a draft for Mahmoud (spec F03, Open questions).

### 2026-12-14: F2 Arabic/English and RTL

- `[locale]` routes, `proxy.ts` (cookie → Accept-Language → Arabic), typed dictionaries (no library), localized 404s via a catch-all, language switch, per-locale metadata and hreflang, skip link.
- The experimental `global-not-found` approach was replaced by `[locale]/[...rest]` plus a layout fallback (no experimental flag).
- Evidence: lint and typecheck clean; `npx vitest run` 9 files / 73 tests passed; `npx playwright test` 30 passed (desktop + phone).
- Next: Backend B1 e2e (Docker now available), then B2.
### 2026-12-14: F1 foundation

- Tokens in `globals.css` (`@theme`, Tailwind defaults cleared), IBM Plex fonts, primitives, UI gallery `/dev/ui`, `apiRequest` client with Zod parsing, security headers and CSP, Vitest + Testing Library, Playwright + axe, conventions test, CI workflow.
- Packages added: zod 4; dev: vitest 5, @vitejs/plugin-react, jsdom, @testing-library/react, dom, jest-dom, user-event, vite-tsconfig-paths, @types/node 24, @playwright/test, @axe-core/playwright, @vitest/coverage-v8. Playwright Chromium installed with `npx playwright install chromium`.
- Sources: `node_modules/next/dist/docs/app/guides/testing/vitest.md`, `.../testing/playwright.md`, `.../content-security-policy.md` ("Without Nonces"); `node_modules/next/dist/compiled/@next/font/dist/google/index.d.ts` (IBM_Plex_Sans_Arabic); `node_modules/tailwindcss/theme.css` (namespaces).
- Mistake caught by the tests: I replaced the scaffold's `next.config.ts` without reading it, which removed the `@tailwindcss/turbopack` loader, so no Tailwind CSS was generated (buttons 34px tall). Restored the scaffold options. Lesson: read a scaffold file before overwriting it.
- Token change: success and warning colours failed AA contrast; darkened (see F01 spec).
- Evidence: `npm run lint` clean; `npm run typecheck` clean; `npm run test:cov` 6 files / 38 tests passed, 90.78% lines; `npm run test:e2e` 12 passed (desktop + phone); `npm audit --omit=dev` 0 vulnerabilities. Gallery screenshot reviewed by eye.
- Next: F2.
### 2026-12-14: F0 scaffold

- Created the Next.js 16 app (`create-next-app`: TypeScript, App Router, `src/`, Tailwind 4, ESLint, npm) and the project docs: project-overview, architecture (with Invariants), code-standards, ai-workflow-rules, ui-context, this tracker, and `spec/`.
- Evidence: `npm run lint` clean; `npm run build` succeeded (routes `/` and `/_not-found` prerendered). No test runner yet; it is added in F1.
- Git initialised locally with one commit. No remote, nothing pushed.
- Next: F1 Foundation.
