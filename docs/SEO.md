# SEO

What the website does for search engines, why, and what to do at launch.
Status words: **Implemented** (in code and tested), **Launch** (a step for the
person launching), **Future**.

## 1. One URL per page, Arabic first (Implemented)

- The language is never in the URL. `proxy.ts` reads the `dawarly_locale`
  cookie (Arabic when there is none, never `Accept-Language`) and rewrites
  clean URLs to `app/[locale]`. Old `/ar/…` and `/en/…` links get a 308 to the
  clean URL.
- Crawlers send no cookie, so they see and index the Arabic page. English is
  the same URL for people who chose it.
- **Accepted limitation:** English cannot be indexed separately, and there is
  no `hreflang` because there are no alternate URLs to point to (adding fake
  ones would be worse than none). Canonicals are the clean URLs. Recorded in
  `architecture.md` ("SEO consequences").

## 2. What is indexed (Implemented)

| Page | Indexed | Canonical | Notes |
|---|---|---|---|
| `/` landing | yes | `/` | Organization and FAQPage JSON-LD; Open Graph |
| `/parts/[id]` | yes, when the part exists | `/parts/[id]`, no query | Product JSON-LD with AggregateOffer from the listed offers only; unknown or malformed ids are a real 404 (proxy) |
| `/search` | no (`noindex, follow`) | `/search` | Result pages are thin and endless; crawlers still follow links to parts |
| `/login` | no | | |
| Signed-in areas (`/home`, `/account`, `/admin`, `/cart`, `/checkout`, `/garage`, `/orders`, `/shop`) | no (`noindex, nofollow` on the layout) | | Also disallowed in robots.txt |

Structured data comes from real data only (`components/seo/JsonLd.tsx` is the
one place that writes JSON-LD). No ratings, reviews or stock claims we do not
have.

## 3. robots.txt and sitemap.xml (Implemented)

- `app/robots.ts`: allow `/`; disallow the private areas (from
  `lib/auth/private-areas.ts`, the same list the proxy guards), `/login` and
  `/dev/`; points to the sitemap.
- `app/sitemap.ts` (built in `lib/seo/sitemap.ts`): the landing page plus every
  part buyers can order now, from the API's `GET /v1/catalog/sitemap` (parts
  with at least one offer passing the database's `public_listing` policies:
  verified shop, active branch, active, in stock, matched, photo when used).
  Hidden offers, unverified or suspended shops and parts without offers never
  appear. Built at request time (not at build, so a build without the API
  cannot ship an empty sitemap); up to 50,000 URLs (10 pages of 5,000); when the
  API cannot answer it still lists the landing page.
- `NEXT_PUBLIC_SITE_URL` must be the public origin (for example
  `https://dawarly.com`): it is used for the sitemap's absolute URLs, the
  robots `Sitemap:` line and canonicals.

**Future:** a sitemap index when listed parts pass 50,000; per-category pages
once they exist.

## 4. Tests (Implemented)

- `e2e/seo.spec.ts`: robots rules and sitemap line; the sitemap lists exactly
  the landing page and listed parts, with no language paths or `hreflang`;
  canonicals without query strings; `noindex` on search and sign-in; real 404
  for unknown parts.
- `src/lib/seo/sitemap.test.ts`: paging, the 50,000 cap, API down or malformed.
- Backend `test/e2e/offers.e2e-spec.ts`: the sitemap endpoint lists listed
  parts only and drops a suspended shop's parts.
- `e2e/i18n.spec.ts`: one URL per page, language switching keeps the URL.

## 5. Search Console checklist (Launch)

1. Set `NEXT_PUBLIC_SITE_URL` to the production origin and deploy.
2. Open `https://<origin>/robots.txt` and `https://<origin>/sitemap.xml`: the
   sitemap must list real part pages with the production origin.
3. Add a **Domain property** for the domain in Google Search Console and verify
   it with the DNS TXT record (needs access to the domain's DNS).
4. Submit `https://<origin>/sitemap.xml` under *Sitemaps*.
5. URL Inspection on `/` and one part page: "URL is on Google" or "can be
   indexed"; the rendered HTML is Arabic and the canonical is the URL itself.
6. After a few days check *Pages* (indexing): private areas should show as
   "Blocked by robots.txt" or "Excluded by noindex", which is intended.
7. Check *Enhancements*: Product and FAQ structured data without errors.
8. Optional: the same for Bing Webmaster Tools (it can import from Search
   Console).

These steps need the production domain and accounts; nothing here was done
from development.
