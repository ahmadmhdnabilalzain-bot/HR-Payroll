# Visual v2: report against the controller's review (43bdc6e)

Branch `claude/visual-v2-foundation`. Status per review item.

## Desktop Home
1. Stat tiles as card tiles: NOT DONE. The four facts are still a ruled strip (`home/Kpis.tsx`).
2. Fix / Decisions / Digest as cards with headers, avatars, status pills
   and a dated rail: NOT DONE.
3. Sources in card footers: NOT DONE.
4. Rail: group labels, soft count pills, company card: NOT DONE (the
   rail and top bar were not touched this round).
5. 12-column grid, 24 px gutters, every block a card: PARTLY. The hero
   (7 columns) and the net pay chart (5 columns) are cards in one row
   (`home/PayRunHero.module.css`, `home/NetTrend.module.css`). The pay-run
   spine is a card; the disclosure is a card. Title row to hero gap still
   about 80 px (not reduced).
6. Status colour on pills and the held segment: NOT DONE.

## Phone Home
7-11: NOT DONE. No change to `home/EmployeeHome.tsx`,
`ui/EverydayTiles.tsx` or the phone top bar.

## Shell (done this round)
- Suggested-steps button docked in the top bar (`43bdc6e`):
  `ux/shell/ContextPill.module.css`, `shell/TopBar.tsx`,
  `ux/shell/UxShell.tsx`. Test: `tests/unit/shell-pill-docked.test.ts`.
  The button is still a bordered ring; it should be restyled.
- Not done: the broader assertion that no fixed overlay covers main
  content, and the 1366x768 overlap scan.

## Profile
NOT STARTED. No after shot.

## Kit
- `Timeline` and `EmptyArt` exist but are not exported from `kit/index.ts`.
- Chart kit (`Donut`, `Area`, `Bars`, `Spark`, `ProgressRing`, `Legend`)
  not built.

## Gates (last run)
- `pnpm lines`: passes.
- `pnpm -r typecheck`: passes (before the latest shell change; web
  typecheck passed after it).
- Unit suite: 590 of 591 files and 7167 of 7169 tests passed; the one
  failure (story isolation) was fixed in `3b651c8`. The full suite was not
  rerun after the shell change; only the affected files were run.
- CSP check: zero violations (earlier build, before the shell change).
- e2e shards: not run.

## Build size
- Route chunk: 9,692.82 kB before; 9,697.32 kB after.
- Index CSS: 86,211 bytes before; 90,572 after.
- Route CSS: 816,142 bytes before; 819,098 after.

## Text changes
None so far. See `text-changes.md`.
