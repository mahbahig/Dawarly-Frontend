# F9: Shop orders and mechanic orders

**Status:** Planned · **Repo:** Frontend · **Depends on:** F8, Backend B11

## Summary

Shops receive sub-orders, confirm or reject them, and hand parts to riders; mechanics order for customers.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Incoming orders with sound and badge; confirm stock or reject with a reason.
- Pickup code to give the rider; status updates live.
- Mechanic: create a job for a customer vehicle, order parts linked to it.

## Plan

1. Orders list and detail, live updates.
2. Confirm and reject actions.
3. Mechanic job pages.

## Acceptance criteria

- [ ] Confirm and reject are idempotent and show API errors.
- [ ] New orders appear without refresh.

## Tests

- Playwright: confirm, reject, live update, mechanic order.

## Open questions

- None yet.
