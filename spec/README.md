# Feature specs

One file per feature (a unit in `progress-tracker.md`). Each spec holds both the **documentation** of the feature and the **plan** to build it. The folder a spec sits in is its status:

| Folder | Meaning |
| --- | --- |
| `planned/` | Features to implement. Documentation describes the intended behaviour; the plan is a first draft. |
| `in-progress/` | The feature being built now. The plan is current and kept up to date while working. At most one or two at a time. |
| `implemented/` | Done, with evidence. Documentation describes what was actually built, and the acceptance criteria are ticked with the test that proves each one. |

## Lifecycle

1. Pick the next unit from `progress-tracker.md`.
2. `git mv spec/planned/<file> spec/in-progress/` and set **Status: In progress**.
3. Refine the plan before coding. Add open questions; ask Mahmoud when they block.
4. Build with tests (see `code-standards.md`).
5. When every acceptance criterion is proven (see `ai-workflow-rules.md`), update the Documentation section, set **Status: Implemented**, and `git mv` it to `implemented/`.
6. Update the tracker in the same commit.

New features not in the tracker get a new unit ID and a spec in `planned/` first, using [_template.md](_template.md).
