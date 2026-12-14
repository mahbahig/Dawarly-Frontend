# F5: Buyer garage and vehicle picker

**Status:** Planned · **Repo:** Frontend · **Depends on:** F4, Backend B6

## Summary

Buyers save their cars and motorcycles and pick one as the active vehicle for search.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Vehicle picker: type, make, model, year/generation, engine variant, with search inside each step.
- My garage list: add, rename, remove, set active.
- Active vehicle shown in the header and used by search.

## Plan

1. Vehicle picker component (works without sign-in; saving needs sign-in).
2. Garage pages and API calls.

## Acceptance criteria

- [ ] Picker usable on a 360 px wide screen and by keyboard.
- [ ] Active vehicle persists across sessions.

## Tests

- Component: picker steps and search.
- Playwright: add, set active, remove.

## Open questions

- None yet.
