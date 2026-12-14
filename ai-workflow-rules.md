# Dawarly Frontend: AI Workflow Rules

How an AI coding agent must work in this repo. These rules apply to every session. If a rule conflicts with a direct instruction from Mahmoud, follow Mahmoud and note it in the session notes.

## Start of every session

1. Read, in order: `progress-tracker.md` (resume point), `project-overview.md`, `architecture.md` (especially Invariants), `code-standards.md`, `ui-context.md`, then the spec for the unit in `spec/`.
2. Read `AGENTS.md`. This Next.js version has breaking changes from older versions: check `node_modules/next/dist/docs/` before using any Next.js API.
3. State which unit you are working on and its acceptance criteria before writing code.
4. If the tracker's last session notes say something is broken or half done, deal with that first.

## While working

1. **One unit at a time.** Do not start another until the current one is done or explicitly parked in the tracker.
2. **Plan, then code.** Move the unit's spec from `spec/planned/` to `spec/in-progress/` and update its plan before writing code.
3. **Tokens before features.** No feature UI until the tokens in `ui-context.md` exist as CSS variables in `globals.css` (unit F1). Never hard-code a colour, size or spacing value.
4. **Tests come with the code.** Follow the Testing rules in `code-standards.md`. For bugs: failing test first.
5. **Never weaken an invariant** in `architecture.md`. If a task seems to need it, stop and ask.
6. **Verify against the docs, not memory.** Check the installed package (`node_modules/<pkg>`, its types or docs) or the official docs before using an API, and cite the source (file path or URL) in the session notes.
7. **Match the API contract.** Read the Backend spec for the endpoints you use. If the API does not support something the UI needs, record it in Open questions; do not fake it in the UI.
8. **Do not guess.** If a requirement is ambiguous, write the question in the tracker and ask Mahmoud. Pick the safest reading only for reversible choices, and say you did.
9. **Stay in scope.** No drive-by refactors or new dependencies outside the unit without saying why.
10. **Both languages, both directions.** Every screen is checked in Arabic (RTL) and English (LTR), on phone and desktop widths.

## "Done" requires evidence

A unit or task is done only when all of these are true and shown:

- [ ] `npm run lint`, type check, unit/component tests, `npm run build` and the Playwright suite pass. Paste the summary lines in the session notes.
- [ ] New behaviour is covered by tests that fail without the change.
- [ ] Every acceptance criterion in the spec is ticked, each with the test name or command that proves it.
- [ ] Screens were checked in `ar` and `en` at phone and desktop widths (Playwright screenshots).
- [ ] No serious or critical axe violations.
- [ ] The spec is moved to `spec/implemented/` and describes what was actually built.
- [ ] `progress-tracker.md` is updated: unit status, session notes, next step.

Never say "done", "fixed" or "works" without that evidence. If something could not be verified (for example the API was not running), say exactly what was not run and why, and leave the unit In progress.

## End of every session

Add a Session Notes entry to `progress-tracker.md`: date, unit, what changed, test results, anything left broken, the exact next step.

## Never without explicit approval from Mahmoud

- Push, create remotes, open PRs, or merge
- Deploy anywhere
- Add paid services, analytics or tracking scripts
- Change an invariant or a design token's meaning
