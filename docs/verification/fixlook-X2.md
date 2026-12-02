STATUS: NOT DONE: 3 of the 9 MAJOR people faults are fixed in my folders; the rest are in folders I may not edit or need a copy decision (see table)

Branch: claude/fixlook-x2 (base claude/design-joined-c). Sections: people.
Checks run in the foreground after the edits:
- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0 (max 80)
- vitest team, expiry-feed, postings, recruiting: 4 files, 36 s, all passed
- vitest rtl-css, style-rules, tokens, type-scale, density, report-page-framed: 6 files, 77 tests, all passed

## Faults (people section, MAJOR and MINOR rows from the nine look reports)

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/people/team/org | 390 | Nested org cards run past the right edge (L9 MAJOR, L3 MINOR, L5 MINOR) | FIXED. The phone level list had 21 px indent added to a 100% width, so it overflowed by 21 px. Now auto width, 12 px indent per level. Checked at 390 with Expand all: no org card past the edge. | people/team/org.module.css |
| #/people/papers/expiring | 1440, 390 | Open / Upload renewal buttons out of step with rows (L7, L8, L9 MAJOR) | NOT FIXED. Each row's actions are in the template's fixed 216 px action column (ui/templates FilterList `.actRow`). Open, Start renewal and Share with PRO do not fit on one line, so Open wraps above its row. A CSS-only fix in my folder did not align them, so I reverted it. Needs the ui template column or a layout change: outside my folders. | none |
| #/people/recruiting/postings | 390 | Table runs past the card, Post button cut, Detail wraps badly (L2, L6 MAJOR) | FIXED. The table was squeezed to the box, so cells broke. It now keeps 640 px and scrolls inside its own region. Post is reachable by scrolling. | postings/postings.module.css |
| #/people/recruiting/reports | 390 | Stage conversion third column cut off (L6 MAJOR) | FIXED. The bar column was squeezed to nothing and could not scroll. Bar now keeps 120 px, so the table scrolls inside its box. | recruiting/recruiting.module.css |
| #/people/growth/performance | 390 | Goals column runs past the card, "0 done, 4 on track" clipped (L2, L6 MAJOR) | NOT FIXED. The page is drawn by ui/templates/ReportPage.tsx (outside my folders). Needs the template fixed. | none |
| #/people | 390 | Status word overlaps "Open" hint, reads "OpenActive" (L5, L7 MAJOR) | NOT REPRODUCED in steady state. The Open hint replaces the status on the focused row; the overlap is a mid-transition capture. Not changed. | none |
| #/people/emp-001, emp-002, emp-003 | 1440, 390 | Equipment row: "Old: 7 years" pill overlaps item text (L7 MAJOR, L1 and L3 MINOR) | NOT FIXED. The row is drawn by it/Equipment.tsx (IT folder, not mine). | none |
| #/people/papers/requests, requests/access, requests/travel | 1440 | Avatar and grade chip overlap request titles or names (L1 MAJOR; L2, L3 MINOR) | NOT FIXED. Drawn by ui/GradeChip.tsx FaceWithGrade in the FilterList template (ui, not mine). | none |
| #/people/team/org/emp-016 | 1440, 390 | Top bar and tab strip render twice mid-page (L8 MAJOR) | NOT FIXED. Shell/ui cause, or a capture artifact of the sticky header (the L8 scout said so at 390). Not mine. | none |
| #/people/growth/appraisals/cyc-2026-q4/reports | 1440 Arabic | Whole page in English in the Arabic UI (L4 MAJOR) | NOT FIXED. The strings are English-only by design in people/appraisal/words.ts ("English only, Arabic hidden"). Adding Arabic is a text change and needs i18n and native review: not a look fix. | none |
| #/people/verify/check | 1440 Arabic | Copy stays English (L9 MINOR) | NOT FIXED. Same kind of text gap as above. | none |
| #/people/emp-001 (denial page) | 1440, 390 | Denial copy tells the employee to use the demo switcher (L8, L9 MINOR) | NOT FIXED. Text change, not a look fix. | none |
| #/people/moves/requisitions | 390 | Stat cards wrap 2 + 1 (L2 MINOR) | NOT FIXED: minor, time. | none |
| #/people/recruiting/board | 1440, 390 | Interview card taller than neighbours (L8 MINOR) | NOT FIXED: minor, time. | none |
| #/people/recruiting/referrals | 1440, 390 | Native select for Position (L8 MINOR) | NOT FIXED: minor, time. | none |
| #/people/recruiting/pool-match | 390 | Talent-pool table cramped (L5 MINOR) | NOT FIXED: minor, time. | none |
| #/people/papers/letters | 1440, 390 | Grade badges touch the avatar and name (L2 MINOR) | NOT FIXED: ui FaceWithGrade, as above. | none |
| #/people/team/grades | 390 | Starting-grades rows wrap heavily (L9 MINOR) | NOT FIXED: minor, time. | none |

## Other notes
- The Arabic-copy and demo-copy rows need a text decision from the owner, not a look fix.
- Not run: the e2e specs and the phone-no-sideways spec. The brief's live checks were done with Playwright screenshots and measurements only.
- Not committed: screenshots, scratch scripts.
