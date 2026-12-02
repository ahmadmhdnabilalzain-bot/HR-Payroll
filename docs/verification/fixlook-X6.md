STATUS: NOT DONE: the Guide empty-state rule (black top border) is drawn by ui/templates, which I may not edit, and two MAJOR rows need wording changes that the text rule forbids; MINOR rows were not reached.

# Look fixer X6: report

- Branch: claude/fixlook-x6, base origin/claude/design-joined-c
- Sections: exppolicy, assist, me, intranet, second-step, meetings, calsync, notify-email, photo-privacy, security-review, wfh-agent
- Scout reports read: docs/verification/look/L1.md to L9.md on claude/look-L1..L9 (scout rows in the table below quote them)
- Method: preview server on E2E_PORT 4371 from this checkout's build; each page measured in the browser (h1 left edge, document width) and looked at as a screenshot at 390 and 1440. Seats: scout's seat for each page.
- No sub-agents were used (FIXLOOK brief).
- Root cause found for most gutter faults: these pages drew their own frame (a local `.frame`/`.page` with no inline padding, or a sibling after a page's own frame), so content sat at x=0 on the phone and at the sidebar edge (x=216) on desktop. The fix uses the shared page shell `ui/templates/templates.module.css` `.page` (the same class the other pages use: h1 at x=16 on the phone and x=260 on desktop, measured after the change).
- Note: the scouts wrote `#/me/report_incident`; the real address is `#/me/report-incident`.

## Rows

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/exppolicy/mine | 390 | MAJOR: no side gutter, h1, text and card run x=0 to 390 (L9) | Fixed: h1 left 0 to 16 | exppolicy/Breaches.tsx, exppolicy/ExpView.tsx, exppolicy/exppolicy.module.css |
| #/exppolicy/mine | 1440 | MAJOR: flush to sidebar and right edge (L9) | Fixed: h1 216 to 260, card ends at the gutter | same as above |
| #/exppolicy/breaches | 390 | MAJOR: no side gutter (L1); intro runs to the edge (L6, MINOR) | Fixed: h1 0 to 16 | exppolicy/Breaches.tsx |
| #/exppolicy/breaches | 1440 | MAJOR: empty-state card to the screen edges, black top rule (L1) | Gutter fixed (216 to 260). Black top rule NOT fixed: it is the Guide template's rule, ui/templates/guide.module.css line 7 (outside my folders) | exppolicy/Breaches.tsx |
| #/exppolicy/setup | 1440 | MAJOR: page title collides with the wrapped tab row; no gutter (L3). L6 also: heading overlaps the sub-nav | Fixed: the title now sits 40 px under the tabs (h1 top 159 to 199, the same as every page); gutter 216 to 260 | exppolicy/Setup.tsx |
| #/exppolicy/setup | 390 | MAJOR: no side gutter (L3) | Fixed: h1 0 to 16 | exppolicy/Setup.tsx |
| #/assist/ask | 390 | MAJOR: no 16 px gutter; title, demo box, input edge to edge (L2, L9) | Fixed: h1 0 to 16 | assist/Assistant.tsx, assist/assist.module.css |
| #/assist/ask | 1440 | MINOR: content starts at sidebar edge (L2, L8, L9) | Fixed as part of the same change (216 to 260) | same |
| #/assist/rules | 390 and 1440 | MAJOR: raw internal rule keys shown as headings (own.leave-balance, company.net-pay, ...) (L5, L8, L9) | NOT fixed: this is wording, and the text must stay. Needs a plain-name decision in words/i18n. Gutter fixed as part of the change (0 to 16) | assist/Rules.tsx, assist/assist.module.css |
| #/assist/scan | 1440 | MINOR: same offset as ask (L9) | Fixed as part of the same change | assist/receipt/Scan.tsx |
| #/second-step | 390 | MAJOR: no gutter (L2 names the raw route labels) | Gutter fixed: h1 0 to 16 | second-step/SecondStepPage.tsx, second-step/second-step.module.css |
| #/second-step | 390 and 1440 | MAJOR: raw internal server route names printed as labels (approvePayRun, putEmployeeBank, ...) (L2) | NOT fixed: wording; the routes line is the text the page shows. Needs a decision on plain names | none |
| #/second-step | 1440 | MAJOR: solid black native checkboxes (L2) | NOT changed: the native checkbox is the only checkbox control; the kit has none. Left as is | none |
| #/security-review | 1440 | MAJOR: tab row overlaps the "Security review" heading (L7, viewport-verified) | Fixed: title now 40 px under the tabs (h1 top 159 to 199); gutter 248 to 260 | security-review/SecurityReview.tsx, security-review/security-review.module.css |
| #/intranet/pages | 1440 and 390 | MAJOR: dark outline on the selected tab (L7); black card top border (L7) | Tab: fixed (selected tab is a surface with a faint edge, as the kit segments). Black top border: NOT fixed, Guide template in ui/templates (guide.module.css line 7) | intranet/intranet.module.css |
| #/intranet/directory | 1440 | MAJOR: dark outline on the selected chip (L7) | Fixed: this is the same intranet Tabs strip (the selected "Directory" tab) | intranet/intranet.module.css |
| #/meetings | 1440 and 390 | MAJOR: thick black top border on the card (L7) | NOT fixed: the card is the Guide empty state (meetings/List.tsx line 86), its rule is ui/templates/guide.module.css line 7. Owner: ui | none |
| #/notify-email/mailbox | 1440 and 390 | MAJOR: thick black top border (L7) | NOT fixed: Guide empty state (notify/email/Mailbox.tsx line 37), same ui rule | none |
| #/photo-privacy | 1440 and 390 | MAJOR: thick black top border on result card (L7) | NOT fixed: Guide empty state (photo-privacy/PhotoPrivacy.tsx line 72), same ui rule | none |
| #/calsync | 1440 | MAJOR: browser-default fieldset box and native select; calendar cards run title into status (L1) | Fixed: the fieldset takes no browser box (legend kept); the card text has its own gap. Native select kept (no kit select exists) | calsync/Setup.tsx, calsync/calsync.module.css |
| #/me/attendance | 390 | MAJOR: day grid labels clipped ("Upcomi", "Presen") (L8, L9 MINOR) | Fixed: each cell keeps its words whole; the grid scrolls sideways inside its own region (role region, focusable) | clock/MyAttendance.tsx, clock/MyAttendance.module.css (new) |
| #/me/calendar | 390 | MAJOR: month grid wider than the screen, days 12 to 31 off screen (L8) | Not a fault: the grid already scrolls inside its own region (ui MonthCalendar, role region, focusable). Brief: a table that scrolls in its own box is not a fault | none |
| #/me/expenses | 390 | MAJOR: "Start from a receipt" at the bottom-left, cut at the edge (L8) | Fixed: the control sits in the page gutter, reachable above the bottom bar at the end of the scroll (checked) | home/extra/MyExpenses.tsx, home/extra/after.module.css (new) |
| #/me/expenses | 1440 | MINOR: button at x=216, not aligned (L9) | Fixed as part of the same change (x=260) | same |
| #/me/payslips | 390 | MAJOR: commission statement card edge to edge, no gutter (L9) | Fixed: card at x=16 to 374 | me/MyPayslips.tsx, me/after.module.css (new) |
| #/me/report-incident | 390 | MAJOR: outer panel edge to edge, no gutter (L9) | Fixed: panel at x=16 to 374. Box in a box (outer panel with inner table card) is still there, MINOR, not taken | time/finish/ReportIncident.tsx, time/finish/after.module.css (new) |
| #/me/timecard | 390 | MAJOR: "Your corrections" and footer panels edge to edge (L9); sticky "Log arrival" bar covers the top of the list | Corrections and footer panels: fixed (all at x=16 to 374), and the day table card, which was also at x=0 to 390. "Log arrival" bar: not a fault. It is docked above the bottom nav (clock/Bars.tsx), the list scrolls under it, and the last row is reachable (checked at the end of the scroll). The scout's capture was a full-page shot with a fixed bar | time/extra/MyTimeCard.tsx, time/extra/after.module.css (new) |
| #/wfh-agent/me | 1440 | MAJOR: red banner reads "The agent stopped: CONSENT_REQUIRED", raw key (L8) | NOT fixed: wording; the text must stay. Needs a plain-words decision in the wfhagent words | none |

Not taken (MINOR, time): #/me/help walkthrough and link spacing; #/me/tasks header band; #/me/sign cards at two thirds width; #/me/profile tab clip on the phone; #/me/appraisal duplicate "Message" button (a duplicate control, a behaviour question, not a look fix); #/me/timecard and #/me/report-incident box in a box; #/notify-email/settings raw "#/me/payslips" in the template text and native checkboxes; #/exppolicy/reports native month select; #/calsync/mine and the other Guide empty states (ui rule); #/me/expenses Arabic empty-state text in English (wording). Also not a fault: the "Skip to the page" pill in full-page captures (scouts L2 and L8 note it as a capture artifact).

## Shell-owned causes (for the ui and shell owners)

1. `ui/templates/guide.module.css` line 7: `border-block-start: var(--rule-w, 2px) solid var(--color-text)` is the black top border on every Guide empty state (meetings, notify-email/mailbox, photo-privacy, intranet pages, exppolicy breaches, calsync mine). Fix belongs there.
2. `ui/templates` MonthCalendar already scrolls in its own region (no change needed).
3. Native checkboxes and selects (second-step, calsync, notify-email, exppolicy/reports): there is no kit checkbox or select.

## Checks (real exit codes, foreground)

| Check | Exit |
|---|---|
| `pnpm -r typecheck` (final run, after the last edit) | 0 |
| `pnpm lines` (final run) | 0 ("line length ok (max 80)") |
| `cd apps/web && npx vitest run` exppolicy-render, exppolicy-logic, assist-rules, assist-receipt, assist-ai-ui, assist-draft, ask-line, second-step-render, second-step-rules, security-review-data (10 files, 123 tests) | 0 |
| `npx vitest run` intranet-render, intranet-logic, calsync-state, clock, clock-notice-setup, walkfix8-expenses, time-finish, payslips-list-render (8 files, 98 tests) | 0 |
| `npx vitest run` style-rules, tokens, group-tabs-fit, module-state, no-animate (5 files, 28 tests) | 0 |

Not run (not in the FIXLOOK checks): the whole web suite, the link walk, the golden shard, and the e2e specs. No test was changed, skipped or deleted; no allow-list, baseline or golden file was touched.

## Files

Changed: assist/Assistant.tsx, assist/Rules.tsx, assist/assist.module.css, assist/receipt/Scan.tsx, calsync/Setup.tsx, calsync/calsync.module.css, clock/MyAttendance.tsx, exppolicy/Breaches.tsx, exppolicy/ExpView.tsx, exppolicy/Setup.tsx, exppolicy/exppolicy.module.css, home/extra/MyExpenses.tsx, intranet/intranet.module.css, me/MyPayslips.tsx, second-step/SecondStepPage.tsx, second-step/second-step.module.css, security-review/SecurityReview.tsx, security-review/security-review.module.css, time/extra/MyTimeCard.tsx, time/finish/ReportIncident.tsx.

New: clock/MyAttendance.module.css, home/extra/after.module.css, me/after.module.css, time/extra/after.module.css, time/finish/after.module.css.

Folders outside my sections that were edited because they draw my pages: clock (attendance), home/extra (expenses), time/extra (timecard), time/finish (report-incident), me (payslips). Owners of clock, home, time may see these files in their diffs.

Screenshots: kept out of the commit (scratch only).
