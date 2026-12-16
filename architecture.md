# Dawarly Frontend: Architecture

One Next.js app (App Router, TypeScript) serving the landing page and every web area. It holds no business data of its own: the NestJS API in the Backend repo is the only source of truth. The **Invariants** section at the end is binding.

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | Installed version is newer than most training data: read `node_modules/next/dist/docs/` before using an API |
| Language | TypeScript, strict | |
| Styling | Tailwind CSS 4, tokens from [ui-context.md](ui-context.md) as CSS variables | Logical properties only (RTL) |
| i18n | URLs carry no language. The language is a cookie (`dawarly_locale`; then Accept-Language; then `ar`); `proxy.ts` rewrites each request to the internal `app/[locale]` route | Next 16 renamed Middleware to Proxy; see `node_modules/next/dist/docs/app/guides/internationalization.md`. Library (next-intl or similar) chosen in unit F2. |
| Server data | Server Components fetch from the API | Cache only public catalog data; never cache user, cart, order, stock or price-at-checkout data |
| Client data | TanStack Query (proposed, confirm in F1) | Mutations, polling, optimistic UI where safe |
| Forms and validation | React Hook Form + Zod | Zod schemas mirror the Backend contract |
| Real time | WebSocket client | Rider job offers, shop order updates |
| Auth | httpOnly cookies set by the API | The browser never sees or stores tokens in JS |
| Tests | Vitest + Testing Library (unit and component), Playwright (end to end, RTL screenshots), axe (accessibility) | Added in F1 |
| Lint | ESLint (eslint-config-next) | |

## Structure

```
src/
  app/
    [locale]/
      (marketing)/        landing page, about, sign-up for shops and riders
      (browse)/           search, parts/[partId] (public, indexable, app header)
      (app)/              signed-in buyer areas: garage, account, cart, checkout, orders (noindex)
      (shop)/shop/        dashboard, offers, imports, orders, exports, staff
      (rider)/rider/      jobs, active job, wallet
      (admin)/admin/      verification, catalog, disputes, reconciliation, leads
      layout.tsx          sets <html lang dir>
    globals.css           tokens from ui-context.md
  components/ui/          design-system primitives (Button, Input, Card...)
  components/<area>/      feature components
  lib/api/                typed API client, one function per endpoint, Zod-parsed responses
  lib/auth/               session helpers, route guards
  lib/i18n/               messages/ar.json, messages/en.json, formatters
  lib/validation/         Zod schemas (contract with the Backend)
  proxy.ts                language from cookie, rewrite to app/[locale], /en|/ar → save choice and redirect
```

## Data flow

```
Browser ──► Next.js (Server Components / Route Handlers) ──► NestJS API ──► PostgreSQL / Redis
     └──────────────── client components (TanStack Query) ──┘
```

- Public pages (landing, part pages, search results) render on the server for SEO and are cached at the CDN.
- Signed-in areas render per request; their data is never shared between users.
- The API sets auth cookies. The Frontend forwards cookies to the API on server calls and relies on the API's CSRF protection for mutations.

## Sessions (F4)

- **Cookies.** The API sets `dawarly_at` (access, path `/`, 15 min) and `dawarly_rt` (refresh, path `/v1/auth`), both httpOnly, SameSite=Lax. The browser sends them to the API with `credentials: "include"`.
- **Server-side reads.** `src/lib/auth/server.ts` is the only place that reads the session: it forwards `dawarly_at` (and nothing else) to `GET /v1/auth/me` and `GET /v1/me/organizations`, once per request (`React.cache`). Pages read it inside `<Suspense>` so their static shell still prerenders. A 401 means signed out; any other failure is an error, never a silent sign-out.
- **Hosting requirement.** The Next.js server only receives `dawarly_at` if the API and the site share a cookie domain: in production set the API's `AUTH_COOKIE_DOMAIN` to the parent domain (for example `.dawarly.com` with `api.dawarly.com` and `dawarly.com`). Locally both run on `localhost`, where cookies are shared across ports.
- **Renewal.** The refresh cookie never reaches the site (its path is `/v1/auth` on the API), so the server cannot renew a session. Instead, private pages without a valid session redirect to `/login?next=…`; the sign-in page first calls `POST /v1/auth/refresh` from the browser and, if that works, goes straight back. Client calls that need a session use `withSessionRefresh` (refresh once on 401, retry once).
- **Guards.** `src/proxy.ts` redirects private areas (`PRIVATE_AREAS`) to sign-in when the access cookie is missing; this is only a shortcut. Each private page calls `requireUser` (and, for shop pages, checks memberships) and the API enforces everything again. Rider pages ask the API and show "where to apply" on `NOT_A_RIDER` (F11); admin pages check `GET /v1/admin/me` (B15).
- **Redirect safety.** `?next=` is accepted only for paths on this site (`safeNextPath`), so it cannot send people to another site.

## Catalog and search (F6)

- **Data.** `src/lib/catalog/server.ts`: categories and part details are public catalog data, cached with `'use cache'` (`cacheLife` hours / minutes, tags `catalog-categories`, `part-{id}`). Offers and search results are fetched per request: prices and stock are never cached in the Frontend (Invariant 3). The API caches them briefly itself.
- **Rendering.** Both pages prerender a static shell (header, headings) and stream the data in `<Suspense>`. The part page reads its locale with `next/root-params` and its id only inside `<Suspense>`. Offers stream in their own boundary, with the price-bearing JSON-LD.
- **URLs are the state.** Search filters live only in the URL; `src/lib/catalog/search-params.ts` parses them (dropping bad values) and builds URLs. Forms are GET forms, so they work before hydration, and the proxy redirects a submitted form to the clean URL. A buyer's active vehicle is added to the URL explicitly, never applied silently, so a shared link shows everyone the same results.
- **Status codes.** With Cache Components, a missing part is found after the shell is sent: status 200 plus `noindex`. For real 404s, check existence in the proxy or add `generateStaticParams` (open decision for F13 with the real catalog size).
- **Photos.** Offer photos are signed, short-lived API links (`/v1/files/…`), shown with `<img>` (not the image optimiser, which would cache them); CSP `img-src` allows the API origin.
- **Proxy and prefetches.** Every page request, prefetches included, goes through the proxy, because each URL needs the rewrite to its language route. Pages never rely on the proxy for security. Prefetches cannot change the language: a clean URL only reads the cookie (it is set only when missing), and the language switch is a plain `<a>`, never prefetched.

## Cart, checkout and orders (F7)

- **Data.** `src/lib/orders/`: schemas (the contract with Backend B11), browser calls for changes (`api.ts`, each with `withSessionRefresh`), and server reads for pages (`server.ts`, per request, never cached).
- **Amounts.** Every amount comes from the API, including each shop's delivery fee and total (`cart.groups`). The only thing computed here is the short order reference shown to people (the last 6 characters of the order id, as in the API's notifications).
- **Checkout safety.** One idempotency key per attempt. It is kept for retries of the same request, and replaced when the request changes (after `PRICE_CHANGED` or `CART_CHANGED`).
- **Live state.** Order pages poll (`router.refresh()` every 20 seconds while visible) until every part is final.
- **Other people's orders.** The not-found UI with `noindex`; the status is 200 (see Catalog and search, Status codes).

## Shop dashboard (F8)

- **Pages.** `app/[locale]/(app)/shop/[orgId]/…`. Each page calls `shopContext` (`components/shop/ShopFrame.tsx`): the session, then the membership from `GET /v1/me/organizations`. A shop the person is not in is not found.
- **Permissions.** The membership's `permissions` only hide controls; every write goes to the API, which checks them again.
- **Data.** `src/lib/shop/`: schemas, browser calls (`api.ts`; uploads send `FormData`, which `apiRequest` passes through as multipart), and server reads (`server.ts`, per request).
- **Prices typed by shops.** `poundsToPiastres` turns what a shop typed into whole piastres; the API checks the range. This is input parsing, not a total.
- **Stock import.** `src/lib/shop/imports.ts`: schemas, browser calls, and `csvHeaders` and `guessMapping` for the mapping step (CSV only; no XLSX library in the browser). Run pages poll with `AutoRefresh` (`src/components/AutoRefresh.tsx`, shared with order pages) while a run is waiting or running.

## App shell, theme and role homes (platform Phase 1)

- **Shell.** `components/shell/AppShell.tsx` wraps every app page, signed-in areas (`(app)`, noindex) and catalog pages (`(browse)`, indexable): sidebar (`Sidebar.tsx`, collapsible, the choice in the `dawarly_sidebar` cookie), phone drawer (`MobileNav.tsx`), top bar. The session parts (user menu, shops, admin link, notifications) stream in `Suspense`, so page content never waits for them. Only the landing page uses `PublicHeader`.
- **Theme.** Light, dark or system, in the `dawarly_theme` cookie. `public/theme.js` runs before paint and sets `data-theme`, so there is no flash. Tokens live only in `globals.css`; `docs/UI_UX_DESIGN_SYSTEM.md` describes them and the primitives in `components/ui`.
- **Design.** Dawarly follows nShare's design structure (docs/design-reference/NSHARE_DESIGN_SPEC.md, with measured values and the reference screenshots) in Dawarly's colours: a dark sidebar with a tab-style active item, an inset content panel with a header row (breadcrumbs, part search, notifications, account menu with the theme switch), dashboards with a dark banner of real figures.
- **Starting point.** A signed-in `/`, sign-in without `next=` and the logo go to `/dashboard`, which only redirects: admins to `/admin`, shop members to their shop's overview, everyone else to `/home`. `/home` (the personal home) never redirects, so its sidebar link works for every role. Visitors without a session cookie, including crawlers, get the static landing page.
- **Admin second step.** Admins give their 2FA on the sign-in page, right after the password (setup with a QR code drawn in the page by `uqr`, or the code); admin pages keep the same step as a fallback when a session's check expires. The API enforces 2FA on admin routes either way. One-time codes everywhere use `OtpInput` (six boxes over one real input).
- **Control Plane.** `/admin` is not found for non-admins; real figures from the B15 admin API, support counts, the administrators for super admins, and an honest list of what is not connected yet. Counts read from one page show "N+" when the list goes on.
- **Language.** Signed in, the language is chosen in the profile settings only; signed-out pages keep the switch in the header.
- **Account.** `/account` (profile, preferences) and `/account/security` (password, sessions) use the Backend's `/v1/me` endpoints.
- **SEO.** `docs/SEO.md`: robots.txt, sitemap.xml (from `GET /v1/catalog/sitemap`), canonicals, noindex rules, tests and the launch checklist.

## Language (one URL per page, never a language in the URL)

Mahmoud's requirement (2026-12-14): one URL per page, two languages, Arabic by default, the choice kept in a cookie. A short-lived `/en/...` design was reverted the same day.

- **Resolution.** `proxy.ts` reads the `dawarly_locale` cookie; with no saved choice the page is Arabic. Browser language (Accept-Language), location and OS language are never used. The request is rewritten to the internal `app/[locale]` route, so server components render the right text, `lang` and `dir` in the first HTML (no flash, no hydration mismatch).
- **Switching.** `LanguageSwitch` is a button: it saves the cookie (one year, `Path=/`, `SameSite=Lax`, `Secure` on HTTPS) and reloads the same URL; path, query and scroll stay. No localStorage (project rule; the cookie is the single source of truth, so nothing can disagree with it).
- **Old links.** `/en/...` and `/ar/...` redirect permanently (308) to the clean URL and do not change the saved choice; nothing in the app links to them.
- **Client components** read the language from `LocaleProvider` (set in the root layout), not from `useParams()`, which would stop pages prerendering.
- **Caching.** Next's caches are keyed by the internal `/ar` or `/en` path, so one visitor's language is never served to another (Playwright checks two visitors at one URL). A CDN in front must not share HTML across `dawarly_locale` values: vary on the cookie or do not cache HTML (deployment item).
- **SEO consequences (accepted).** Search engines send no cookie, so they see and index the Arabic version only. English pages cannot be indexed separately, there is no `hreflang` (there are no alternate URLs to point to), and canonicals are the clean, language-independent URLs. Metadata and structured data are Arabic by default. This is the product decision; Arabic is the primary market.

## Invariants

1. **The API is the authority.** The Frontend never decides prices, totals, stock, permissions or order state. It displays what the API returns and re-fetches after mutations. Hiding a button is UX, not security.
2. **No tokens in JavaScript.** Auth lives in httpOnly cookies. Nothing sensitive goes into `localStorage`, `sessionStorage`, URLs or logs.
3. **No private data in shared caches.** Pages and fetches that include user, shop, cart, order, rider or admin data are never statically cached or shared across users.
4. **Every API response is parsed with its Zod schema** before use; a mismatch is an error, not a silent `undefined`.
5. **Secrets stay on the server.** Only variables prefixed `NEXT_PUBLIC_` reach the browser, and those hold no secrets.
6. **Security headers and CSP** are set for every route (CSP, frame-ancestors, referrer policy). No `dangerouslySetInnerHTML` with user or shop content.
7. **Arabic and English parity.** Every user-facing string comes from the message files in both languages; layout uses logical properties so RTL and LTR both work.
8. **Rider privacy.** Buyer phone and address appear in the rider app only while the job is active; the UI does not keep them after the job ends.

## Open decisions

- Real 404 status for unknown parts (proxy check or `generateStaticParams`), and whether search should list parts with no offers (F6 open questions).

- i18n library (F2) and client data library (F1).
- Commission model, which affects how totals are shown at checkout.
- Hosting (Vercel or self-hosted near Egypt).
