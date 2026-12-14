# F10: Shop data export

**Status:** Planned · **Repo:** Frontend · **Depends on:** F8, Backend B14

## Summary

Shop owners export products and stock, orders, customers and invoices as CSV, Excel, JSON or PDF.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Pick dataset, format and date range; the export runs in the background.
- Export history with status and an expiring download link.
- Only owners and staff with the export permission see the page.

## Plan

1. Export form and history list with polling.

## Acceptance criteria

- [ ] Users without permission cannot see or start exports.
- [ ] Expired links show a clear message.

## Tests

- Playwright: start export, download link, permission check.

## Open questions

- None yet.
