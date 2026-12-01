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

## Phone Home (round 2, 844ea93 onward)
7. Hero as one card: PARTLY. Card-in-card removed; headline first; the
   stray dot is hidden; the pension caveat sits last. Still open: the
   "planned pay date" line is not on its own line, and the primary
   button is above the figure rows, not at the bottom of the card.
8. Empty gap and breadcrumb: PARTLY. The breadcrumb is hidden on phone
   (`home/HomeHr.tsx`, `crumbs` empty when phone); the gap above the card
   is still about 100 px.
9. Icon tile grid: PARTLY. `ui/EverydayTiles.tsx` is already 2 columns;
   "Log arrival" is still the docked clock strip at the bottom, now an
   accent button (`clock/clock.module.css`), not a tile. Moving it into
   the grid needs the strip hidden on the home, a shell change not made.
10. 2 by 2 stat tiles and Fix / Decisions cards: NOT DONE.
11. Phone top bar: PARTLY. The help control is a plain 44 px icon
   (`ux/shell/ContextPill.module.css`); language and messages are still in
   the bar, not in the avatar menu.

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
