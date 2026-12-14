# F6: Search and part pages

**Status:** Implemented (2026-12-14) · **Repo:** Frontend · **Depends on:** F5, Backend B10 (and B7, B8, B10b)

## Summary

Search parts by name (Arabic, English or Franco), category or part number, filtered by vehicle; part pages show the part, what it fits and every verified shop's offer. Nothing found leads to a part request.

## Documentation

- **Search** (`/{locale}/search`, public, `noindex, follow`):
  - Everything comes from the URL: `q`, `generationId`, `variantId`, `year`, `categoryId`, `condition`, `minPrice`, `maxPrice` (whole pounds; sent to the API as piastres), `page` (1–20). Malformed values are dropped, never sent on (`src/lib/catalog/search-params.ts`). A variant or year without its generation is ignored; a reversed price range is swapped.
  - Search box: a plain GET form with suggestions (`<datalist>` of common part names, a draft list in `src/lib/catalog/suggestions.ts`). It keeps the URL's vehicle; on a fresh page it uses the buyer's active vehicle and says so ("For your vehicle: …"), so the vehicle is always visible in the URL.
  - Filters: vehicle (the buyer's garage; a shared link's vehicle stays selected as "Chosen vehicle"), part type (category tree, children indented), condition, price from/to. A GET form too; `src/proxy.ts` redirects its submission to the clean URL (empty fields removed, `vehicle=g~v~y` split up), so the URL in the address bar is the one to share. "Clear filters" keeps the text.
  - Results: one card per part with name (link to the part page), "From" lowest price, number of offers, conditions on offer, and how it fits the chosen vehicle (exact, generation, check the engine). Previous/next page links. On phones the results come before the filters, with a "Filters" link to jump down.
  - States: nothing typed yet (hint), API failure (alert), nothing found (part request).
- **Part request** (empty results): "Request this part" with the search text, optional details, and the search's vehicle and category sent along (`POST /v1/me/part-requests`, Backend B10b). Signed-out buyers get "Sign in to send a request", which comes back to the same search. The 10-open-requests limit has its own message.
- **Part page** (`/{locale}/parts/{partId}`, public, indexable):
  - Category link (to a search in that category), name, description, offers, part numbers (monospace, brand, Original/Aftermarket), specifications (plain values only), and the vehicles it fits with years, engine and confidence (Confirmed ≥ 80, Likely ≥ 50, Needs checking below; `ConfidenceBadge`).
  - Offers: shop, area, price, condition, "In stock" or "Only n left" (n ≤ 2; the API never says more than 10), warranty, shop notes, photos (signed API links, lazy-loaded), and "Online ordering coming soon" until F7. The API returns only buyable offers (verified shop, active branch, in stock), so nothing unbuyable is shown.
  - Metadata in both languages: title, description with the part numbers, canonical, `hreflang` for ar/en, Open Graph, Twitter. Structured data: schema.org `Product` with `mpn` (OEM number) and an `AggregateOffer` in EGP (low/high price, count), written in the offers boundary because it carries prices.
  - Unknown part: the not-found page. With Cache Components the shell is sent before the part is looked up, so the status is 200 with `noindex` (Next.js docs, loading.md "Status codes"); search engines do not index it.
- **Caching:** categories (`cacheLife("hours")`) and part details (`"minutes"`) are cached with `'use cache'`; offers and search results are fetched per request (prices and stock). Both pages prerender a static shell and stream the rest.
- **Header:** "Search" link in the app header and the landing header.
- **API:** `GET /v1/search`, `GET /v1/catalog/categories`, `GET /v1/catalog/parts/:id`, `GET /v1/catalog/parts/:id/offers`, `POST /v1/me/part-requests`, photos from `GET /v1/files/…` (CSP `img-src` now includes the API origin).
- **Also changed:**
  - `src/proxy.ts` no longer runs for link prefetches (matcher `missing: next-router-prefetch`). A late prefetch of an `/ar` link could set the language cookie back after the buyer switched to English (a flaky e2e found it).
  - The language switch streams in on dynamic routes (`usePathname` is request data there); until then it links to the other language's home page.
  - The vehicle picker's Arabic summary uses "، " instead of "·", which reads as a zero in Arabic fonts.
  - Shared e2e accessibility helper (`e2e/a11y.ts`) waits for streamed content and the title before running axe (two flaky axe runs found it).
- **Not here:** distance filter (needs buyer location and shop coordinates; no API yet), shop ratings and delivery estimates (B11/B12), part photos from the catalog (`imageKeys` are not served yet), slugs in part URLs (the API looks parts up by id).

## Plan

1. ~~Search page and URL-driven filters.~~
2. ~~Part page with metadata and structured data.~~
3. ~~Part request form.~~

## Acceptance criteria

- [x] Filters are reflected in the URL and shareable. Evidence: e2e "English: search, filter by URL, open the part" (Apply leads to `?q=brake&condition=new&maxPrice=900`; the same URL opened fresh shows the same filters and results); "a signed-in buyer's search uses their active vehicle, in the URL"; proxy unit tests for the clean redirect; `search-params` round-trip tests.
- [x] Part pages are indexable with correct metadata in both languages. Evidence: e2e "ar/en: title, description, canonical, languages and structured data" (no `noindex`, canonical and both `hreflang` links, `AggregateOffer` with `lowPrice` 420.50; in `<head>` for HTML-limited bots, streamed for Googlebot).

## Tests

- Unit: `search-params.test.ts` (parsing, dropping bad values, vehicle value, piastres, URL round trip, clean query); `proxy.test.ts` (search redirect).
- Component: `search.test.tsx` (search box, filter form states, results with fit/no offers/pagination, part request signed out/sent/limit); `OfferList.test.tsx` (offer states, photos, low stock, confidence levels); vehicle picker Arabic summary.
- Playwright (`e2e/search.spec.ts`, mock API with catalog, offers, search and part requests): search → filters → part page in English and Arabic (RTL, language switch keeps the part), garage vehicle filter, active vehicle in the URL, unknown part, metadata for bots, `noindex` on search, empty state → sign in → part request, search and filters with the app's JavaScript blocked, axe on each page. Checked by eye at 360 px and 1280 px.

## Open questions

- Should search also list catalog parts no shop has in stock (the API supports `includeUnavailable`)? Now only parts with offers are shown, so a known part with no offers leads to a part request.
- Specification labels: part attributes are free-form keys (`position`, `material`) shown as they are, in English, on Arabic pages too. They need translated labels from the catalog (Backend).
- Suggestions list and the Arabic/Franco wording are drafts for Mahmoud.
- Who answers part requests (Backend B10b, open).
