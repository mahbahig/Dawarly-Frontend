# F12: Admin panel

**Status:** Done (2026-12-16) · **Repo:** Frontend · **Depends on:** F4, Backend B15

## Summary

Dawarly staff verify shops and riders, curate the catalog and fitment, moderate, resolve disputes, reconcile rider cash and review leads.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- 2FA required for admins.
- Queues: shop verification, rider verification, unmatched import rows, flagged listings.
- Reconciliation: each rider's expected vs handed-over cash; money actions need a second approver.
- Leads list from the landing page.

## Plan

1. Admin layout, queues, detail pages, approvals.

## As built (2026-12-16)

Every page starts with `adminGate` (signed out: sign-in; not an admin: not found; no 2FA this session: the 2FA gate). The API enforces all of it again.

- `/admin/shops`, `/admin/shops/[id]`: verification queue and detail; verify, reject or suspend (reasons go to the shop).
- `/admin/riders`: add by phone, suspend (with a reason) or reactivate.
- `/admin/deliveries`: jobs no rider took (assign one), locked handover codes (unlock).
- `/admin/money`: settlements and corrections waiting for a second admin. The admin who asked sees a disabled Approve and why (the API also refuses: `SECOND_APPROVER_REQUIRED`); anyone may reject.
- `/admin/money/balances?view=riders|shops|platform`: riders as one row (cash held from `rider_cash`, owed to the rider from `-rider_wallet`), shops' commission owed, Dawarly's own accounts. Settle (prefilled with the balances; note 3–500) and Correct (increase or decrease, reason) ask for approval.
- `/admin/money/history?status=approved|rejected`, `/admin/money/reconciliation` (last 10 runs with any mismatches; Run now).
- `/admin/leads?type=`: landing-page sign-ups; Download CSV fetches `GET /v1/admin/leads/export` with the session (the export is audited).
- `/admin/audit`: newest first; filter by action (a list of plain names for every audit action), target id, Cairo dates, and by person or target from a row; details show before, after and metadata.
- Backend additions for these pages: owner names and phones on ledger lists (c01a38f), `actorPhone` on audit search (574dc8e).

## Acceptance criteria

- [x] Non-admins get 404 on every admin route (`e2e/admin-ops.spec.ts`).
- [x] Second-approver flow cannot be completed by the same person (`e2e/admin-money.spec.ts`, two admins sharing one mock money world).

## Tests

- Playwright: verification, reconciliation with two admins, non-admin access. `e2e/admin-ops.spec.ts` and `e2e/admin-money.spec.ts` (16 tests, desktop and phone, axe on each page).
- Not built (no API yet): rider verification documents, unmatched import rows, flagged listings, catalog and fitment curation.

## Open questions

- None yet.
