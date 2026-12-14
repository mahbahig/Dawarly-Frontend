# F7: Cart, checkout (COD) and order tracking

**Status:** Planned · **Repo:** Frontend · **Depends on:** F6, Backend B11

## Summary

A cart with offers from several shops; checkout splits into one sub-order per shop; payment is cash on delivery.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Cart groups items by shop and shows delivery fee per sub-order as returned by the API.
- Checkout: address (Alexandria areas), phone, COD summary, confirm. Totals come from the API only.
- Checkout sends an idempotency key; double clicks never create two orders.
- Order page: status per sub-order (waiting for shop, confirmed, rider on the way, delivered, rejected, returned), delivery code to give the rider.
- Mechanics can attach the order to a customer job.

## Plan

1. Cart page and mini cart.
2. Checkout flow with address form.
3. Order list and order detail with polling or WebSocket updates.

## Acceptance criteria

- [ ] Price changes or stock loss at checkout are shown clearly and need re-confirmation.
- [ ] No totals are computed in the browser.
- [ ] A user cannot open another user's order URL (404).

## Tests

- Component: cart grouping, checkout states.
- Playwright: search to order, double submit, price change, other user's order.

## Open questions

- None yet.
