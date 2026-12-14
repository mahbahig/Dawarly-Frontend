# F7: Cart, checkout (COD) and order tracking

**Status:** Implemented · **Repo:** Frontend · **Depends on:** F6, Backend B11

## Summary

A cart with offers from several shops; checkout splits into one sub-order per shop; payment is cash on delivery.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

What was built (2026-12-14):

- **Add to cart.** Each offer on a part page has a quantity (up to the stock shown, at most 10) and "Add to cart" (`PUT /v1/me/cart/items/:offerId`). The part page is public, so the session is checked on click: signed out, the buyer signs in and comes back to the part.
- **Cart** (`/cart`, `GET /v1/me/cart`).
  - One card per shop branch, using the API's `groups` (added to Backend B11 for this unit), with each shop's items, delivery fee and total.
  - Items with a problem (no longer sold, not enough stock) come first, and checkout is blocked until they are fixed.
  - Changing a quantity or removing an item shows the cart the API returns.
- **Checkout** (`/checkout`, `POST /v1/me/checkout`).
  - Fields: name, mobile (prefilled from the account, normalised), Alexandria area, address, and optional landmark, rider notes and "customer or job reference" for mechanics (`reference`).
  - The summary shows the API's totals; payment is cash on delivery.
  - One idempotency key per attempt: double clicks send one request, and a retry after a lost response reuses the key, so the API returns the same order.
  - `PRICE_CHANGED` shows the new total, reloads the cart and needs a new click, with a new key. `CART_CHANGED` points back to the cart.
- **Orders** (`/orders`, `GET /v1/me/orders`, 20 at a time with "Older orders").
- **Order page** (`/orders/:id`, `GET /v1/me/orders/:id`).
  - Each shop's part: status badge and steps, lines, delivery fee and total.
  - The delivery code to give the rider, shown only while the API sends it (a rider is on the way).
  - Cancel with a reason while waiting for the shop or confirmed (`POST …/sub-orders/:id/cancel`); who closed it and why.
  - The page re-reads itself every 20 seconds while anything can still change, and only while the tab is visible.
- **Navigation and access.** Cart and Orders are in the signed-in header. `/cart`, `/checkout` and `/orders` are private areas in the proxy, and each page also calls `requireUser`.
- **Errors.** The API error schema now keeps extra detail fields (`PRICE_CHANGED`'s new total, `CART_CHANGED`'s items); before, `CART_CHANGED` failed to parse.
- **Not built.** Updates over a WebSocket (polling instead), and attaching an order to a customer job beyond the free-text reference.

## Plan

1. Cart page and mini cart.
2. Checkout flow with address form.
3. Order list and order detail with polling or WebSocket updates.

## Acceptance criteria

- [x] Price changes or stock loss at checkout are shown clearly and need re-confirmation.
- [x] No totals are computed in the browser. (Every amount on these pages comes from the API; the cart's per-shop groups were added to the API for this.)
- [x] A user cannot open another user's order URL (404). The API answers 404, and the page shows the not-found UI with `noindex` and nothing of the order. The HTTP status is 200, because with Cache Components the shell is sent first (same as unknown parts, F6). A real 404 status would need a check in the proxy.

## Tests

- Component: cart grouping, checkout states. `src/components/orders/orders.test.tsx` (10 tests): grouping and API totals, problem items, changes, empty cart; validation, normalised phone, key reuse on retry, double submit, price change with a new key, lost stock.
- Playwright: search to order, double submit, price change, other user's order. `e2e/orders.spec.ts` (7 tests, desktop and phone): part page to order through sign-in, double click, price change, someone else's order, cancel and delivery code, Arabic, private routes. Axe on cart, checkout and order.

## Open questions

- None yet.
