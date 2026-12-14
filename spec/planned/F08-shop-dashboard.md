# F8: Shop dashboard: verification, offers, stock import

**Status:** Planned · **Repo:** Frontend · **Depends on:** F4, Backend B8, B9

## Summary

Shops get verified, manage offers and bring stock in from Excel/CSV or Google Sheets.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Verification: upload commercial register and tax card; see status.
- Offers: list, filter, create, edit, set quantity to 0; photos required for used parts.
- Import: upload CSV/XLSX or connect a Google Sheet, map columns once, see each run's results (matched, unmatched, errors).
- Organization switcher for users in more than one shop.
- Staff management for owners.

## Plan

1. Dashboard layout with side navigation.
2. Offer pages and photo upload.
3. Import wizard and run history.

## Acceptance criteria

- [ ] Unverified shops see why they cannot publish.
- [ ] Import errors are shown per row.
- [ ] Shop A can never open shop B's pages (404).

## Tests

- Component: import mapping, offer form.
- Playwright: verify flow, create offer, import sample files, cross-shop URL check.

## Open questions

- None yet.
