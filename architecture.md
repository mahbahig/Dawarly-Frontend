# Dawarly Frontend: Architecture

One Next.js app (App Router, TypeScript) serving the landing page and every web area. It holds no business data of its own: the NestJS API in the Backend repo is the only source of truth. The **Invariants** section at the end is binding.

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | Installed version is newer than most training data: read `node_modules/next/dist/docs/` before using an API |
| Language | TypeScript, strict | |
| Styling | Tailwind CSS 4, tokens from [ui-context.md](ui-context.md) as CSS variables | Logical properties only (RTL) |
| i18n | Locale segment `/[locale]` (`ar` default, `en`), `proxy.ts` for locale detection | Next 16 renamed Middleware to Proxy; see `node_modules/next/dist/docs/app/guides/internationalization.md`. Library (next-intl or similar) chosen in unit F2. |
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
      (buyer)/            search, parts/[slug], cart, checkout, orders, garage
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
  proxy.ts                locale detection and redirects
```

## Data flow

```
Browser ──► Next.js (Server Components / Route Handlers) ──► NestJS API ──► PostgreSQL / Redis
     └──────────────── client components (TanStack Query) ──┘
```

- Public pages (landing, part pages, search results) render on the server for SEO and are cached at the CDN.
- Signed-in areas render per request; their data is never shared between users.
- The API sets auth cookies. The Frontend forwards cookies to the API on server calls and relies on the API's CSRF protection for mutations.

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

- i18n library (F2) and client data library (F1).
- Commission model, which affects how totals are shown at checkout.
- Hosting (Vercel or self-hosted near Egypt).
