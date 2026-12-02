STATUS: NOT DONE: #/intel-pay/slider still has the browser's own range sliders and person select (the kit has no slider or select); the MINOR rows were not taken; #/talent-succession/report and #/talent-payprop/report were judged by the brief's rule (they scroll in their box) and their cause sits in ui/templates, which this worker may not edit.

# FIXLOOK X5: report

Branch: claude/fixlook-x5 (base: origin/claude/design-joined-c)
Sections: intel, intel-pay, okr, learning, talent, talent-assess, talent-payprop, talent-succession, review360
Scout reports read: docs/verification/look/L1.md to L9.md (branches claude/look-L1 to claude/look-L9).
Live check: preview server on port 4311 serving this checkout's build, signed in as seat `hr`. Widths 390 and 1440. Measurements were taken with a script (page scroll width, each table's nearest scrolling box, control sizes, text sizes, cell overflow) and by looking at screenshots.

## Rows taken (BLOCKER and MAJOR, whose address starts with one of X5's sections)

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/intel/pension | 390 | L3, L6 MAJOR: page scrolls sideways; pension table about 831 px wide | FIXED. Before: page scroll width 831 at 390. After: 390, no sideways scroll. The table wrapper grew to the table's width because the page's grid column could grow. The grid column now cannot exceed the page. The select in the emirate column was also cut to two letters once the table had its own box; it now keeps a minimum width, so the table scrolls in its box and the option text stays readable. | apps/web/src/emirati/pages.module.css |
| #/intel/skills | 390 | L9 MAJOR: consent checkbox 6 x 13 px, reads as a bullet | FIXED. Before: 6 x 13. After: 13 x 13, level with the first line of its label; the label row is 44 px tall (its tap target). | apps/web/src/intel/ops/ops.module.css (`.check`) |
| #/okr/tree | 390 | L9, L8 MAJOR: each level indents further; deepest rows about a third of the width | FIXED. Each level now steps in 16 px on a phone (was 32 px). After: rows at depth 1 to 4 are at least 273 px wide of 324 px. I did not measure depth before the change. | apps/web/src/okr/Tree.module.css |
| #/review360/ninebox/cyc-2026-q4 | 390 | L8 MAJOR: nine-box cells squeezed to three narrow columns; cell text cut and overlapping | FIXED. Before: text inside each cell box overflowed by 10 px (scroll width 95, box width 85). After: no overflow (95 and 95). Cells keep three columns, with a smaller gutter and padding on a phone. No word breaks mid-word. | apps/web/src/review360/review360.module.css |
| #/intel-pay/slider | 1440 | L1 MAJOR: native full-width person select, native range sliders, browser fieldset box in card | PARTLY FIXED. The browser's fieldset box is removed (`.field` reset). NOT FIXED: the range sliders and the person select are still the browser's own controls. The kit has no slider or select component, so this needs a kit control, not a CSS tweak. | apps/web/src/intel/pay/ip.module.css |

## Rows checked and judged NOT A FAULT (table scrolls inside its own box)

Each table below is wider than the phone, sits in a box with overflow-x auto, and scrolls sideways inside that box. The page does not scroll sideways. Its columns are 51 px to 195 px wide and no word breaks mid-word. The brief's rule: "not a fault: scrolls in its box". The boxes show no scroll cue; that is the shared table pattern and was not changed.

| Page | Width | Scout's words | Measured (box, table) |
|---|---|---|---|
| #/intel-pay/liability | 390 | L2 MAJOR: by-person table past card; Leave value and Total clipped | box 322, table 596 |
| #/intel/equity | 390 | L2 MAJOR: comparison table past card | box 356, table 602 |
| #/learning | 390 | L2 MAJOR: People table past card; Overdue clipped | box 324, table 443 |
| #/learning/reports | 390 | L3 MAJOR, L8 MAJOR: course and department tables cut; "Overdue" shown as "O" | box 324, tables 524 and 506; the squeeze in the scout's note is not present (min column 51 px) |
| #/intel-pay/dependants | 390 | L3, L6 MAJOR: register table cut; dates one word per line | box 322, table 415 |
| #/intel/decisions | 390 | L3 MAJOR: learning-by-type columns hidden | box 324, table 476 |
| #/intel/esg | 390 | L3 MAJOR: commuting table, km inputs and Source cut | boxes 324, 324, 290; tables 324, 324, 643 |
| #/intel/exit | 390 | L6 MAJOR: Ending and Last day cut | boxes 324, tables 450 and 409 |
| #/intel-pay/lattice | 390 | L6 MAJOR: table squeezed, clipped | box 322, table 340 |
| #/okr/report | 390 | L3, L6, L8 MAJOR: Target, Progress, State hidden; Now clipped | box 356, table 698 |
| #/talent-assess/results | 390 | L2, L6 MAJOR: Assessment and action columns clipped | box 356, table 467 |
| #/talent-succession/report | 390 | L2, L6 MAJOR: Ready now and Emergency clipped at the right edge | stacked rows are 560 px wide in a 358 box; they scroll inside the box. CAUSE IS OUTSIDE X5: the phone rule `.table { min-inline-size: 560px }` in apps/web/src/ui/templates/templates.module.css also applies to the stacked card rows of ReportPage. Suggested fix for the controller: drop that minimum for the stacked layout. Not edited (ui is not this worker's folder). |
| #/talent-payprop/report | 390 | L2, L6 MAJOR: rating rows past card; "AED" cut off | same cause as succession (ReportPage, 560 px stacked rows in a 356 box) |
| #/okr/company | 390 | L8 MAJOR: dense small text, chips 10 to 11 px, about 6,300 px long | measured: no text under 12 px on the page; the length is content. Not changed. |

## Tests and checks (foreground, real exit codes)

| Check | Command | Exit | Result |
|---|---|---|---|
| Typecheck | `pnpm -r typecheck` | 0 | all packages Done |
| Line length | `pnpm lines` | 0 | line length ok (max 80) |
| Unit batch 1 | `npx vitest run` on intel-contractors, intel-ramp, intel-nav, review360-logic, okr-math, okr-access, intel-housing, intel-pay, boundaries, module-boundary (run in apps/web) | 0 | 10 files, 121 tests passed |
| Unit batch 2 | `npx vitest run` on intel-ppe, intel-clash, pension-model, intel-oneone, intel-busfactor, emirati-words, intel-creep, emirati-state, intel-rollcall, okr-model, intel-skills, review360-requests (run in apps/web) | 0 | 12 files, 117 tests passed |

No test was changed, skipped or deleted. No golden file, allow-list or baseline was touched. No text was changed. Only the five CSS modules listed above were edited. No screenshot is committed.

## MINOR rows not taken (time)

Not taken, in X5's sections: #/intel/emiratisation, #/intel/settings, #/intel/whatif, #/intel/culture-settings, #/intel/governance-settings, #/intel/law, #/intel/ops-settings, #/intel/roll-call, #/intel/skills (native checkboxes and selects; 13 px boxes), #/learning/paths, #/learning/catalogue, #/learning/mine, #/learning/reports and #/learning (active chip is a solid black pill; this is the shared tab bar, outside X5's folders), #/intel-pay/travel (English sentences in Arabic), #/intel/pulse (Arabic strings in English), #/okr/checkins (Arabic strings in English), #/okr/me (button touches intro text), #/okr/dashboard (objectives table squeezed), #/intel/pay/holdback (table clipped, phone), #/intel/pay/lattice (grade cards uneven), #/intel/travel (empty page with a PDF download), #/intel/latency (grid past the right edge), #/intel/report and the "Skip to the page" pill (shell, outside X5's folders), #/review360/subject (comments label tight), #/talent-verify (heavy top rule), #/intel/clash, #/intel/one-on-one and #/talent-assess/interviews (native selects and inputs).

## Outside X5's folders (for the controller)

1. apps/web/src/ui/templates/templates.module.css: phone `.table { min-inline-size: 560px }` also applies to ReportPage's stacked card rows. Cause of the clipped rows on #/talent-succession/report and #/talent-payprop/report.
2. Shared tab bar (ui): active sub-tab is a solid black pill on the learning and other pages.
3. Shell: "Skip to the page" pill is visible on several pages.
4. Kit: no slider or select component; native range inputs and selects remain on #/intel-pay/slider and elsewhere.
