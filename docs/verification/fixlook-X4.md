STATUS: NOT DONE: two MAJOR rows (avatar overlapping the name on #/pay-run/fines and #/pay-run/loans at 1440) are caused in the shared list template ui/templates/FilterList.tsx, outside my folders; MINOR rows only partly taken

Look fixer X4. Branch claude/fixlook-x4, base origin/claude/design-joined-c.
Sections: time-off absence compoff time schedule pay-run payelements.
Seats used to open pages: hr (L1-L4 rows), gm, manager, as the scouts used them.
Method: preview server on port 4273 built from this checkout; each page
opened at 390 and 1440 with localStorage signedIn set, measured with a
script (page overflow, clipped leaf text, scroll boxes, words wider than
their box) and each changed page screenshot and looked at.

## Rows taken (BLOCKER or MAJOR in my sections)

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/pay-run/pay | 390 | Net amount "AED 908,430.94" cut at right edge (L6, known real) | FIXED. Figure stays whole; steps to 22 px under 600 px | apps/web/src/payrun/PayRun.module.css |
| #/payelements/contributions | 390 | Source column too narrow; words break mid-word ("uns our ce", "offic ial") (L5) | FIXED. Table keeps 36 rem and scrolls in its box; no mid-word breaks | apps/web/src/pay/elements/elements.module.css |
| #/pay-run/gate/holds | 1440 | Card runs edge to edge; table clipped at fixed height, rows after 5th cut off (L1) | FIXED. Outer full-width card replaced by a plain div; the list template's own frame gives the gutter; 70vh clip removed. Same wrapper fixed on #/pay-run/gate (checks) and #/pay-run/gate/advice, which had the identical edge-to-edge card | apps/web/src/pay/gate/Holds.tsx, Checks.tsx, Advice.tsx, gate.module.css |
| #/time-off | 390 | "Request time off" button sits directly on the lede (L8, MINOR in scout, treated as a button over text) | FIXED. The head's negative action margin pulled the button onto the lede; a phone-only slot gives it room | apps/web/src/timeoff/TimeOff.tsx, TimeOffV2.module.css |
| #/time-off/shifts/pay | 1440 | "Waiting for Arjun Menon" runs into the "Sign off Head office" button (L8, MINOR) | FIXED. Pill and button sit in a gapped flex cell | apps/web/src/shifts/BranchPay.tsx, shifts.module.css |
| #/pay-run/fines | 1440 | Avatar circle and grade chip overlap the driver name (L1) | NOT FIXED. Cause is the shared list row in ui/templates/FilterList.tsx (line 385, FaceWithGrade). ui/ is not my folder | none |
| #/pay-run/loans | 1440 | Avatar and grade chip overlap the person name (L1) | NOT FIXED. Same shared cause as fines | none |
| #/pay-run/settlements/emp-001 | 1440 | "No such settlement" for the listed route (L1) | NOT A LOOK FAULT. The seat's list links to settlement ids that are not in the demo data (L5 said the same). Needs a route-list or data change | none |
| #/pay-run/settlements/emp-002 | 390, 1440 | Same not-found page for a route the HR seat is given (L2) | NOT A LOOK FAULT. Same as emp-001 | none |
| #/time-off/more/wfh | 390 | Rows run past the card; Days, Allowed, Status clipped (L2, L6) | NOT A FAULT: scrolls in its box (box 356 px, content 560 px, overflow-x auto) | none |
| #/time-off/shifts | 390 | Roster cut at right; Wed to Fri cut off (L2, L6, L8) | NOT A FAULT: scrolls in its region (box 358 px, content 1006 px); no word breaks | none |
| #/time-off/more/liability | 390 | Leave table cut at right (L6) | NOT A FAULT: scrolls in its box (356 / 560) | none |
| #/time-off/shifts/pay | 390 | Pay calendar cut; "Head office" column cut (L8, L5) | NOT A FAULT: scrolls in its box (322 / 640) | none |
| #/time-off/shifts/reports | 390 | Report tables clipped on all four reports (L8) | NOT A FAULT: each report scrolls in its box (322 / 640) | none |
| #/time-off/roster | 390 | Grid cut at right (L8); day columns cut on first view (L6, MINOR) | NOT A FAULT: scrolls in its region (356 / 820) | none |
| #/time-off/against | 390 | Attendance rows run off the right edge (L8, L5) | NOT A FAULT: scrolls in its box (356 / 560) | none |
| #/time-off/register | 390 | Grid cut at "F 13" (L8) | NOT A FAULT: rows fit the card at 390 in the screenshot; no clipping measured | none |
| #/time-off/more/wfh (L7) | 390 | Table clipped in card (L7, MINOR) | NOT A FAULT: as above | none |
| #/absence/balances | 390 | Leave table wider than phone; Left, Next day pays, Whose rule cut (L3, L8) | NOT A FAULT: scrolls in its box (324 / 520) | none |
| #/absence/person/emp-016 | 390 | Same clipped table (L8) | NOT A FAULT: scrolls in its box (324 / 520) | none |
| #/compoff | 390 | People table: Waiting for sign-off and Lapsed hidden, no scroll cue (L3, L8) | NOT A FAULT: scrolls in its box (324 / 560). The scroll cue is a style choice, not a brief fault | none |
| #/time/more/branch-pay | 390 | Pay calendar runs off the right edge (L3) | NOT A FAULT as an address: "This page does not exist" for the HR seat. The real page #/time-off/shifts/pay was checked (row above) | none |
| #/schedule/list | 390 | Scheduled report cards cut at right (L6) | NOT A FAULT: cards sit in the table's scroll region (356 / 560) | none |
| #/schedule/log | 390 | Run-log values cut at right edge (L5, MINOR) | NOT VERIFIED beyond the scroll region it shares with #/schedule/list | none |

## MINOR rows, not taken (time went to the MAJOR rows)

- #/pay-run/corrections 1440: table band mismatch; #/pay-run/off-cycle, #/pay-run/revisions: band mismatch. Not fixed.
- #/pay-run/gm, #/absence, #/schedule/list, #/schedule/log: heavy dark top rule on the empty-state card. Shared empty-state styling, outside my folders. Not verified in code.
- #/time-off/overtime 1440: avatar badge overlaps name. Same shared list row as fines and loans; not fixed.
- #/compoff 1440: "Waiting for you" card boxed inside a card. Not fixed.
- #/absence/balances 1440: native person select and number fields. Not fixed.
- #/pay-run/recon 1440: empty gap in the statement card. Not fixed.
- #/time-off/today, #/time-off/team-today: two empty placeholder bars under the KPI row. Not fixed.
- #/time-off/shifts 1440 Arabic; #/time/overtime (address does not exist for the HR seat). Not fixed or not verified.

## Shared-code causes outside my folders (for the owner of ui/)

- ui/templates/FilterList.tsx: the row face (FaceWithGrade, line 385) overlaps the name in the 1440 row layout (fines, loans, overtime).
- The shared empty-state card draws a heavy top rule (absence, schedule, pay-run).
- The page head's action row uses a negative block margin (ui/templates/templates.module.css .actions), so any head button sits on the lede at 390. Fixed only on #/time-off, with a page-local slot.
- The "Skip to the page" pill is visible in the captures (shell).

## Checks (real exit codes, foreground)

- pnpm -r typecheck: exit 0 (run after each folder change; last run after BranchPay)
- pnpm lines: exit 0 (last run after BranchPay; "line length ok (max 80)")
- apps/web: npx vitest run on the test files that name these folders:
  - pay-elements, pay-effects-render, pay-effects-hold, salary-file-hidden, issued-run-rules, paycorr-render: exit 0, 6 files, 57 tests
  - people-timeoff, report-page-framed, kit-tabs, peopleterms-render: exit 0, 4 files, 35 tests
  - pay-effects-render, pay-effects-hold, hirepol, payroll-extras, selpay, pay-items batch: exit 0, 10 files, 122 tests
  - checks-wp, boundaries, module-boundary: exit 0, 3 files, 31 tests
  - shift-change, rotation, shifts: exit 0, 3 files, 54 tests
- Not run: the whole web suite, the link walk, the golden shard, e2e specs (not in this brief's check list). No test changed, skipped or deleted. No allow-list, baseline or golden file touched.

## Money and masking

No figure text, masking helper, Money call, guard or refusal was changed. The pay figure is the same Money component at a smaller token size on phones only.

## Screenshots

Kept outside the repo (not committed): scratchpad only.
