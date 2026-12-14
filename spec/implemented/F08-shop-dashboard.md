# F8: Shop dashboard: verification, offers, stock import

**Status:** Implemented (document upload waits on the Backend) · **Repo:** Frontend · **Depends on:** F4, Backend B8, B9

## Summary

Shops get verified, manage offers and bring stock in from Excel/CSV or Google Sheets.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Verification: upload commercial register and tax card; see status.
- Offers: list, filter, create, edit, set quantity to 0; photos required for used parts.
- Import: upload CSV/XLSX or connect a Google Sheet, map columns once, see each run's results (matched, unmatched, errors).
- Organization switcher for users in more than one shop.
- Staff management for owners.

Built in part 1 (2026-12-14):

- **Dashboard** `/shop/:orgId`, with the shop name, role and verification badge, a shop switcher for people in several shops, and side navigation. `/shop` lists the person's shops, each opening its dashboard.
- **Verification.** The overview explains each status (pending, verified, rejected, suspended) and what it means for buyers. Uploading the commercial register and tax card waits on a Backend endpoint (B15 open item); for now the Dawarly team checks them outside the app.
- **Offers** `/shop/:orgId/offers` (`GET /v1/orgs/:orgId/offers`): active or archived tabs, search, "More" for the next page. Each offer shows whether buyers see it and, if not, why, from the API's `listing.blockers`: shop not verified, archived, out of stock, not matched to a catalog part, needs a photo, branch inactive.
- **New and edit** `/shop/:orgId/offers/new` and `/:offerId` (`POST`, `PATCH`).
  - Fields: title, branch, catalog part (search as you type, `GET /v1/search?includeUnavailable=true`), part number, SKU, condition, price in pounds (Arabic digits and decimal comma accepted, sent as whole piastres), quantity, warranty days, notes.
  - Quick actions: out of stock (quantity 0), archive, restore. Offers are never deleted.
  - Imported offers say that the next import may change them.
- **Photos** (`POST …/photos` multipart, `DELETE …/photos/:id`): JPEG, PNG or WebP up to 8 MB (checked here too, to answer sooner); used and refurbished parts need one to be shown.
- **Access.** Pages of a shop the person is not in show the not-found page (status 200 with `noindex`, as elsewhere). The new-offer page is not found for staff without `offers.write`, and edit controls are hidden for them; the API enforces both.

Built in part 2 (2026-12-14):

- **Stock import** `/shop/:orgId/imports` (Backend B9). Sources are listed with their kind, last import, and whether they are paused.
- **New source** `/imports/new` (`POST …/sync-sources`).
  - Name, kind (upload a file, or a Google Sheet link, checked to be docs.google.com), branch, and the condition to use when the file does not say.
  - Columns are mapped once: each field gets the header from the shop's first row. For CSV files the headers are read in the browser (first 64 KB; quotes, BOM, comma, semicolon or tab), and likely columns are pre-filled from English and Arabic names. Excel headers are typed, because reading XLSX in the browser would need a new library.
  - The four required fields, and one column per field, are checked before sending.
- **A source** `/imports/:sourceId`.
  - Upload a CSV or XLSX (up to 5 MB, checked here too), or "Read the sheet now" for sheets; pause and resume.
  - Its imports: status, trigger, file, and new, updated and error counts, or why it failed. The page re-reads itself every 3 seconds while an import is waiting or running.
- **A run** `/imports/runs/:runId`.
  - All eight counts.
  - The failure, in words, for every code the API sends (file too large, missing columns, too many errors so nothing changed, sheet not shared, …).
  - **Errors row by row**: line, field (with the shop's column header), and the problem in words. If there are more than 200, it says how many are shown.

Built in part 3 (2026-12-14):

- **Staff** `/shop/:orgId/staff` (`GET`, `POST`, `PATCH`, `DELETE …/members`).
  - Everyone with `members.read` sees the members: name or phone, role, since when, and "You".
  - Owners (`members.manage`) can add someone by phone with a role (the number is normalised; they sign in or sign up with it), change roles, and remove people after a confirm step.
  - The API's rules are shown in words: a shop keeps at least one owner (`LAST_OWNER`); `ALREADY_MEMBER`.
  - The "Staff" link is only shown to people who can open the page.

Open: uploading the commercial register and tax card needs a Backend endpoint (B15 open item). Until then the overview says the Dawarly team checks them.

## Plan

1. Dashboard layout with side navigation.
2. Offer pages and photo upload.
3. Import wizard and run history.

## Acceptance criteria

- [x] Unverified shops see why they cannot publish. (Overview, and the blockers on every offer.)
- [x] Import errors are shown per row. (Run page: line, column, problem.)
- [x] Shop A can never open shop B's pages (404). (Not-found page; status 200 as with Cache Components elsewhere.)

## Tests

- Component: import mapping, offer form. `src/components/shop/shop.test.tsx` (offer form, prices in pounds) and `imports.test.tsx` (CSV headers, guesses, source form).
- Playwright: verify flow, create offer, import sample files, cross-shop URL check. `e2e/shop.spec.ts` (verification shown, offer with photo, archive, staff, not found for others, Arabic, no sideways scroll) and `e2e/imports.spec.ts` (mapping from a CSV, row errors, too many errors, pause), on desktop and phone with axe.

## Open questions

- None yet.
