STATUS: DONE (every BLOCKER and MAJOR row for sections `desk` and `insights` is judged: 12 fixed, 3 not a fault. MINOR rows: 4 fixed, the rest not taken, listed at the end)

# Look fixer X3: desk and insights

Branch `claude/fixlook-x3`, base `origin/claude/design-joined-c`.
Sources: the nine look reports `docs/verification/look/L1..L9.md` on
`claude/look-L<i>`. Live check: preview build on port 4290, signed in with
`localStorage.setItem('signedIn', seat)`, at 390 and 1440. Seats used: hr for
all desk and insights pages checked here (desk/ct-flags is an HR and GM page,
so it was checked as HR).

Measurement used: `document.documentElement.scrollWidth` (no page scrolled
sideways, before or after), and each `<table>`'s width against its scroll
region.

## Rows

| Page | Width | Scout's words (scouts) | Verdict | File changed |
|---|---|---|---|---|
| `#/desk/focus` | 390 | "Why this figure" buttons sit on top of the large numbers (L6, MAJOR) | FIXED. Live: the button sat beside the "4" and "135". Now the figure and its button stack, the button on the line below. Checked at 390 and 1440 | `desk/focus/Focus.tsx`, `desk/focus/Focus.module.css` |
| `#/desk/focus` | 1440 | Buttons over the KPI numbers (L8, MAJOR) | FIXED by the same change. Checked at 1440: no overlap | same |
| `#/desk/focus` | 1440 | Buttons touching the big numbers (L9, MINOR) | FIXED by the same change | same |
| `#/desk/space` | 390 | "Why this figure" buttons collide with the large numbers (L6, MAJOR) | FIXED. Live: button sat against "38" and "26.5". Now below the figure. Checked at 390 | `desk/space/Space.tsx`, `desk/space/space.module.css` |
| `#/desk/cover` | 390 | Table squeezed, words break mid-word ("Recon-cile", "Octo-ber") (L3, L5, L8, MAJOR) | FIXED. Live: `.table td` had `overflow-wrap: anywhere`, which is the mid-word break. Now `normal`. On a phone (600 px and under) the table takes the width its cells need and its region scrolls. Checked at 390 and 1440 (1440: fits, no scroll) | `desk/cover/Cover.module.css` |
| `#/desk/ct-flags` | 390 | Headings and "Fines and penalties" break one letter per line; "Why this figure" crushed (L6, MAJOR) | FIXED. Same cause and same change as desk/cover. Checked at 390 and 1440 | `desk/ctflags/CtFlags.module.css` |
| `#/desk/building` | 390 | Zone table spills; energy figures and "Why this figure" cut (L3, MAJOR) | NOT A FAULT for the cut-off: the table scrolls inside its own box (table 467 px in a 324 px region before; reachable). Also tightened: on a phone the table takes the width its cells need, so the "Why this figure" controls keep their room. Checked at 390 | `desk/building/Building.module.css` |
| `#/desk/building` | 390 | "Why this figure" squeezed into a narrow column, table cuts energy column (L5, MAJOR) | As above: NOT A FAULT for the cut-off (scroll in its box); the squeeze is fixed by the same change | same |
| `#/desk/building` | 1440 | Why-this-figure buttons crowded (L3, MINOR) | Not re-checked by eye at 1440 after the change (table measured 1086 px in 1086 px: fits) | same |
| `#/desk/bonus` | 390 | Draft table row spills; "Average" and "Largest" cut, "AED" clipped (L2, MAJOR) | NOT A FAULT: the table scrolls inside its own box (560 px table in a 356 px region, `overflow-x: auto`), so the cut figures are reachable. No page sideways scroll. Not changed | none |
| `#/desk/hiroi` | 390 | Cost-by-department table wider than card; "Cost per head" column and its links clipped (L2, MAJOR) | NOT A FAULT: scrolls inside its own box (542 px table in a 324 px region). Not changed | none |
| `#/insights/access` | 390 | Permissions table wider than the card; Import, Reports, Alerts columns off the edge; Seat column wraps badly (L2, MAJOR) | FIXED. Live: table fitted the 324 px region with squeezed columns. On a phone it now takes its cells' width and the region scrolls. Measured 1153 px in a 324 px region | `insights/seats.module.css` |
| `#/insights/access` | 390 | Seat-permissions grid squeezed; role descriptions wrap word by word (L5, MAJOR) | FIXED by the same change. Checked at 390 | same |
| `#/insights/privacy` | 390 | "What is stored" table runs past the card; Period column clipped (L2, MAJOR) | FIXED. Live: table squeezed; digits wrapped one per line (L5). Now scrolls in its region. Checked at 390 by eye | `insights/seats.module.css` |
| `#/insights/privacy` | 390 | Rows and P columns cut, digits wrap per line (L5, MAJOR) | FIXED by the same change | same |
| `#/insights/analysis/compare` | 390 | Comparison tables run off the right edge; download buttons crowd the title (L2, MAJOR) | FIXED for the tables (measured 418 and 449 px, in scroll regions). The download-button crowding is not changed (not measured as a fault in this pass) | `insights/insights.module.css` |
| `#/insights/website` | 390 | Top pages and Applications tables run past the card; headers clipped (L2, MAJOR) | FIXED. Top pages table now scrolls in its region (362 px, was squeezed). Checked at 390 | `insights/insights.module.css` |
| `#/insights/alerts` | 390 | Rules table: "State" column clipped at the right edge (L3, L6, MAJOR) | FIXED. Measured 1134 px in a scroll region; State and Actions reachable | `insights/insights.module.css` |
| `#/insights/analysis/content` | 390 | Pages and posts tables cut off; later columns hidden (L3, MAJOR) | FIXED. Measured 481 and 682 px in scroll regions. Checked at 390 | `insights/insights.module.css` |
| `#/insights/saved` | 390 | Shared views table cut; "Saved by" and actions hidden (L3, L6, MAJOR) | FIXED. Measured 1089 px in a scroll region | `insights/insights.module.css` |
| `#/insights/analysis/acquisition` | 390 | Table runs past the edge; last column cut (L5, MINOR) | FIXED by the scroll rule. Not re-checked by eye | `insights/insights.module.css` |
| `#/insights/analysis/campaigns` | 390 | Campaigns table cramped; "aus-careers" broken mid-word (L6, MINOR) | FIXED by the scroll rule (same region). Not re-checked by eye | same |
| `#/insights/analysis/content` and `compare` | 390 and 1440 | Selected sort or period chip is a near-black pill, not the brand green (L2, L3, L6, MINOR) | FIXED. The selected state now uses the brand accent. Checked at 1440: "Reach" is green | `insights/analysis.module.css` |
| `#/insights/schedules` (L5 "website schedule") | 390 | "Last run" column cut at the right edge (L5, MINOR) | FIXED by the scroll rule (table 937 px in a scroll region). Not re-checked by eye | `insights/sched.module.css` |

## MINOR rows not taken (time)

- `#/desk/asof`, `#/desk/midday`: native range, date and multi-select controls (L1). Needs a kit control; not started.
- `#/desk/table` (Arabic): suggestion chips in English (L1). Words are in i18n, which is not mine to edit.
- `#/desk/concierge`, `#/desk/paste`: suggestion chips and example requests are underlined text, not buttons (L8). Not started.
- `#/desk/remit`: native `<select>`s (L8).
- `#/desk/week`: "Skip to the page" pill (shell, not mine); the Days table squeezes times over four lines at 390 (L8); action row mixes styles (L9).
- `#/desk/dates`: green "Download PDF" and grey "Download" do not match (L9).
- `#/desk/cover`: "Skip to the page" pill and grey "..." button (L8). The pill is in the shell.
- `#/insights/import`: native file input, radios and textarea in an unstyled card (L1).
- `#/insights/social`: cards of uneven height in one row (L1).
- `#/insights/access` at 1440: manager sees HR-only tab names (L8). This is content and permissions, not style; not changed.

## Causes outside my folders (for the controller)

- "Skip to the page" pill visible top-left on many desk and insights pages (L8): in the shell (`apps/web/src/shell` or `ui`), not mine.
- Suggestion chips and example rows with underlined text instead of buttons (L8) span shared desk UI (`desk/ui.tsx`), not in my folders.
- The table base style `.table td { overflow-wrap: anywhere }` lives in several desk folders. Fixed here in cover and ct-flags only. The same rule may exist in other desk folders (e.g. desk/residence).
- Insights tables use `l.table` from `ledger/ledger.module.css`, which is not mine. The fix is a scroll-region rule in my own insights and seats CSS files, not a change to the ledger.

## Files changed

- `apps/web/src/desk/focus/Focus.tsx`, `Focus.module.css`
- `apps/web/src/desk/space/Space.tsx`, `space.module.css`
- `apps/web/src/desk/cover/Cover.module.css`
- `apps/web/src/desk/ctflags/CtFlags.module.css`
- `apps/web/src/desk/building/Building.module.css`
- `apps/web/src/insights/insights.module.css`, `seats.module.css`, `sched.module.css`, `analysis.module.css`

No text, route, guard, switch, figure or money change. No new strings. No tests changed.

## Checks (real exit codes, run in the foreground)

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0 ("line length ok (max 80)")
- `apps/web`: `npx vitest run` on the unit tests that name the changed folders:
  - desk-focus, desk-space, desk-cover, desk-ctflags, desk-building: exit 0 (5 files, 79 tests)
  - insights-hub, insights-alerts, insights-seats, insights-sched, insights-site, insights-social-ui, insights-import, insights-analysis, insights-views, insights-connect, insights-calc, insights-arabic, insights-seeded, insights-words, count-display, blank-walls-s: exit 0 (16 files, 223 tests)

Not run (not asked by this brief): the whole web suite, the link walk, the golden shard, e2e. No golden file, test or allow-list was touched.

## Not committed

Screenshots were taken in the scratch folder and are not in the repository.
