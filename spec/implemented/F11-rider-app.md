# F11: Rider app (mobile web)

**Status:** Done (pickup photos wait on a Backend upload route) · **Repo:** Frontend · **Depends on:** F4, Backend B13

## Summary

Riders go online, receive job offers, accept, pick up, deliver and see their wallet, on a phone browser.

## Documentation

- Its own frame, `app/[locale]/(rider)/`: a dark top bar (brand, language, leave), one column, two tabs at the bottom (Work, Wallet), 48 px and larger targets, 18 px body text. `/rider` is a private area (proxy, robots). Signed-in people who are not active riders (`NOT_A_RIDER`) see where to apply (`/#riders`). The buyer home's rider card links here.
- `/rider`, Work, one task at a time:
  - **Offline:** what going online means for location (used only while online, deleted when going offline, never stored), then "Go online" (`PUT /v1/rider/availability`, then `PUT /v1/rider/location`). The browser asks for location after that explanation.
  - **Online:** the position is sent every 30 seconds while the page is open (`watchPosition`); without location a heartbeat keeps the rider online (presence lasts 5 minutes) and a note says offers may come from farther away. "Go offline".
  - **Offers:** pushed by server-sent events (`GET /v1/rider/offers/stream`) and also read every 4 seconds (`GET /v1/rider/offers`), as pushes may not pass every proxy or network. Each offer is a ticket: shop and pickup district to drop-off district, what the rider pays the shop, collects and earns, and the time left (a draining bar and the seconds written out). Accept (`POST …/accept`) or "Not this one" (`POST …/decline`). An ended offer leaves by itself; a taken one says so.
  - **Active job (assigned):** "Go to {shop}": address, call and map links, the cash to pay the shop, and the pickup code from the shop (`POST /v1/rider/jobs/:id/pickup`).
  - **Picked up:** "Take it to {buyer}": name, address, landmark, note, call and map; the cash to collect and the fee; the buyer's delivery code (`POST …/deliver`). "The buyer refuses the part": reason and the buyer's code (`POST …/refused`); a return job follows.
  - **Return:** "Take the part back to {shop}"; the shop confirms receipt (F9).
  - Wrong codes say how many tries are left; a locked handover says to call support.
- `/rider/wallet` (`GET /v1/rider/wallet`, `GET /v1/rider/jobs`): what the rider holds for Dawarly, what Dawarly owes them, today's deliveries, returns and fees, the cash limit per job, settlements, recent jobs.
- **Privacy:** buyer details come with the job only while it is active (the API's rule) and are only kept in the page's own data; after the handover the page reloads without them.
- **Permissions-Policy:** `geolocation=(self)` site-wide (see `next.config.ts`), because a page's policy is fixed when it first loads and riders arrive by in-app navigation.

## Acceptance criteria

- [x] Offer countdown and acceptance work on a slow connection: the countdown runs on the phone against the offer's end time; polling backs up the push.
- [x] Contact details disappear when the job ends.
- [ ] Works on current Android Chrome and iOS Safari: checked in Chromium at phone size only; real devices still to test.

## Tests

- Playwright `e2e/rider.spec.ts` (desktop and phone profiles, location granted): online, the position reaches the API, offer, accept, wrong then right pickup code, delivery, buyer details gone (also after reload and in the wallet); refusal and return; an expiring offer and one taken by another rider; going offline; wallet settlements; not a rider; Arabic right to left without overflow; accessibility checks.
- Mock API: riders are phones ending 3333; `POST /__test/rider/offer`, `/take`, `/settlement`, `/state`; codes 123456 (pickup) and 654321 (delivery).

## Not done

- Pickup photo: the Backend has no upload route for it; the shop's code is the proof.
- WebSocket: the Backend pushes with server-sent events, which the page uses.
