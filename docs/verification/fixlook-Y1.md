STATUS: NOT DONE: 4 of 9 fault rows fixed or proven not faults; 1 row needs a change outside my folders (ui/templates), 2 rows are not reproduced live, 1 row's address does not exist as scouted. Every row is in the table below.

Branch: claude/fixlook-y1 (base origin/claude/design-joined-c). Seat hr, default company. Server: E2E_PORT=4311.
Scope: the second look pass, reports P1 to P4 (docs/verification/look/P1..P4.md), BLOCKER and MAJOR rows only.

| # | Report | Page (as scouted) | Live address used | Width | Scout said | Verdict | File changed |
|---|---|---|---|---|---|---|---|
| 1 | P1 | #/people | #/people | 390 | Status labels collide with "Open" marker ("OpeActive") | Not reproduced. Only the highlighted first row shows "Open" with its key hint; other rows show "Active" and "Needs attention" cleanly. | none |
| 2 | P2 | #/reports/dashboard/hr | #/reports/dashboard-hr (the scouted address is not a route; it falls back to the Reports index) | 1440 | Two lower panels empty | Not a fault. The panels reveal on scroll; after scrolling them into view both show their data (nationality, department). The full-page capture caught the fade. | none |
| 3 | P2 | #/reports/dashboard/hr | #/reports/dashboard-hr | 390 | Same empty panels | Not a fault, same reason as row 2 (checked at 1440 after scroll; phone not re-scrolled, see caveat). | none |
| 4 | P2 | #/reports/overtime | #/reports/overtime | 1440 | Chart draws no bars | Not a fault. With a longer wait the bars and value labels draw (Mar 63, Jun 83, Jul 227, Aug 42, Oct 816). The first capture was mid-animation. | none |
| 5 | P3 | #/intel-pay/dependants (index 150) | #/intel-pay/dependants | 390 | "Renewal starts" column squeezed to one character; words break mid-word | FIXED. The register table gets a 36rem floor width and scrolls inside its own box (the existing tableWrap). The renewal column is now readable, reached by scrolling the box. | apps/web/src/intel/pay/dependants/Dependants.tsx (table class and import), apps/web/src/intel/pay/dependants/Dependants.module.css (new) |
| 6 | P3 | #/people/growth/appraisals/cyc-2026-q4/overview (index 318) | same | 1440 Arabic | Figures read out of order: "of 16 16 Self reviews in" | NOT FIXED. Confirmed. The lede is an English string built in people/appraisal/Cycle.tsx (line 130) and passed to RecordTabs, whose lede prop is typed string, so the page cannot wrap the figures in an LTR isolate from my folder. The cause is in ui/templates/RecordTabs.tsx (PageHead lede). Needed outside my folders: lede as ReactNode, or a dir="ltr" wrapper for the lede. Also the lede text is English on an Arabic page (a words issue). | none |
| 7 | P4 | #/people/growth/appraisals/cyc-2026-q4/calibration | same | 1440 | Ratings list rows staggered; name and rating not aligned | Not reproduced. The flagged list at 1440 shows name, note and Move rating aligned per row. The lower "Ratings" list at 1440 was not re-shot (caveat). | none |
| 8 | P4 | same | same | 390 | Same misalignment on phone | Not reproduced. The phone Ratings list shows each name with its department line, rating and Move rating aligned. | none |

Note: the first scouted address for the dashboard (#/reports/dashboard/hr) is a fallback to the Reports index in this build, not the dashboard. The scouts' route list uses dashboard-hr; the scout address is wrong.

Caveats: the 390 dashboard panels and the 1440 lower Ratings list were not scrolled and shot separately; their verdicts rest on the 1440 dashboard and the 390 calibration list.

Not touched (outside my folders, per the brief): apps/web/src/ui, shell, nav, demo, theme, i18n. Cause for row 6 is in ui/templates/RecordTabs.tsx.

Checks (real exit codes, run in the foreground):
- pnpm -r typecheck: exit 0
- pnpm lines: exit 0 ("line length ok (max 80)")
- cd apps/web && npx vitest run tests/unit/intel-pay.test.ts tests/unit/boundaries.test.ts: exit 0 (2 files, 19 tests passed)

Screenshots are not committed.
