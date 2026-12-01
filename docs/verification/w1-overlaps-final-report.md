Status: NOT READY: two pill-covered controls remain on the reports pages (see "Remaining hits"); the pill group does not reach 0 at 1366x768 and 1280x720.

# W1 overlaps: final report

Branch: `claude/w1-overlaps-arabic`
Code commit: `e641f7d` (Rows: no link inside a link). This report commits after it.
Base before this session's work: `642a6c1`.

## What changed in this session

1. **Nested links fixed once, in the shared row** (`apps/web/src/ui/templates/FilterList.tsx`).
   The row's link is now empty and takes its name from the first cell
   (`aria-labelledby` on the cell's text). A link inside that cell (a
   document, a case) sits beside the row link, not inside it. The row
   link stretches over the row with `::after`; cell links lie above it
   (`z-index: 1`). Tab order, names and targets are unchanged.
2. **Cell links are inline boxes** (`templates.module.css`,
   `.row[data-row-box] a:not(.rowLink)`). A wrapped link is one hit area.
3. **Table cells anchor their own stretched link** (`templates.module.css`,
   `.table td { position: relative }`). Before, the schedule run log's row
   link stretched over the rail.
4. No test, golden file or allow-list entry was edited.

## Overlap counts (desktop project, full walk)

Counts are per seat and size: pill / other / nested.

| Seat | Size | Before (642a6c1) | After (e641f7d) |
|------|------|------------------|-----------------|
| hr | 1366x768 | 2 / 58 / 32 | 2 / 0 / 0 |
| hr | 1280x720 | 1 / 56 / 32 | 1 / 0 / 0 |
| hr | 1440x900 | 0 / 64 / 32 | 0 / 0 / 0 |
| gm | 1366x768 | not captured | 1 / 0 / 0 |
| gm | 1280x720 | not captured | 1 / 0 / 0 |
| gm | 1440x900 | not captured | 0 / 0 / 0 |

Before-state gm counts were not captured, so no before/after gm delta is
claimed. The people list footer and reports `listFoot` hits named in the
brief do not appear in any walk on the current build (hr at three sizes,
gm at three sizes). I did not capture gm before, so I cannot say which
commit removed them.

## Remaining hits (pill group)

All four are the same kind: the floating context pill
(`ux/shell/ContextPill.module.css`, `position: fixed`, bottom right,
`data-testid="context-pill"`) sits over the last explain button of a
report table when the page is scrolled to that point.

| Seat | Size | Route | Element | Reason |
|------|------|-------|---------|--------|
| hr | 1366x768 | `#/reports/nationality` | button "1 How this is worked out: Headcount by n…" | covered by pill button "Suggested next steps" |
| hr | 1366x768 | `#/reports/owner-brief` | button "1 How this is worked out: Leaving or lef…" | covered by pill button "Suggested next steps" |
| hr | 1280x720 | `#/reports/owner-brief` | button "1 How this is worked out: Joined this mo…" | covered by pill button "Suggested next steps" |
| gm | 1366x768 | `#/reports/nationality` | button "1 How this is worked out: Headcount by n…" | covered by pill button "Suggested next steps" |
| gm | 1280x720 | `#/reports/owner-brief` | button "1 How this is worked out: Joined this mo…" | covered by pill button "Suggested next steps" |

Attempted and reverted: bottom padding on `.report` so the last row could
scroll clear of the pill. It did not clear the hit at those scroll
positions, so it was removed. The pill belongs to the shell, and the
spec says the pill group reaches zero when the visual-design branch docks
the pill in the top bar. That is the proper fix, and it is out of this
branch's scope (the brief says leave the shell alone).

## Gate results (exit codes)

| Gate | Command | Exit | Result |
|------|---------|------|--------|
| Line length | `pnpm lines` | 0 | line length ok (max 80) |
| Typecheck | `pnpm -r typecheck` | 0 | all packages done |
| Unit suite | `cd apps/web && npx vitest run tests/unit` | 0 | 588 files passed; 7137 tests passed, 1 skipped, 0 failed |
| Overlap walk hr | `playwright test --grep "cover: hr "` (3 sizes) | 1 | pill 2/1/0, other 0/0/0, nested 0/0/0 |
| Overlap walk gm | `playwright test --grep "cover: gm "` (3 sizes) | 1 | pill 1/1/0, other 0/0/0, nested 0/0/0 |
| nodead-home | `e2e-shard.mjs nodead-home` | 0 | passed |
| leak-bank-hidden | `e2e-shard.mjs leak-bank-hidden` | 0 | 14 passed |
| golden | `e2e-shard.mjs golden` (hr and gm) | 0 | 2 passed |

The two overlap walks exit 1 only because of the pill hits in the table
above. Their `other` and `nested` counts are 0 at all six seat-size pairs.

## Golden text

Golden hr and gm both passed unchanged: no lines removed, no lines added.
`apps/web/e2e/golden/*.golden.txt` and `e2e/blank-allow.ts` are
unchanged on this branch (checked with `git diff` against `e641f7d`).

## Environment notes

- Walks ran against this checkout's build on E2E_PORT 4273. (Port 4190 was
  not usable: Node's fetch rejects it as a bad port, so the runner reported
  "no answer". That first server was stopped.)
- No stale preview server from another checkout was listening before the e2e runs.
- Only one Playwright process ran at a time.

## Open items for the controller

1. Pill-covered explain buttons on the two reports pages (table above).
   Needs the visual-design branch to dock the pill, or a shell decision.
2. gm before-state overlap counts were not captured, so the before/after
   table for gm is one-sided.
