# F4: Auth: phone OTP sign-in and route guards

**Status:** Planned · **Repo:** Frontend · **Depends on:** F2, Backend B2

## Summary

Users sign in with their phone number and a one-time code; private areas require a session and the right role.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Phone input with +20 prefix and Egyptian mobile validation; OTP input with resend timer.
- Errors: wrong code, expired code, locked out, too many requests.
- After sign-in, return to the page the user came from.
- Guards: buyer pages need a session; shop pages need an organization membership; rider and admin areas need those roles. The API still enforces everything.
- Sign out everywhere clears the session.

## Plan

1. API client functions for request, verify, refresh, logout, me.
2. Sign-in pages and components.
3. Server-side guard helper used by area layouts.
4. Handle refresh on 401 once, then sign out.

## Acceptance criteria

- [ ] No token is readable from JavaScript.
- [ ] Signed-out users are redirected from every private area.
- [ ] A buyer without a shop membership cannot open shop pages.

## Tests

- Component: phone and OTP inputs.
- Playwright: full sign-in, wrong code, lockout message, redirects for each area.

## Open questions

- None yet.
