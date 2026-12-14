# Dawarly Frontend: Code Standards

Rules for anyone, human or AI, writing code in this repo. Where a rule says "must", CI or review enforces it.

## Naming

| Thing | Convention | Example |
| --- | --- | --- |
| Component files | PascalCase `.tsx` | `OfferCard.tsx` |
| Other files | kebab-case | `format-money.ts`, `use-cart.ts` |
| Route folders | kebab-case (Next.js conventions for `page.tsx`, `layout.tsx`...) | `app/[locale]/(buyer)/parts/[slug]/page.tsx` |
| Components | PascalCase | `OfferCard` |
| Hooks | `use` + camelCase | `useActiveVehicle` |
| Zod schemas | PascalCase + `Schema` | `OfferSchema` |
| i18n keys | dot-separated, by area | `checkout.cod.title` |
| Test files | next to the file: `*.test.ts(x)`; end to end: `e2e/**/*.spec.ts` | |

Domain words follow the plan and the Backend exactly: Part, Offer, Fitment, SubOrder, DeliveryJob, Rider, Organization. No synonyms (no `Product`, `Seller`, `Driver`).

## Structure and patterns

- **Server Components by default.** Add `"use client"` only where interaction needs it, as low in the tree as possible.
- **One API client.** All calls go through `src/lib/api/`; components never call `fetch` on the API directly. Every response is parsed with its Zod schema.
- **Errors.** The API returns `{ code, message, requestId }`. Map `code` to a translated message; show `requestId` on unexpected errors so support can trace them. Every route segment that loads data has `error.tsx` and `loading.tsx`.
- **Forms.** React Hook Form + Zod. Validate on the client for UX; the API validates again and its errors are shown per field.
- **Money.** The API sends integer piastres. Format with one helper (`formatMoney`) using `Intl.NumberFormat` for `ar-EG` / `en-EG`. Never do money maths in the UI beyond display.
- **Dates.** Show in `Africa/Cairo` with `Intl.DateTimeFormat`.
- **Styling.** Tailwind utilities that use the tokens in `ui-context.md`. No hard-coded colours, spacing or font sizes. Logical properties only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), never `ml-`, `mr-`, `left-`, `right-`, `text-left`.
- **Icons with direction** (arrows, chevrons) flip in RTL.
- **Accessibility.** Semantic HTML, labels on every input, visible focus, keyboard reachable, contrast AA. Touch targets at least 44 px.
- **Performance.** `next/image` for images, lazy load below the fold, keep client bundles small. Budget: LCP under 2.5 s on a mid-range Android over 4G for the landing and part pages.
- **No new dependency** without a reason in the PR; check maintenance and licence.

## Testing

Testing is a release gate. A change without tests is not done.

| Level | Tool | Required for |
| --- | --- | --- |
| Unit | Vitest | Helpers: formatters, mappers, Zod schemas, guards |
| Component | Vitest + Testing Library | Every component with logic or states (empty, loading, error, success) |
| Contract | Zod schemas shared with the Backend | Every API call: fixtures from real API responses must parse |
| End to end | Playwright against a running API (seeded test data) | Key journeys: landing sign-up, sign in, search to order, shop confirms, rider delivers, export |
| RTL and i18n | Playwright screenshots in `ar` and `en` | Every page |
| Accessibility | axe in Playwright | Every page, no serious or critical violations |
| Security | Playwright checks | Signed-out users are redirected from private areas; shop A cannot open shop B's order URL; rider contact info hidden after the job |

Rules:

1. **Bug fix = failing test first.**
2. Every page and component covers its empty, loading, error and success states.
3. No `.only`, no skipped tests on main without a note in the progress tracker.
4. Tests are deterministic: mocked clock, seeded data, no real third-party calls.
5. Coverage floor 80% lines on `src/lib` and `src/components`. Coverage is a floor, not the goal.

## CI gate (every PR)

`npm run lint` → `tsc --noEmit` → unit and component tests → build → Playwright (e2e, RTL screenshots, axe) → `npm audit`. All must pass to merge. Nobody disables a check to get green.

## Git

- Branches: `feat/<unit-id>-short-name`, `fix/...`, `chore/...`.
- Conventional commits: `feat(checkout): show COD summary`.
- One unit per PR where possible. Update `progress-tracker.md` and the feature spec in the same PR.
