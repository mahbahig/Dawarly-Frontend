# F10: Shop data export

**Status:** Done (offers and orders; customers, invoices and PDF wait on the Backend) · **Repo:** Frontend · **Depends on:** F8, Backend B14

## Summary

Shop owners download their offers or orders as CSV, Excel or JSON.

## Documentation

- `/shop/:orgId/exports`, for owners only (`exports.run`); the sidebar link "Export data" shows only to them. Others get "not found".
- New export (`POST /v1/orgs/:orgId/exports`):
  - "What to export" is two cards that say what the file holds: Offers (one row per offer) or Orders (one row per part sold), and that buyers' names, phone numbers and addresses are never included;
  - file type: CSV, Excel (default) or JSON;
  - for orders, an optional From and To date (Cairo days); empty means all orders.
  - Too many exports at once (`EXPORT_LIMIT`, 429) shows a message to wait.
- Recent exports (`GET /v1/orgs/:orgId/exports`, the latest 20):
  - what was exported, the date range, the number of rows, when it was asked for, and a status: Waiting, Preparing, Ready, Failed (with why: too many rows, or something went wrong), Deleted;
  - the page re-reads itself every 5 seconds while an export is waiting or being prepared;
  - "Download" asks for the export (`GET /v1/orgs/:orgId/exports/:id`) to get a fresh link at the click, because links last minutes; a file deleted meanwhile says so and refreshes;
  - files are deleted 24 hours after they are ready; a deleted or failed export has "Prepare again" with the same choices.
- File type names are not translated (`FORMAT_LABEL`); dates use `formatDay`, which never shifts a calendar day across time zones.

## Acceptance criteria

- [x] Users without permission cannot see or start exports.
- [x] Expired links show a clear message.

## Tests

- Playwright `e2e/exports.spec.ts`: an orders export with a date range becomes ready by itself and downloads; offers have no date range, a deleted file is prepared again; a failed export says why; a manager sees no link and gets "not found"; Arabic right to left on a phone without overflow; accessibility checks.
- Mock API: exports per owner phone, ready after about a second; `POST /__test/shop-role`, `/__test/exports/fail-next` and `/__test/exports/expire`.
- Unit: `formatDay`.
