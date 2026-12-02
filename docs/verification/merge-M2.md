STATUS: DONE

Merge integrator M2. Target branch: claude/design-merge-r.

Base commit: c0a0a36f5815c2604cb120f3b6efad3d4ff0afa3
(origin/claude/join-final, "Report: hr and gm dead-click slices green on
the final build"). Install: `pnpm install --frozen-lockfile`, exit 0.

## Branches (in brief order)

| # | Branch | Result | Conflicts |
|---|--------|--------|-----------|
| 1 | claude/restyle-r1a | merged clean | none |
| 2 | claude/restyle-r1b | merged clean | none |
| 3 | claude/restyle-r2a | merged clean | none |
| 4 | claude/restyle-r2b | merged clean | none |
| 5 | claude/restyle-r3a | merged clean | none |
| 6 | claude/restyle-r3b | merged clean | none |
| 7 | claude/restyle-r4a | merged clean | none |
| 8 | claude/restyle-r4b | merged clean | none |
| 9 | claude/restyle-r5a | merged clean | none |
| 10 | claude/restyle-r5b | merged clean | none |
| 11 | claude/restyle-r6a | merged clean | none |
| 12 | claude/restyle-r6b | merged clean | none |
| 13 | claude/restyle-r7a | merged clean | none |
| 14 | claude/restyle-r7b | merged clean | none |

No branch was NOT MERGED. `pnpm -r typecheck` was run after r1a, after
r1b, after r2a+r2b, after r3a+r3b+r4a, after r4b+r5a+r5b, after
r6a+r6b and finally after r7a+r7b; each run passed with exit 0.
No report file under docs/verification/ collided with another branch.
No test, golden file, allow-list or baseline was edited by this merge.
No file under apps/web/tests was changed by any of the 14 branches.

## Checks (final, on the merged HEAD)

| Check | Command | Exit code | Result |
|-------|---------|-----------|--------|
| Typecheck | `pnpm -r typecheck` | 0 | 0 error lines |
| Line length | `pnpm lines` | 0 | "line length ok (max 80)" |
| Unit tests (touched folders) | `pnpm vitest run <files>` in apps/web | 0 (all 5 batches) | see below |

### Unit tests

The 38 apps/web/src folders touched by the merged branches were mapped
to every tests/unit file that references them: 250 paths in total,
run in 5 foreground batches of 50 paths each.

| Batch | Paths | Test files passed | Tests passed | Exit |
|-------|-------|-------------------|--------------|------|
| 1 | 50 | 50 | 625 | 0 |
| 2 | 50 | 50 | 720 | 0 |
| 3 | 50 | 50 | 689 | 0 |
| 4 | 50 | 50 | 624 | 0 |
| 5 | 50 | 46 | 589 | 0 |

Totals: 246 test files, 3247 tests, 0 failed.

The 4 paths not run in batch 5 are not test files and vitest
rightly skips them: tests/unit/talentx-payprop-helpers.ts,
tests/unit/talentx-payprop-mods.ts,
tests/unit/tenant-inline.baseline.json and
tests/unit/ui-conformance.baseline.json.

Failing tests: none.

## Not run

- Browser (Playwright) tests: not run, per the brief.
- The rest of the unit suite (outside the touched folders): not run,
  per the brief.
