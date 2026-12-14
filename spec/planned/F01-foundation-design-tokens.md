# F1: Foundation: design tokens, primitives, test harness

**Status:** Planned · **Repo:** Frontend · **Depends on:** F0

## Summary

Turn ui-context.md into CSS variables, build the UI primitives, and set up tests, CI and security headers before any feature screen.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- All tokens from `ui-context.md` exist as CSS variables in `globals.css` and map to Tailwind utilities through `@theme`.
- IBM Plex Sans Arabic loaded with `next/font`.
- Primitives in `src/components/ui/` with a dev-only gallery page showing every state.
- Typed API client skeleton in `src/lib/api/` with Zod parsing and error mapping (`{ code, message, requestId }`).
- Security headers and a Content Security Policy on every route.

## Plan

1. Read the installed Next.js and Tailwind docs for `@theme`, fonts, headers and CSP.
2. Write tokens into `globals.css`; remove the starter page styles and Geist fonts.
3. Add Vitest + Testing Library, Playwright, axe; npm scripts `test`, `test:e2e`.
4. Build primitives with component tests.
5. Add API client base and env config (`NEXT_PUBLIC_API_URL`), with `.env.example`.
6. Add security headers and CSP in `next.config.ts`.
7. Add GitHub Actions workflow (lint, types, tests, build, Playwright, audit). Commit only; do not push.
8. Decide the client data library (TanStack Query proposed) and record it in architecture.md.

## Acceptance criteria

- [ ] No hard-coded colours or sizes in components (lint rule or grep check in CI).
- [ ] Gallery page renders every primitive in ar and en without axe violations.
- [ ] CSP and security headers present on every response.
- [ ] CI workflow commands all pass locally.

## Tests

- Component tests for every primitive (states, keyboard, RTL).
- Playwright: gallery screenshots in ar and en; header check.

## Open questions

- None yet.
