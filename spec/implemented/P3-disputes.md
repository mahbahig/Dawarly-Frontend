# Platform Phase 3: marketplace disputes (web)

**Status:** Done (attachments and the rider's side come later) · **Repo:** Frontend · **Depends on:** F7, F9, Backend platform Phase 3 (`spec/platform/SUPPORT_AND_DISPUTES.md` §2)

## Summary

A buyer or a shop reports a problem with one shop's part of an order; Dawarly mediates and decides. Each side talks to Dawarly only.

## Documentation

- Buyer:
  - the order page offers "Report a problem" on each shop's part once the shop has answered it (not while waiting for the shop; the buyer can cancel then). With a dispute open, it links to it instead;
  - `/disputes` (linked from Help) and `/disputes/:id`: the conversation with Dawarly, "Who reads this", the decision once made. When Dawarly waits for the buyer, the reply box leads the page.
- Shop (`orders.read` reads, `disputes.respond` opens and answers; the sidebar shows "Disputes" with `orders.read`):
  - the order page has a Disputes section listing the order's disputes and "Report a problem with this order";
  - `/shop/:orgId/disputes` and `/shop/:orgId/disputes/:id`, the same view as the buyer's. Staff without `disputes.respond` read only.
- Control Plane (`disputes.manage`, any admin): `/admin/disputes` inbox (status, priority, problem, reviewer filters) and `/admin/disputes/:id`:
  - both sides' accounts, where each message went ("To buyer", "Internal note"), the buyer and the shop, the order's money;
  - "Write to" Buyer, Shop, Both or Internal note, chosen before writing; the button names the recipient and an internal note turns the box amber;
  - status (under review, waiting for a party), priority, assign to me, escalate with a reason (confirmed);
  - decide: resolve or close without action, what was decided, a summary both sides read, and money as "Charge the shop", "Credit the shop" or "Credit the rider" in EGP. Money only requests a ledger adjustment for a second admin; the confirmation says so.
- Notification links carry no shop id: `/shop/orders/:id` and `/shop/disputes/:id` find the person's shop that has it and forward there.

## Acceptance criteria

- [x] Neither side ever sees the other's description or messages, nor staff notes.
- [x] One open dispute per side and order; decided disputes take no more messages.
- [x] Money is never moved from the dispute page, only requested.
- [x] Arabic right to left on a phone without overflow; no serious accessibility violations.

## Tests

- Playwright `e2e/disputes.spec.ts`: buyer report from the order (none while pending), staff note vs message to the buyer and "waiting for your answer", a decision with money, a shop report in Arabic, someone else's dispute not found.
- Mock API: disputes kept globally with per-party views; `POST /__test/buyer-orders` gives a buyer an order in a chosen status.
