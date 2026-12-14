# F8: Shop dashboard: verification, offers, stock import

**Status:** In progress (part 1: dashboard and offers) · **Repo:** Frontend · **Depends on:** F4, Backend B8, B9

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

Still to build: stock import (upload, Google Sheet, mapping, runs with per-row errors), staff management, document upload (needs the Backend first).

## Plan

1. Dashboard layout with side navigation.
2. Offer pages and photo upload.
3. Import wizard and run history.

## Acceptance criteria

- [x] Unverified shops see why they cannot publish. (Overview, and the blockers on every offer.)
- [ ] Import errors are shown per row.
- [x] Shop A can never open shop B's pages (404). (Not-found page; status 200 as with Cache Components elsewhere.)

## Tests

- Component: import mapping, offer form.
- Playwright: verify flow, create offer, import sample files, cross-shop URL check.

## Open questions

- None yet.
