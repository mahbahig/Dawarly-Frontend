# F11: Rider app (mobile web)

**Status:** Planned · **Repo:** Frontend · **Depends on:** F4, Backend B13

## Summary

Riders go online, receive job offers, accept, pick up, deliver and see their wallet, on a phone browser.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Online/offline toggle with location permission explained.
- Live job offer card with pickup area, drop-off area, fee, cash to pay the shop, countdown, accept.
- Active job: navigate links, pickup proof (photo or shop code), buyer delivery code, rejection and return flow.
- Buyer phone and address visible only during the active job.
- Wallet: today's jobs, cash held, fees earned, settlement history.

## Plan

1. Rider layout optimised for one hand and outdoor use (48 px targets).
2. WebSocket connection with reconnect.
3. Camera capture for pickup photos.

## Acceptance criteria

- [ ] Offer countdown and acceptance work on a slow 3G profile.
- [ ] Contact details disappear when the job ends.
- [ ] Works on current Android Chrome and iOS Safari.

## Tests

- Playwright (mobile profiles): offer, accept, pickup, deliver, reject and return, privacy check.

## Open questions

- None yet.
