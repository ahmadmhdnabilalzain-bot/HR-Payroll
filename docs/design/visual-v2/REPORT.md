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

## Round 3 (controller: never stop, items 1 to 7 in order)
- Item 1 (phone home): PARTLY, as listed above. The docked "Log arrival"
  strip is NOT removed: the clock rule says the one-tap clock is on every
  page (clock/Bars.tsx "on every page"). Removing it from the home needs a
  decision from the owner or the controller.
- Item 2 (desktop stat tile cards): DONE. `home/today/Facts.tsx` and
  `Facts.module.css`: each fact is a card with an IconChip, label, figure,
  sparkline and context line; whole tile is the link. Phone 2 by 2 grid
  is the same CSS (item 10 of the phone list: done).
- Item 3 (Fix / Decisions / Digest cards): PARTLY. The three columns are
  cards with equal heights and 24 px gutters; rows are 44 px. Still open:
  avatars and status pills in rows, the dated rail with dots in the
  digest, and the sources moved into card footers.
- Item 4 (rail): PARTLY. Active entry is an accent tint; counts are soft
  pills (`shell/Rail.module.css`). Not done: group labels (Work, Money,
  Company): new visible text, needs English and Arabic strings and a log
  line in text-changes.md; the company card at the bottom.
- Item 5 (grid): PARTLY. Title sits one gutter above the cards on the
  home (`home/HomeHr.module.css`). Columns align on a 12-column grid with
  24 px gutters and stretch to equal heights. Sources still sit between
  the blocks, not in card footers.
- Item 6 (status colour): PARTLY. The held segment of the progress bar is
  the attention colour (amber). Status pills in the Fix and Decisions rows
  are still plain text.
- Item 7 (profile): PARTLY. Cover band (120 px, accent tint, thin arcs,
  CSS only) added in `people/Profile.tsx` and `Profile.module.css`; after
  shots `after-profile-light-en*.jpg` and dark taken. Not done: the face
  overlaps the band (the breadcrumb sits between them, so PageHead must
  move the crumbs above the band); the left column of identity, reports-to
  and reportees cards; the tabbed main area restyle; the dated timeline
  (kit `Timeline` is still not exported from `kit/index.ts`).

## Round 4 (controller: items 1 to 7, one push each)
1. Home rows: DONE. Monogram avatar per person and status pills (Fix
   attention, Open info, Decide accent) in Fix and Decisions
   (`home/Columns.tsx`, `home/today/Priorities.tsx`, `List.module.css`).
2. Digest timeline: DONE. Rail line and dots (`home/today/Digest.tsx`).
3. Sources and mode line: PARTLY. "Pay day mode" moved into the Fix card
   header (`Priorities` `lead`). Each column already carries its source
   line in the card footer. The line under the four facts ("From staff
   records...") is still outside the cards.
4. Phone home: MOSTLY DONE. Primary action at the bottom of the hero
   card, full width (`home/PayRunHero.module.css`, phone block; the card's
   parts join the hero grid with display: contents). Top gap trimmed
   (`home/HomeHr.module.css`). Quick-action tiles now sit under the hero
   as a 2 by 3 grid; the HR set is Fix, Decisions, People, Pay run, Reports
   and Inbox (`ui/EverydayTiles.tsx`). DEVIATION: the controller listed
   "Requests" for HR; the HR seat has no requests section, so the sixth
   tile is Inbox (home tasks). The docked "Log arrival" strip stays, per
   the ruling. In the full-page shot the fixed strip and tab bar cover
   the first tiles; in a real viewport they scroll under them.
5-7: NOT STARTED (rail labels and company card; profile left column,
   tabs and timeline; Arabic and dark shots, unit suite, core e2e).

5. Rail: DONE for the labels and company card. "Work", "Money" and
   "Company" group labels above the items, with the company's name and
   monogram at the foot (`shell/Rail.tsx`, `Rail.module.css`). New visible
   text: see text-changes.md (Arabic marked for native review). The golden
   text will gain these three lines.
6. Profile: PARTLY. The Next and History side cards are cards now, and
   the current tab has an accent underline (`people/Profile.module.css`).
   Not done: the left card column (identity, reports-to, reportees), the
   main area as tabbed cards, the dated timeline, the avatar overlap.
7. Verification (latest state, commit daf04c4 and after):
   - `pnpm -r typecheck`: passes. `pnpm lines`: passes. CSP check: zero
     violations.
   - Unit suite: the last full run (before the fixes below) had 2 failures
     in `ui-conformance.test.ts`. Fixed in 174fe0a: the phone trend site
     moved (HomeHr.tsx 89 to 93, same site) and a stale PayRunHero site was
     dropped. The ratchet file passes (6 of 6). A full suite rerun after
     these fixes has NOT been done.
   - e2e core shard, desktop, own port 4612: 112 passed, 1 failed (axe
     list rule from the rail group label, fixed in a56da88), then the
     dark-theme test passed after its expectation moved to the Ink token
     (daf04c4). The core shard was not rerun in full after that. The phone
     project was not run.
   - Golden shard: NOT run. The golden text will gain "Work", "Money" and
     "Company" (see text-changes.md) and the phone breadcrumb removal.
   - Shots: after-* set re-taken from the latest build (Paper, Ink, Arabic
     desktop, phone, profile). Every after shot is under 400 KB.
   - Build size: route JS about 9.70 MB (was 9.69 MB before the work).

## Round 5 (controller: three items, one push each)
1. Employee profile (`people/Profile.tsx`, `Profile.module.css`): DONE,
   composition only, no figure moved.
   - Cover band (120 px, accent tint, arcs) with the tinted monogram
     (96) inside it; nothing below the band is overlapped. The band is
     a new optional `band` slot on `ui/templates/PageHead.tsx`, so the
     breadcrumb sits above it and the title row below.
   - Left card column (kit `Card` and `SectionHeader`): Contact (work
     email, Emirates ID), Job and grade (department, grade, joined),
     Documents and expiries (each paper with its status pill).
   - Main area: the nine existing views as tabs (kept, the e2e suite
     pins all nine by name): Overview, Job and grade, Pay, Leave (the
     Time tab), Documents and expiries, Equipment, Leave requests,
     KPIs, Timeline (the History tab).
   - History is the kit `Timeline` (icon per entry, tinted card).
   - Phone: one column, cover, cards, then the tabs (they scroll).
   - Decisions: the manager line stays under the name (an existing
     e2e test pins `data-reports-to` inside `data-record-head`); the
     Employment list no longer repeats Joined, Grade, Work email or
     Emirates ID (they sit in the left cards).
   - One new label: "Contact" (EN; AR "جهة الاتصال", NEEDS NATIVE
     REVIEW), logged in text-changes.md.
   - Shots: after-profile-light-en.jpg, after-profile-dark-en.jpg,
     after-profile-light-ar.jpg, after-profile-phone-light-en.jpg
     (each under 400 KB).
2. Home stat row: DONE. `home/today/Facts.tsx` and `Facts.module.css`:
   the four facts are one card with cells, and the source line
   ("From staff records and the October pay run, as of 27 Oct") is its
   footer. Wording unchanged.
3. Gates (commit 7d772ff, run for real; counts from the logs):
   - `pnpm -r typecheck`: passes. `pnpm lines`: passes (max 80).
   - CSP check (`apps/web/scripts/csp-check.mjs`): zero violations.
   - Unit suite `apps/web` `tests/unit`: 592 of 592 files; 7171 tests
     passed, 1 skipped, 0 failed. No expectation changed.
   - e2e nodead-home: passed. leak-bank-hidden: passed.
   - e2e golden (desktop, hr and gm): both fail on the expected text
     diff only. Added lines (HR and GM alike): "Work", "Z" (the rail
     group label and company monogram from round 4). Removed lines: none.
     Goldens not edited; no allow entries added.
   - e2e core desktop: 112 passed, 1 failed, 1 skipped. The failure
     (session-reminder "Escape stays signed in") passes when run alone
     twice, so it is timing flakiness, not this change.
   - e2e core phone: 85 passed, 17 failed, 12 skipped. The 16 failures
     in arabic-rtl (phone, "no sideways scroll": 380 px document width
     against a 361 px viewport) also fail on the base commit a228b51
     (verified). The 17th is fix4 "pages that slid sideways now fit".
   - e2e people (desktop and phone shard): 274 passed, 13 failed, 71
     skipped. All 13 are phone sideways-scroll or axe checks on pages
     this round did not change (part-time, recruiting, docread,
     entities-moves, expiry-papers, labour-rules, learning,
     open-document, papers). Not verified one by one against the base.
   - e2e ui-conformance: 2 passed, 3 failed, 5 skipped. The same 3
     failures on the base commit (verified): "flat shadow" on the empty
     state "Nothing here" boxes across many routes (earlier rounds).
     The profile and Home are not in the failure lists.
   - Not done: the phone sideways-scroll failures and the empty-state
     flat shadow. Both predate this round and need their own items.

## Round 6 (controller review of d1dd7ae: fix the regressions on this branch)
Stage-1 check (item 4): every failure reported in round 5 PASSES on
origin/claude/stage1-candidate (phone arabic-rtl 16 of 16, fix4, phone
people shard 112 passed, ui-conformance 5 of 5). They were regressions
from this branch's shell and kit, not old faults. Now fixed.

Fixes (on the branch, not in the tests):
- Phone width (item 1). `theme/base.css`: `.visually-hidden` is
  `position: fixed` (an absolute 1 px label at the end of the sticky
  bar stretched the page and shifted the Arabic page 27 px).
  `shell/TopBar.module.css` (phone): brand mark 78 px, inner padding
  6 px, gap 2 px, so the five 44 px tools fit a 360 px phone.
  `home/today/Facts.module.css`: strip and wrap min-width 0.
  Measured: document width equals the viewport at 360, 375 and 390 px,
  EN and AR, on Home, profile, people list and pay run.
- Empty state (item 2). `ui/templates/templates.module.css`:
  `.emptyState` loses its shadow (a hairline surface, as stage 1).
- Profile and Timeline (item 2 follow-on, shadow rule). Profile section
  cards are `variant="flat"`; the Next and History cards lose their
  shadow; the current tab has a 2 px accent rule (a pseudo-element, not
  an inset shadow); the monogram ring is a border; the Timeline node
  loses its ring shadow (`ui/kit/Timeline.module.css`).
- Tooling: `scripts/check-line-length.mjs` skips `e2e-progress`, the
  git-ignored log the e2e runner writes (a generated one-line JSON
  file tripped `pnpm lines`). No test changed.
- Item 3 (axe in the people shard): no axe rule failed in the final
  runs. One desktop color-contrast failure (expiry-papers, gov letter)
  appeared once in an earlier run and did not recur in two later runs
  (287 passed each time).

Counts (final commit 1658cfd; the golden and unit runs as noted):
- `pnpm -r typecheck`: pass. `pnpm lines`: pass.
- CSP check: zero violations.
- Unit suite (apps/web tests/unit): 592 of 592 files; 7171 passed,
  1 skipped, 0 failed.
- e2e core desktop: 112 passed, 1 failed, 1 skipped (earlier run on the
  same code: 113 passed, 0 failed). The failure is session-reminder
  "Escape stays signed in" (Hide amounts still on after Escape). It is
  intermittent and reproduces on stage-1 (its desktop core shard: the
  same test failed, 112 passed). Not caused by this round.
- e2e core phone: 101 passed, 1 failed (the same session-reminder test),
  12 skipped (earlier run: 102 passed, 0 failed; stage-1 phone: 102
  passed). arabic-rtl phone: all 16 pass.
- e2e people (desktop and phone): 287 passed, 0 failed, 71 skipped.
- e2e ui-conformance (desktop): 5 passed, 0 failed.
- e2e nodead-home: 7 passed, 7 skipped. leak-bank-hidden: 14 passed.
- e2e golden hr and gm: both fail on the text diff only, which is
  expected. Added lines (both roles): "Work" and "Z" (the company
  monogram), 10 walked routes each. Removed lines: none. "Money" and
  "Company" are already in the golden files (Money 1, Company 26), so
  they are not new lines. Golden files not edited; no allow entries.
  The HR golden walk was not stable between two runs (one run also
  listed sales-target lines as removed, because the walk did not
  reach that route); the final run shows only the two added lines.
- Not done: the session-reminder flake (a test race, stage-1 too),
  and the golden walk's instability. Neither is in this branch's code.

Merge (after the counts above): the branch had three commits from
another session (b546d18, 4f69095, c7f9938: phone no-sideways spec, kit
Card and StatTile accessible names, hairline Timeline ring and empty
state). Merged with `git merge`, not rebased. Conflicts: TopBar (kept
the 78 px wordmark and their max-inline-size) and Timeline (kept their
outline ring, which is not a shadow). After the merge: typecheck pass,
shard verify pass, unit suite 593 of 593 files, 7176 passed, 1 skipped,
0 failed. The e2e counts above were run before the merge; the merge
changed no e2e expectation.
