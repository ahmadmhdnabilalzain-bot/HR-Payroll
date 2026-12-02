STATUS: DONE

# Merge M4 (design restyle batch 2)

Integrator branch: claude/design-merge-w2
Base commit: c0a0a36f (origin/claude/join-final, "Report: hr and gm
dead-click slices green on the final build")

## Branches, in brief order

| # | Branch | Result | Files with conflicts and how resolved |
|---|--------|--------|----------------------------------------|
| 1 | claude/restyle-w13 | Merged with conflicts | pay/elements/ElementsView.tsx: list kept in the restyle Card wrapper; join-final `container` prop kept on the following section card |
| 2 | claude/restyle-w14 | Merged with conflicts | home/ItHome.tsx: join-final Tile helper removed (restyle StatTile used; hrefOrNone maps a missing link to an informational tile, as the join-final data-static rule did). home/NetTrend.tsx: restyle Card/SectionHeader markup, join-final formatMonthName(id) kept (restyle's monthIn/first.label do not exist on this base). me/MyAccess.tsx and me/MyChange.tsx: restyle StatusChip/kitTone markup, join-final t(key) translation and t(VERB) sub-line kept; duplicate imports removed |
| 3 | claude/restyle-w15 | Merged clean | - |
| 4 | claude/restyle-w16 | Merged clean | - |
| 5 | claude/restyle-w17 | Merged clean | - |
| 6 | claude/restyle-w18 | Merged clean | - |
| 7 | claude/restyle-w19 | Merged clean | - |
| 8 | claude/restyle-w20 | Merged clean | - |
| 9 | claude/restyle-w21 | Merged with conflicts | resign/List.tsx: restyle StatusChip kept; join-final settleWhen line for the waiting phase kept |
| 10 | claude/restyle-w22 | Merged clean | - |
| 11 | claude/restyle-w23 | Merged with conflicts | config-versions/ConfigVersionsView.tsx: join-final audit link kept inside the restyle Card, which now closes with </Card> |

No branch was NOT MERGED. No conflict markers remain.
Typecheck passed after every merge (including the conflict merges).
Partial pushes were made after merges 3 and 7.

## Checks (foreground, real exit codes)

| Check | Command | Exit code |
|-------|---------|-----------|
| Typecheck (final) | pnpm -r typecheck | 0 |
| Line length | pnpm lines (output: "line length ok (max 80)") | 0 |
| Unit tests, touched folders | npx vitest run <batch files>, 9 batches | 0 for every batch |

Unit test scope: the 82 apps/web/src folders changed by the merged
branches. Selected by tests/unit files that import those folders, plus
the test files the branches changed. 362 listed entries; 4 of them are
fixtures or JSON (ledger-only.ts, purchase-gr.fixture.ts,
purchase-rep-fixture.ts, ui-conformance.baseline.json), which vitest
does not run. 358 test files ran.

| Batch | Test files | Tests | Result |
|-------|-----------:|------:|--------|
| 00 | 45 | 632 | passed |
| 01 | 45 | 580 | passed |
| 02 | 45 | 611 | passed |
| 03 | 44 | 821 | passed |
| 04 | 45 | 531 | passed |
| 05 | 43 | 591 | passed |
| 06 | 45 | 583 | passed |
| 07 | 44 | 523 | passed |
| 08 | 2 | 8 | passed |
| Total | 358 | 4880 | all passed |

Failing tests: none.

## Review flags (changes made by the restyle branches, not by this merge)

- apps/web/tests/unit/ui-conformance.baseline.json: three existing
  entries renumbered (PayRunHero.tsx 119 to 120, PeopleStrip.tsx 44 to
  45, seat/SeatBoards.tsx 91 to 95). No entry was added or removed.
- apps/web/tests/unit/crm-pipeline-render.test.tsx: selector changed
  from section[role=group] to section[aria-label].
- apps/web/tests/unit/crm-setup-render.test.tsx: a Panel and Empty mock
  added to the test's module mock.
- apps/web/tests/unit/helpdesk-reports-render.test.tsx: a tile lookup by
  class "tile" replaced by a lookup by link href "#/helpdesk/tickets".
- Also new: gratacc-render.test.tsx (+75 lines).
- claude/restyle-w20's own report says NOT DONE (open e2e and
  conformance items). Only unit tests were run here, as the brief asks.

The controller should confirm these baseline and test edits still state
the same expectations. None were changed by this merge.
