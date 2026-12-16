# F4: Auth: phone OTP sign-in and route guards

**Status:** Implemented (2026-12-14; rider and admin guards arrive with B13/B15) · **Repo:** Frontend · **Depends on:** F2, Backend B2

## Summary

Users sign in with their phone number and a one-time code; private areas require a session and the right role.

## Documentation

- **Sign-in** (`/{locale}/sign-in`, `src/components/auth/SignInFlow.tsx`):
  - First renews an existing session silently (`POST /v1/auth/refresh`); if that works, goes straight to `?next=`.
  - Step 1, mobile number: same rules as the API (`src/lib/phone.ts`), Arabic digits accepted, sent as `+20…`. Then `POST /v1/auth/otp/request`.
  - Step 2, code: 6 digits (Arabic digits accepted), `autocomplete="one-time-code"`, focus moves to it. "Send a new code" appears when the API's `resendAfterSeconds` has passed; "Change number" goes back. Then `POST /v1/auth/otp/verify`.
  - Errors: wrong code next to the field (`OTP_INVALID`); expired code, lockout (`OTP_LOCKED`), rate limit and network errors as an alert, in the user's language.
  - After sign-in, returns to `?next=` if it is a path inside the same locale (`safeNextPath`), otherwise the account page.
- **Account** (`/{locale}/account`): the signed-in phone, "Sign out" (`POST /v1/auth/logout`), "Sign out on all devices" (`POST /v1/auth/logout-all`, added to the Backend for this unit).
- **Shop area** (`/{locale}/shop`): lists the user's shops with role and verification status (`GET /v1/me/organizations`); a signed-in user without a shop sees "No shop is linked to your account" and a link to register one, never shop content. The dashboard itself is F8.
- **Guards:** `src/proxy.ts` (missing cookie → sign-in, 307) and `requireUser` / `getMyOrganizations` in `src/lib/auth/server.ts` (server-side, per request). See architecture.md "Sessions (F4)". Private pages are `noindex`.
- **Rider and admin areas:** not built yet; the API has no rider or admin roles until B13 and B15. Their pages will use the same helpers plus a role check.
- **Known gap:** the language switch keeps the path but drops `?next=` on the sign-in page.

## Plan

1. ~~API client functions for request, verify, refresh, logout, me.~~ (`src/lib/auth/api.ts`, `server.ts`)
2. ~~Sign-in pages and components.~~
3. ~~Server-side guard helper used by area pages.~~
4. ~~Handle refresh on 401 once, then sign out.~~ (`withSessionRefresh`; pages redirect to sign-in, which refreshes)

## Acceptance criteria

- [x] No token is readable from JavaScript. Evidence: e2e "no token is readable from JavaScript"; against the real API, both cookies are httpOnly and `document.cookie` has no token.
- [x] Signed-out users are redirected from every private area. Evidence: `src/proxy.test.ts` "private areas"; e2e for `/en/account`, `/ar/shop`, `/en/shop/orders` and a forged cookie.
- [x] A buyer without a shop membership cannot open shop pages. Evidence: e2e "a buyer without a shop cannot open the shop pages"; real API run showed the no-shop message.

## Tests

- Unit: `next-path.test.ts` (open-redirect cases), `api.test.ts` (refresh once then retry), `server.test.ts` (only the access cookie is forwarded; 401 vs outage), proxy.
- Component: `SignInFlow.test.tsx` (silent renewal, full sign-in with Arabic digits, bad phone, wrong/expired code, lockout, rate limit, resend timer, change number, code field starts empty).
- Playwright (`e2e/auth.spec.ts`, against `e2e/mock-api.mjs`): redirects, forged cookie, owner sign-in, buyer without shop, wrong code then success, Arabic lockout, sign out, sign out everywhere across two browsers, axe on sign-in and account in both languages.
- Manual against the real Backend (2026-12-14): redirect, sign-in with the dev code, httpOnly cookies, no-shop message, silent renewal after the access cookie was removed, sign out everywhere.

## Open questions

- None.

## As built: access links (2026-12-16)

For test deployments without SMS (Backend `ACCESS_LINKS_ENABLED`; off in production):

- A super admin makes a one-time link on **Administrators → Access link** for any mobile number (the account is created if needed). The link is `/login#access=<token>`, shown once, with **Copy link** and **Send on WhatsApp** (`wa.me/<number>`). A stale 2FA check asks for a code and retries, like every role change. A server with links off answers `ACCESS_LINKS_OFF`.
- `/login` reads `#access=<token>` (43 base64url characters; anything else is ignored), removes it from the address bar at once (the fragment never reaches a server log), checks it (`POST /auth/access-link/check`: masked number, new or existing account), then asks for a password (same rules as sign-up). Using it (`POST /auth/access-link`) signs members in and sends admins to the second step on the same page. A used, expired or unknown link shows "This link does not work any more" with a way back to sign in.
- Tests: `e2e/access-links.spec.ts` (link made and used once, admin second step, disabled account, unknown token, Arabic on a phone). Mock API: `MOCK_ACCESS_LINKS=off` answers 404.
