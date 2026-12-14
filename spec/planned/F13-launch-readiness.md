# F13: Launch readiness

**Status:** Planned · **Repo:** Frontend · **Depends on:** all pilot units

## Summary

Prove the web app is fast, accessible and safe enough for the Alexandria pilot.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Lighthouse budgets on landing, search and part pages.
- Full axe pass in both languages.
- Security review: CSP, headers, no secrets in the bundle, no private data cached.
- Cross-browser check on target phones.

## Plan

1. Run and fix budgets, axe, header and bundle checks.
2. Support the Backend pen test.

## Acceptance criteria

- [ ] All budgets met; no serious axe violations; no high or critical findings open.

## Tests

- Lighthouse CI, Playwright axe suite, bundle secret scan.

## Open questions

- None yet.
