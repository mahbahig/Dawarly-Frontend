# F9: Shop orders and mechanic orders

**Status:** Done (mechanic job pages wait on the shop ERP) · **Repo:** Frontend · **Depends on:** F8, Backend B11, B13

## Summary

Shops receive sub-orders, confirm or reject them, and hand parts to riders; mechanics order for customers.

## Documentation

- `/shop/:orgId/orders` (needs `orders.read`; the sidebar link shows only then):
  - "To confirm" (`GET /v1/orgs/:orgId/sub-orders?status=pending_shop`) and "All" tabs; a table on wide screens, cards on phones.
  - The page re-reads itself every 15 seconds while visible, so new orders appear without a reload; a short chime plays when the number waiting goes up (Web Audio, no file; browsers may stay silent until the page was clicked once).
  - The overview's "Orders waiting for you" figure links here.
- `/shop/:orgId/orders/:subOrderId`:
  - the parts to prepare, the items total, Dawarly's commission and what the shop receives; never the buyer's name, phone or address;
  - confirm (`POST …/confirm`) or reject with a reason and an optional note (`POST …/reject`); a confirmed order can be cancelled the same way (`POST …/cancel`). Buttons lock while a request is out; a 409 (`ORDER_STATUS_CONFLICT`) says the order changed and reloads it. Only `orders.manage` sees the buttons;
  - the delivery (`GET /v1/orgs/:orgId/delivery-jobs`): finding a rider, the rider's vehicle, the pickup code to tell the rider at the counter, picked up, delivered;
  - a refused part coming back: "I received the return" (`POST /v1/orgs/:orgId/delivery-jobs/:jobId/receive-return`).
- Mechanics order for a customer by typing their job or customer number in checkout's "reference" (F7, B11). Job records come with the shop ERP.

## Acceptance criteria

- [x] Confirm and reject are idempotent and show API errors.
- [x] New orders appear without refresh.

## Tests

- Playwright `e2e/shop-orders.spec.ts`: confirm and pickup code, reject with a reason, a new order appearing without a reload, receiving a return, Arabic right to left on a phone without overflow, and a buyer getting "not found".
- Mock API: sub-orders and delivery jobs per owner phone, made with `POST /__test/shop-orders` and moved with `POST /__test/shop-orders/:id/job`.

## Open questions

- Mechanic job pages (a customer's vehicle and the parts ordered for it) wait on a Backend job record (B11 open item: the shop ERP).
- Live updates poll every 15 seconds; a push channel (WebSocket or server-sent events) would need a Backend endpoint.
