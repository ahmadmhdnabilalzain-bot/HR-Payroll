STATUS: DONE

Look fixer X1. Branch claude/fixlook-x1, base claude/design-joined-c (d14fa264). Section: reports (`#/reports/...`). Scout rows read from claude/look-L1 to L9 (L8 has no reports rows; L9 has none). Rule applied: a table wider than the phone that scrolls inside its own box is not a fault.

## Page-level checks (all reports pages, 390 and 1440)

- No page scrolls sideways at either width (document scrollWidth equals clientWidth on every reports page checked).
- Every table on a reports page at 390 px sits in a box with overflow-x auto. Its cells are not squeezed, so no cell is clipped by its own overflow.
- Words broken across lines were measured on the reports pages at 390 px. Three pages had a real mid-token break: statutory (staff numbers and dates), feed (dataset ids), and audit (checked, plain prose hyphen, not a fault). See the fixes below.

## Rows taken

Width is the one the scout named. "Verdict" is what I found live.

| # | Page | Width | Scout (level, words) | Verdict | File changed |
|---|---|---|---|---|---|
| 1 | #/reports/elements | 390 | L2 MAJOR: rows run past the card, "31 peop" clipped. L6 MAJOR: spills right. | Not a fault: scrolls in its box (table 560 px in an auto box; nothing lost). | none |
| 2 | #/reports/files | 390 | L2 MAJOR: salary-file row clipped. L6 MAJOR: status clipped. | Not a fault: scrolls in its box. | none |
| 3 | #/reports/headcount | 390 | L2 MAJOR: Turnover clipped. L6 MAJOR: Turnover cut. | Not a fault: scrolls in its box. | none |
| 4 | #/reports/journal | 390 | L2 MAJOR: debit values clipped. L6 MAJOR: cut at right. | Not a fault: scrolls in its box. | none |
| 5 | #/reports/sign-offs (scout wrote sign_offs / sign-offs) | 390 | L2 MAJOR: Asked, Decided, Outcome clipped. L6 MAJOR: cut at right. | Not a fault: scrolls in its box (screenshot checked). Route spelling is `sign-offs`; `sign_offs` shows an empty page. | none |
| 6 | #/reports/trend | 390 | L2 MAJOR: Gross and Change clipped. | Not a fault: scrolls in its box. | none |
| 7 | #/reports/builder | 390 | L3 MAJOR: result table cut off, later columns hidden. | Not a fault: 793 px table in an auto box, every column reachable. | none |
| 8 | #/reports/employer-cost | 390 | L3 MAJOR: Total and second figure cut off. L5 MINOR: amounts clipped. | Not a fault: scrolls in its box. | none |
| 9 | #/reports/forecast | 390 | L3 MAJOR: Actual and over or under cut off. | Not a fault: scrolls in its box. | none |
| 10 | #/reports/leave | 390 | L3 MAJOR: sick and other figures cut off. | Not a fault: scrolls in its box. | none |
| 11 | #/reports/statutory | 390 | L3 MAJOR: preview table cut off, Department onward hidden. | Partly a fault, now fixed. Staff numbers and dates split across lines inside a cell ("ZB-" / "0013", "2023-04-14"). Department and later columns still scroll in the box (not a fault). Fixed: cells do not wrap, so the table scrolls in its box instead. Checked at 390 by screenshot and by word-split measure (0 splits after). | apps/web/src/reports/builder/statutory.module.css |
| 12 | #/reports/variance | 390 | L3 MAJOR: change figures cut off; chart labels cramped; values on pale bars faded. L5 MINOR: "+AED 1" clipped. | Not a fault as to the table: scrolls in its box. Chart label "Leaver (part mont…" is shortened, but the full label is in the table below (checked). The faded bar values were not seen in my screenshot and were not changed. | none |
| 13 | #/reports/feed | 390 | L5 MAJOR: "Datasets you may read" column names break mid-word ("Departme", "Nationalit", "Pay monthl"); last column cut. L1: judged fine. | Headers are not broken mid-word; they are cut by the table's own box (not a fault). Real fault found: a dataset id breaks at its hyphen ("leave-" / "balances"). Fixed: the id does not wrap. Screenshot after the fix checked. | apps/web/src/reports/builder/Feed.tsx, apps/web/src/reports/builder/feed.module.css |
| 14 | #/reports/cost-budget | 390 | L6 MAJOR: "On b…" and AED values cut. | Not a fault: scrolls in its box. | none |
| 15 | #/reports/gratuity-liability | 390 | L6 MAJOR: "Not counted" column cut. | Not a fault: scrolls in its box. | none |
| 16 | #/reports/loans | 390 | L6 MAJOR: Borrowed values clipped. | Not a fault: scrolls in its box. | none |
| 17 | #/reports/summary | 390 | L6 MAJOR: September values clipped. | Not a fault: scrolls in its box. | none |
| 18 | #/reports/workforce-plan | 390 | L6 MAJOR: People now and Signed-off clipped. | Not a fault: scrolls in its box. | none |
| 19 | #/reports/it-dashboard | 390 | L7 MAJOR: "Where it stands" text runs past the card edge, clipped. | Not a fault: the text sits in the table's own box and scrolls there; no page scroll. | none |
| 20 | #/reports/dews-statement | 1440 | L6 MINOR: heading overlaps the sub-nav strip. | Fault, fixed. The "not configured" view had no page padding, so the title sat under the tab strip. It now uses the report page padding. Screenshot checked. | apps/web/src/reports/pension/PensionReports.tsx |
| 21 | #/reports/pension-contributions | 1440 | L6 MINOR: heading overlaps the sub-nav strip. | Fault, fixed by the same change (same view). Screenshot checked. | apps/web/src/reports/pension/PensionReports.tsx |
| 22 | #/reports/analysis | 1440 | L3 MINOR: last row cut at the bottom edge of a fixed-height box. | Not a fault: the box scrolls vertically (overflow-y auto, 612 px box, 640 px content). | none |
| 23 | #/reports/builder | 1440 | L3 MINOR: last visible row cut through at the bottom. | Not a fault: vertical scroll box (540 px box, 1517 px content). | none |
| 24 | #/reports/owner-brief | 1440 | L3 MINOR: last row (Documents) cut through at the bottom. | Not a fault: vertical scroll box (612 px box, 970 px content). | none |
| 25 | #/reports/documents | 390 | L5 MINOR: "Expires" date cut ("15 October 20"). | Not a fault: the date is in a scroll box; it does not break mid-word. | none |
| 26 | #/reports/audit | 390 | L7 MINOR: audit trail table clipped in card. | Not a fault: the trail renders as a list at 390 px; nothing is cut off (screenshot checked). | none |

## Not fixed, and why

- Row 12 (variance): the bar values "faded" on pale bars was not seen in my screenshot; I did not change the chart colours.
- Shared, outside my folders (not changed): every framed report table scrolls inside its own box at 390 px, but the box shows no scroll cue (no fade or scrollbar at the edge). That is why the scouts read the rows as clipped. A scroll cue in the shared framed table (ui/templates ReportPage) would settle this for all report pages. Suggest this to the controller; not done here.
- No row needed a change outside apps/web/src/reports.

## Tests and checks

Every test changed or added: none. No test was weakened, skipped, or removed. No golden file, allow-list or baseline was touched. No figure, label, link or guard was changed; the only text on the pages is unchanged.

Exit codes (foreground, real):

- `pnpm -r typecheck` > log: exit=0
- `pnpm lines`: exit=1 once (Feed.tsx line 82 was 81 characters); fixed; rerun: exit=0 ("line length ok (max 80)")
- `pnpm vitest run tests/unit/builder-feed.test.tsx tests/unit/builder-statutory-ui.test.tsx tests/unit/builder-statutory.test.ts` (in apps/web): exit=0, 3 files, 27 tests passed
- `pnpm vitest run tests/unit/pension-render.test.tsx tests/unit/pension-reports.test.ts tests/unit/pension-state.test.ts tests/unit/pension-words.test.ts tests/unit/pension-journal.test.ts tests/unit/pension-model.test.ts` (in apps/web): exit=0, 6 files, 48 tests passed

Preview server: started on port 4311 (E2E_PORT), the checkout's own build. No e2e spec was run in this session; the brief lists typecheck, lines and unit tests as the checks.

Screenshots were taken for review in the session scratchpad and are not committed.
