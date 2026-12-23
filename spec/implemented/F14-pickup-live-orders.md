# F14: Pickup orders, live shop orders, invitation-only shops, Carbon palette

**Status:** Implemented (2026-12-23) · **Repo:** Frontend · **Depends on:** Backend B22 · **Builds on:** F7, F9, F12

Mahmoud (2026-12-23): buyers (mechanics or car owners) order on the site and collect at the shop; shops are invitation only; the shop dashboard gets new orders without a refresh. Landing and palette redone to match.

## Buyer

- **Cart and checkout.** Pickup is the default whenever the API offers it (`cart.fulfilment.methods`): no delivery fee, the API's `pickupTotalPiastres` is shown and sent as `expectedTotalPiastres`, and checkout asks only who will collect (name, phone). Delivery fields and a method choice appear only when the API also offers delivery.
- **Order page.** Per shop a pickup ticket (`PickupTicketCard`): branch name and address (area in the reader's language), directions (map link from the branch's coordinates, else its address) and call buttons, the 6-digit code on the stub while the shop holds the order, "pay at the shop" with the amount. Four-step track for pickup (`OrderSteps fulfilment="pickup"`). Live over `/me/notifications/stream`.

## Shop

- **Orders list.** Tabs as the counter works: to confirm, preparing, ready to collect, all. Live over `/orgs/:orgId/notifications/stream` (`LiveUpdates`): each event re-reads the page, `new_order` chimes, a toast shows the notification; a status dot says whether the stream is connected. While it is down: reconnect with backoff after renewing the session, plus a 20 s poll.
- **Order page.** Who is collecting (name, phone, call), then the one next action: confirm (or reject) → mark ready → hand over (code input; wrong codes show the tries left; locked shows the support message). Cancel when ready offers "the buyer did not come" first.

## Admin

- **Invite a shop** (`/admin/shops/invite`, button on the shops queue): owner's mobile, shop, first branch → `POST /v1/admin/shops`. Super admins can then make a one-time sign-in link for the owner.
- The landing's shop form is now "request an invitation" (a shop lead, B5).

## Landing and palette

- Hero "order online, collect at the shop" with the search and an example pickup ticket (one load animation: progress fills, stamp lands; static under reduced motion). How it works in four numbered steps; mechanics band; shops section: invitation only, what the dashboard does, request form and "invited already? sign in". Riders and delivery removed from the landing, header and footer.
- Palette "Carbon" (`globals.css`): graphite shell and indigo brand (`#2b3a92` light, `#9daeff` dark); contrast checked (brand on white 9.9:1).

## Fixes found on the way

- The rider offer stream URL lacked `/v1`, so it always fell back to polling (`OfferFeed`); now built with `buildUrl`.
- A shop without a phone (allowed by the API) broke every page (`MyOrganizationSchema.phone` is now nullable).

## Evidence

- Unit: `orders.test.tsx` (pickup cart, pickup checkout body and total, switching to delivery), `shop/pickup.test.tsx` (confirm, ready, hand over with format check and tries left, `not_collected` cancel). Vitest 28 files, 245 tests.
- Playwright (mock API now serves the SSE streams and the pickup routes): `shop-orders.spec.ts` "pickup (B22)…" (who collects, prepare, ready, wrong code then right code, axe) and "new orders are pushed live (SSE)…" (must arrive within 8 s; the fallback poll is 20 s). Landing, rider and disputes specs updated. 277 passed, 7 skipped, desktop and phone.
- Two browsers against the real local API, light and dark: the order appeared on the open shop list without a reload, the buyer page followed confirm → ready → collected live, a wrong code was refused and the right one closed the order.

## Open

- Pickup reminders and auto-cancel wait on the Backend.
