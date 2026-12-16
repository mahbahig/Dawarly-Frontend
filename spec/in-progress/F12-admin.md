# F12: Admin panel

**Status:** Planned · **Repo:** Frontend · **Depends on:** F4, Backend B15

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

## Acceptance criteria

- [ ] Non-admins get 404 on every admin route.
- [ ] Second-approver flow cannot be completed by the same person.

## Tests

- Playwright: verification, reconciliation with two admins, non-admin access.

## Open questions

- None yet.
