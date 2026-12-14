# F5: Buyer garage and vehicle picker

**Status:** Implemented (2026-12-14; use in search arrives with F6) · **Repo:** Frontend · **Depends on:** F4, Backend B6

## Summary

Buyers save their cars and motorcycles and pick one as the active vehicle for search.

## Documentation

- **Vehicle picker** (`src/components/vehicles/VehiclePicker.tsx`): type → make → model → generation → year → engine → review, one step at a time with "Step n of 7", a summary of what is chosen, and Back.
  - Make and model steps have a search box that matches Arabic or English names, ignoring case, diacritics, أ/إ/آ, ة/ه, ى/ي and Arabic digits (`src/lib/vehicles/names.ts`).
  - Years come from the generation (newest first; a current generation runs to next year). The engine step offers "I don't know" and is skipped when a generation has no engines listed.
  - Every option is a button; focus moves to the new step's search box or heading. A failed list load shows "Try again".
  - Needs no sign-in (the tree endpoints are public); the caller decides what a finished choice does. It is used on the garage page now and will be reused by search (F6).
- **My garage** (`/{locale}/garage`, private): the user's vehicles (nickname or "Make Model Year", engine or "Engine not set", a "Current vehicle" badge), with "Use for search", "Name it" (nickname) and "Remove from garage" (asks first). Below, the picker saves to the garage. Changes call the API and then refresh the server-rendered list.
- **Header:** signed-in pages show "Current vehicle: …" under the header, linking to the garage. It streams in behind `<Suspense>`.
- **API:** `GET /v1/vehicles/makes|…/models|…/generations` from the browser; `GET/POST /v1/me/vehicles`, `PATCH /v1/me/vehicles/:id`, `POST /v1/me/vehicles/:id/activate`, `DELETE /v1/me/vehicles/:id` (Backend spec B06), with refresh-once on 401.
- **Also fixed:** at 360 px the signed-in header and the landing page's sign-up sections were wider than the screen. The header's links now take their own row on phones, and landing grids have an explicit single column.
- **Not here:** plate and mileage editing (the API supports them; no screen asks for them yet). Showing the active vehicle on public pages and filtering search by it come with F6.

## Plan

1. ~~Vehicle picker component (works without sign-in; saving needs sign-in).~~
2. ~~Garage pages and API calls.~~

## Acceptance criteria

- [x] Picker usable on a 360 px wide screen and by keyboard. Evidence: e2e "the picker works by keyboard on a 360 px screen, in Arabic" (keyboard only, and no horizontal overflow); component test "works with the keyboard alone"; manual 360 px run against the real API.
- [x] Active vehicle persists across sessions. Evidence: e2e "the active vehicle is still there after signing out and in again". The API stores it (B6).

## Tests

- Unit: search folding and matching, years of a generation.
- Component (`VehiclePicker.test.tsx`): full walk and the returned choice, search in both languages with focus, unknown engine and the skipped engine step, keyboard only, retry after a failed load.
- Playwright (`e2e/garage.spec.ts`, mock API with tree and garage): add a car and a motorcycle, set active, rename, remove with confirmation, persistence across sign-in, 360 px keyboard run, axe.

## Open questions

- None.
