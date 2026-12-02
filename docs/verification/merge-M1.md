STATUS: DONE

# Merge M1: restyle shell batches (sh1, sh2, sh3)

Merge branch: claude/design-merge-shell
Base commit: c0a0a36f (origin/claude/join-final, "Report: hr and gm dead-click slices green on the final build")

## Merges (in brief order)

| # | Branch | Result | Notes |
|---|--------|--------|-------|
| 1 | claude/restyle-sh1 | Merged clean (fc1f61fd) | No conflicts. Adds tabFit.ts, group-tabs-fit test, shell/ui CSS, restyle screenshots, docs/verification/restyle-sh1-report.md |
| 2 | claude/restyle-sh2 | Merged clean (326a372b) | No conflicts. Sign-in restyle, restyle screenshots, docs/verification/restyle-sh2-report.md |
| 3 | claude/restyle-sh3 | Merged clean (73d1e4bd) | No conflicts. Toast/sheet/empty-state restyle, screenshots, docs/verification/restyle-sh3-report.md |

No file had a conflict, so no conflict resolution was needed. Each report kept its own distinct path. No conflict markers are present (checked with `git grep`).

Typecheck was run once, after all three merges, not after each merge. The final tree passes, so no intermediate state was needed.

## Checks (foreground, real exit codes)

| Check | Command | Exit |
|-------|---------|------|
| Typecheck | `pnpm -r typecheck` | 0 |
| Line length | `pnpm lines` | 0 ("line length ok (max 80)") |
| Unit tests (touched areas) | `pnpm exec vitest run` on 19 files in apps/web/tests/unit | 0: 19 files, 167 tests passed |

Unit test files run: arabic-shell, group-tabs-fit, group-tabs, kit-tabs, shell-nav, shell-pill-docked, sign-in-access, sign-in-demo-build, sign-in-gate, sign-in-secrets, support-signin, toast-motion, ui-conformance, ui-kit, ux-shell-modes, i18n, module-state, kit-empty-art, clock-notice-sheet.

Failing tests: none.

Not run: browser/e2e tests (not in scope for this brief).

## Notes

- `docs/briefs/WORKER-RULES.md` is not on claude/join-final. It exists only on claude/controller-briefs, so it was read from there.
- No sub-agents were used, as MERGE.md requires.
- Goldens, allow-lists, and tests were not edited.
