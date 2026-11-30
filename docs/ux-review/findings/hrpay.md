# UX review: HR and Payroll group (reviewer `hrpay`)

Scope: People, Time off, Operations, Pay run, settlements, `#/me`, requests,
HR help desk, manager screens, and demo Story 1 end to end. Build served at
`http://localhost:4317`, 30 Nov 2026. Review only; nothing under `apps/` or
`packages/` was changed.

Evidence: 65 screenshots in `docs/ux-review/shots/hrpay/` (3.8 MB); metrics for
all 217 routes of the `hrpay` list at desktop and phone in
`docs/ux-review/tools/metrics/hrpay-hr-{desktop,phone}-{0,1,2}.json`; walk
scripts in `docs/ux-review/tools/tmp-hrpay/` (`demo.mjs`, `probe.mjs`).

## Verdict

Story 1 runs clean from start to finish at all three viewports: no page
errors, no dead buttons, every figure in the script is on screen. Home, the
"Why this number" panel and the sign-off stamp are the best-finished parts and
look like a serious product. The moment the demo leaves Home it is a different,
rougher product. Pay run pages drop the rail and switch to a second page frame
(1136 px centred, h1 at x=152) with a second h1 weight. The shared list
template reserves an empty 216 px action column, so the Settlements and Loans
tables wrap "James Whitfield" onto two lines beside 230 px of white space and
the row rules stop short of the card edge. The salary file page buries its
proof points ("63 lines", "No problems found") about 1,000 px down under a
wireframe-grade "The file's life" list. On a phone the People list is visibly
broken (status text printed over the grade chip) and a "Log arrival" bar plus a
help button sit on top of content on every HR screen. Documents expiring has a
broken action column. Across People, Pay run, Time off and Me I counted five
tab styles, nine table header styles and four button weights: it reads as
several teams' work, not one design system. Type discipline is good (5 of 217
routes off-token) and nothing overflows sideways.

## Findings

Severity A = embarrasses in a demo or breaks use, B = clearly lowers perceived
quality, C = polish. Effort S/M/L. Shot paths are relative to
`docs/ux-review/shots/hrpay/`.

| id | sev | effort | route | role | viewport | screenshot | what is wrong | exact fix | likely file |
|---|---|---|---|---|---|---|---|---|---|
| H1 | A | S | `#/pay-run/settlements`, `#/pay-run/loans` | hr | desktop, laptop | `demo-17-settlements-list--desktop.jpg`, `pay-run-loans--hr-desktop.jpg` | The list reserves a 216 px action column that is empty on these rows. Data is squeezed into the rest: "James Whitfield" wraps to 2 lines, "What is in it" to 3 lines, with about 230 px of blank card to the right. The header underline and row rules stop at x=1056 while the card ends at 1288. This is the first screen of demo step 1.5. | In `FilterList`, render `actRow`/`headActs` only when at least one visible row returns actions; otherwise use the plain row. Give the Person column `minmax(180px, 1.4fr)` so a name never wraps at 1280+. | `apps/web/src/ui/templates/FilterList.tsx` (lines 283 to 357), `apps/web/src/pay/Settlements.tsx:90` |
| H2 | B | S | every list with row buttons: `#/me`, `#/doc`, `#/me/timecard`, `#/people/papers/expiring` | hr, employee | desktop | `me--employee-desktop.jpg`, `doc--hr-desktop.jpg` | Row hairlines stop where the action column begins (x=1164 of a 1396 card) while the grey header band runs full width. Every table with an "Open" button looks cut off on the right. | Move the divider from `li + li > .row::before` to the `li` (or `.actRow`) so it spans both grid columns: `inset-inline: var(--space-4)` on the list item. | `apps/web/src/ui/templates/templates.module.css` (lines 468 to 480, 550 to 556) |
| H3 | A | M | `#/people/papers/expiring` | hr | desktop, phone | `people-papers-expiring--hr-desktop.jpg`, `people-papers-expiring--hr-phone.jpg` | Three actions per row ("Open", "Start renewal", "Share with PRO") wrap inside the 216 px column and stack to about 150 px per row; "Open" floats above the row it belongs to and a lone "Open" sits above the first row. Three control styles (outline button, outline button, text link) for one row. Reads as a layout bug. | One primary row action ("Start renewal", outline, 44 px) plus a "..." menu (`ui/templates/Menu.tsx`) holding Open and Share with PRO; the row itself already opens the record. Row height back to 56 to 64 px. | `apps/web/src/people/expiry/Expiring.tsx`, `apps/web/src/pro/ShareWithPro.tsx` |
| H4 | A | S | `#/people` | hr | phone | `people--hr-phone.jpg` | Status text is printed over the grade chip ("Needs attention" over "2A" on Ayesha Siddiqui). Every row also shows "Open" plus a Return-key glyph, a keyboard hint on a touch screen, floating above the status. | Under 640 px: hide `.open` and the key glyph, put status on the second line after the department (13 px, muted), let the name cell take `1fr`. | `apps/web/src/people/PeopleList.module.css`, `apps/web/src/people/PeopleRows.tsx` |
| H5 | A | M | `#/pay-run/pay` | gm | desktop, laptop, phone | `demo-16-salary-file-full--desktop.jpg`, `demo-15-salary-file--laptop.jpg` | The script says "They see 63 lines, Held out: Nobody, No problems found". At 1440x900 these start about 1,000 px down; at 1280x720 the first screen shows only the stepper and one figure. Between the figure and the proof sits "The file's life": five stacked labels reading "Not yet" with the same link "History, owner and next step" four times. It looks like an unfinished wireframe. | Order: figure, then "What the file check found" and "The file in brief" side by side (2 columns), then the line table. Collapse "The file's life" into one horizontal 5-step strip (reuse the run stepper) with a single "History" link, placed after the table. | `apps/web/src/payrun/PayStep.tsx`, `apps/web/src/payrun/flow/LifeCard.tsx` |
| H6 | B | S | `#/pay-run/pay`, `#/pay-run/review`, `#/pay-run/approve` | gm, hr | desktop | `demo-15-salary-file--desktop.jpg`, `pay-run-review--hr-desktop.jpg` | Two page titles: h1 "File October pay" (28/500) then, under the stepper, a second heading "Pay" with its own subtitle ("The salary file to upload to the bank."). The stepper label says "File", the heading says "Pay", the tab says "Salary file". The subtitle sits 28 px under the stepper with no gap rhythm (stepper to heading 36 px, heading to rule 40 px). | Drop the second heading; move its sentence under the h1 as the standard 17 px page description. One word for the step everywhere ("File"). | `apps/web/src/payrun/RunHead.tsx`, `apps/web/src/payrun/PayStep.tsx` |
| H7 | B | M | all `#/pay-run/*` (31 routes) vs the rest | hr | desktop | `pay-run-runs--hr-desktop.jpg` vs `people-requests-helpdesk--hr-desktop.jpg` | Two page frames. Pay run pages: no rail, "Back to Home" bar, a "Focus" button, content 1136 px centred, h1 left at 152, h1 top 229 to 245. Everything else: rail, content 1136 px from x=260, h1 top 199. The demo jumps between the two three times in Story 1 (Home, salary file, settlements, parallel run) and the layout lurches each time. Measured in metrics: `mainW` 1440/h1left 152 on 31 routes, 1224/260 on 170. | Keep the rail on the Pay list pages (runs, loans, settlements, off-cycle, gate); reserve the rail-less frame for the five stepper steps only. Same h1 top (199) in both. | `apps/web/src/shell` (focus frame), `apps/web/src/payrun/module.ui.tsx` |
| H8 | B | S | `#/`, `#/pay-run/fix`, `/review`, `/approve`, `/pay`, `#/uxpeople` vs all others | hr | desktop | `pay-run-review--hr-desktop.jpg` vs `pay-run-runs--hr-desktop.jpg` | Two h1 styles: 28 px weight 500, letter-spacing -0.28 px on 6 routes; 28 px weight 600, -0.4 px on 210 routes. "Review October pay" and "Pay runs" are one click apart and visibly differ in weight. `#/people` has a 17 px h1 ("People 31") plus a second h1 for the open record (2 h1 on the page). | One h1 token: 28/600/-0.4 px. Make the People list title an h2. | `apps/web/src/payrun/RunHead.module.css`, `apps/web/src/ui/templates/PageHeader.module.css`, `apps/web/src/people/PeopleList.tsx` |
| H9 | B | M | People, Time off, Pay run, Me | hr | desktop | `people-emp-001--hr-desktop.jpg`, `time-off-shifts--hr-desktop.jpg`, `demo-18-settlement-detail--desktop.jpg`, `pay-run-loans--hr-desktop.jpg`, `people--hr-desktop.jpg` | Five tab styles in one module group: (1) shell tab with underline; (2) group strip grey pill, 13 px, 32 px high; (3) record tabs underline 15 px (settlement, People side panel); (4) filled grey box (person profile "Overview"); (5) outlined box (Shifts "Roster", "Head office"); plus a white-on-grey segmented control for list filters and plain underlined text filters in the People list. Shifts stacks four strips before any content. | Two patterns only: underline tabs (15 px/500, 2 px ink underline) for views of a record or page, segmented control for filters. Convert the profile and Shifts tabs to the underline `RecordTabs`. | `apps/web/src/ui/templates/RecordTabs.tsx`, `apps/web/src/ui/TabsBar.module.css`, `apps/web/src/people/Profile.module.css`, `apps/web/src/shifts/Roster.tsx` |
| H10 | B | M | 31 routes with tables | hr | desktop | `time-off-roster--hr-desktop.jpg`, `time-off-shifts--hr-desktop.jpg`, `pay-run-runs--hr-desktop.jpg` | Nine table header styles measured: 13/500 muted on grey band with 12x16 padding (9 routes, the template); 13/700 ink, no band, 8x12 (5 routes: `#/absence/balances`, `#/compoff`, `#/parttime`, `#/parttime/probation`, `#/fleet/report`); 13/700 ink 8x8 (3); 13/600 ink on grey 8x8 (Shifts, 3); 15/700 (appraisal reports); 12/500 (`#/time-off`); and more. Body cells are 15 px with 12 px padding in the template and 13 px with 8 px elsewhere. | One table: th 13/500 `--color-text-muted` on `--color-surface-secondary`, padding 12x16; td 15 px, 12x16, row min 56 px. Point the hand-rolled tables at `.table` in the templates stylesheet. | `apps/web/src/ui/templates/templates.module.css` (`.table`, line 1338), `apps/web/src/shifts/Roster.tsx`, `apps/web/src/absence/Balances.tsx`, `apps/web/src/parttime` |
| H11 | B | S | `#/pay-run/gate` | hr | desktop | `pay-run-gate--hr-desktop.jpg` | The stop banner runs edge to edge (x=0 to 1440) with a 2 px black border and 16 px radius, while the page content is 1136 px centred; the banner's left text starts at x=18, the h1 at 152. Inside it a second 2 px bordered chip. It sits above the h1, so the title is pushed to y=380. | Put the banner inside the page column under the page description, 1 px `--color-divider-strong` border, 12 px radius, chip without its own border (dot + bold text). | `apps/web/src/payrun/flow/CheckView.tsx`, `apps/web/src/payrun/PayRun.module.css` |
| H12 | B | S | `#/pay-run/review` | hr | desktop, phone | `pay-run-review--hr-desktop.jpg`, `pay-run-review--hr-phone.jpg` | "People who cannot be paid" card has a 2 px black border and each reason is a 2 px black bordered chip holding a warning icon and a red dot and bold text: three alarms for one fact, the heaviest element on the page, heavier than the net pay. Home says the same thing in one calm sentence. | 1 px border, reasons as status rows (red dot + 15 px text), names as row links. Keep the 2 px rule for sign-off only. | `apps/web/src/payrun/ReviewStep.tsx`, `apps/web/src/payrun/PayRun.module.css` |
| H13 | B | S | explain panel from `#/` and `#/pay-run/settlements/emp-014` | hr | desktop | `demo-20-explain-drawer--desktop.jpg`, `demo-03-why-drawer--desktop.jpg` | The working assembles line by line for too long: 36 animations running at 200 ms, 22 at 900 ms, 11 at 1,300 ms, 0 at 1,800 ms. At 0.9 s line 5 and the limit bar are still half drawn and rules are part-width. The presenter is already reading the lines aloud. Polished, but slow enough to look like lag on a projector. | In `assembly.ts`: `STEP_GAP` 96 to 48, `STEP_MS` 280 to 200, `SPAN` 1100 to 500, so everything has landed by about 0.9 s. | `apps/web/src/components/explain/assembly.ts` |
| H14 | B | M | gratuity explain panel | hr | desktop, laptop | `demo-21-explain-drawer-mid--desktop.jpg`, `demo-21-explain-drawer-bottom--desktop.jpg`, `demo-20-explain-drawer--laptop.jpg` | The panel body is 3,291 px tall in a 668 px window (5 screens). The "Rules used" block with the law article, the point of step 1.5, is at the very bottom. The sticky header takes 200 px (29% of the panel at 1280x720). Sections change style: numbered rows, key/value rows, a grey card, a bullet list. | Order: working, then "Rules used" directly after it, then "What went in" and "Not worked out here" collapsed behind disclosure rows. Shrink the sticky header to title + figure on one line (about 96 px) once scrolled. | `apps/web/src/components/explain/Explain.tsx`, `Explain.module.css` |
| H15 | B | S | explain panel | hr | phone | `demo-20-explain-drawer--phone.jpg` | Each step keeps the amount beside the sentence, leaving a 135 px text column: "Service from 10 March 2019 to 15 October 2026, with no unpaid days to take off." runs to 5 lines. | Under 480 px stack the amount under the sentence, right-aligned, 15/600. | `apps/web/src/components/explain/Explain.module.css` |
| H16 | B | M | leave request sheet from `#/` | employee | desktop, phone | `demo-24-leave-request-form--desktop.jpg`, `demo-24-leave-request-form--phone.jpg` | A second drawer family: 520 px wide, starts at y=0 and covers the demo bar; the explain panel is 560 px and starts at y=32 under it. Browser-native `<select>` and `<input type=date>` showing "11/16/2026" while every other date in the product reads "16 November". "Maternity leave: not available for your profile. For female employees." is printed under an Annual leave request. "Pick your days" is offset 2 px from the field labels. Calendar cells carry 1.5 px dark borders, heavier than any card in the product. | One drawer: 560 px, top under the bar (`--drawer-top`). Use the existing `people/DateField.tsx` (or drop the two date inputs, the calendar already picks the range). Show the not-eligible note only inside the type list. Cell border 1 px `--color-divider`. | `apps/web/src/timeoff/RequestSheet.tsx:131,164,176`, `apps/web/src/timeoff/timeoff.module.css:200` |
| H17 | B | S | `#/` after sign-off | gm | desktop, phone | `demo-14-signoff-result--desktop.jpg`, `demo-13-signoff-250ms--desktop.jpg`, `demo-14-signoff-result--phone.jpg` | The stamp itself is good (double-ring draw-in, name, time). But it takes the slot of the primary button, and the next action "Open the salary file" drops to its own row as a grey outline button, pushing the whole page down 72 px. The one thing the presenter must click next is the weakest control on screen. On the phone the stamp touches the dotted underline of the figure (0 px gap). | Keep the button slot: primary black "Open the salary file" where "Sign off October pay" was, stamp to its right (or under the headline). Phone: 12 px gap above the stamp. | `apps/web/src/home/PayRunHero.tsx`, `apps/web/src/ui/SignStamp.module.css` |
| H18 | B | S | toast after "Save and check", "Send request", "Book" | hr, employee, manager | desktop, phone | `demo-07-iban-form-1-empty--desktop.jpg`, `demo-25-leave-sent--desktop.jpg` | The toast appears 760 ms after the click (measured), so for most of a second nothing confirms the save while the form collapses into a blank 190 px gap. The "Undo" button is 70x31 px on desktop (under 44). It stays 5.2 s; the script tells the presenter "Undo shows for a few seconds". | Show the toast with the collapse (0 to 150 ms). Undo `min-block-size: 44px` at every width (now only on phone). Hold for 8 s when it carries Undo. | `apps/web/src/ui/Toast.module.css:82,111`, `apps/web/src/ui/Toast.tsx` |
| H19 | B | S | all HR screens | hr, gm, manager | phone | `demo-04-iban-form-0-empty--phone.jpg`, `demo-15-salary-file--phone.jpg`, `people-emp-001-payslip--hr-phone.jpg` | Fixed chrome on a 844 px phone: demo bar 32 + header 56 + "Log arrival" bar 44 + tab bar 64 = 196 px (23%), plus a 44 px round help button floating over content. Seen covering "Fill from bank letter" in the IBAN form, the word "Not" in "Not confirmed by a bank test", and the gross pay figure on the payslip. The HR manager and General manager get "Log arrival" on the salary file page. | Show the clock bar only on Home and attendance pages; add `padding-block-end` equal to the fixed bars to `main`; move the help button into the header on phones. | `apps/web/src/clock/Bars.tsx`, `apps/web/src/shell/actions/ActionHost.tsx` |
| H20 | B | S | `#/time-off/shifts` and other deep group tabs | hr | phone | `time-off-shifts--hr-phone.jpg` | The group strip does not scroll the current tab into view: on Shifts the strip shows "Schedules, My schedule, Rosters, Planning, Late" and the active "Shifts and branches" is off screen, so nothing is marked as current. Header buttons wrap between the title and its description; content starts at about y=700. The strip scrolls sideways on 191 of 217 phone routes with no edge fade. | `scrollIntoView({inline:"center"})` on the active tab at mount; edge fade mask; on phones put page actions after the description. | `apps/web/src/shell/GroupTabs.module.css`, `apps/web/src/ui/templates/PageHeader.module.css` |
| H21 | B | S | `#/pay-run/settlements`, `#/pay-run/runs`, `#/pay-run/loans` | hr | desktop | `demo-17-settlements-list--desktop.jpg`, `pay-run-runs--hr-desktop.jpg` | The count is said three times: badge "1 in the list" beside the h1, a 240x88 grey tile "1 / In this list", and (Loans) "3 of 3". A single tile left-aligned in a 1136 px column looks like a broken dashboard row. | Show the band only when it has 2 or more segments; never when the only tile is the total. | `apps/web/src/ui/templates/FilterList.tsx:184` (`bandOf`, `SHORT_LIST`) |
| H22 | B | S | `#/pay-run/settlements/emp-014` | hr | desktop, phone | `demo-18-settlement-detail--desktop.jpg`, `demo-18-settlement-detail--phone.jpg` | Five controls in four styles in one side card: "Print" text link, "Download statement PDF" black, "Download" grey fill, "Add other dues" outline, "Send for a decision" black. Two primaries; "Download" beside "Download statement PDF" does not say what it downloads (same pair on the payslip and in the explain panel). The statement card shows a stray left border from row 2 down and a tinted first row. | One primary ("Send for a decision"), the rest in one outline group; rename the grey one "Download data (CSV)". Remove the row tint and the partial border. | `apps/web/src/pay/Settlements.tsx:180`, `apps/web/src/ui/DownloadDoc.tsx` |
| H23 | B | S | 20+ pages | hr, employee | desktop | `me-help--employee-desktop.jpg`, `pay-run-settlements-emp-001--hr-desktop.jpg`, `people-team-org--hr-desktop.jpg` | The header status badge prints "Open" on pages where it means nothing: Help, Time off, Shifts, Organisation chart, Attendance today, and even "No such settlement ... Open". On lists it prints "N in the list". | Make the badge opt-in; remove it where the page has no state. | `apps/web/src/ui/templates/PageHeader.tsx` |
| H24 | B | S | `#/pay-run/settlements/<unknown id>` | hr | desktop | `pay-run-settlements-emp-001--hr-desktop.jpg` | Not-found state is a title and one sentence ("Go back to the list to pick another") with no button, on an otherwise blank page. | Use `ui/templates/Empty.tsx` with a "Back to final settlements" button. | `apps/web/src/pay/Settlements.tsx` |
| H25 | B | S | People profile, Time off | hr | desktop | `people-emp-001--hr-desktop.jpg`, `time-off--hr-desktop.jpg` | Section headings ("Pay", "Your balance", "Requests") start at x=276 while the h1 and the cards start at x=260: a 16 px ragged left edge down the page. On the profile there is a 64 px dead gap between the tab strip and the first card, and the first card has a dark 1 px border while the "Next" card beside it is a borderless grey fill. Pay run pages keep headings flush at the column edge. | Headings flush with the column (`padding-inline: 0`); gap under tabs 24 px; one card style (white, 1 px `--color-divider`, radius 12). | `apps/web/src/people/Profile.module.css`, `apps/web/src/timeoff/timeoff.module.css` |
| H26 | C | S | `#/doc` | hr | desktop | `doc--hr-desktop.jpg` | A dashed drop zone with a second dashed box inside it sits above the page title; the h1 starts at y=438 (also on `#/fleet/fines`). The page has no title for its first half screen. | Title first, drop zone under the description, one dashed border only. | `apps/web/src/docs` |
| H27 | C | S | `#/time-off/today`, `#/time-off/team-today` | hr, manager | desktop | `time-off-today--hr-desktop.jpg`, `time-off-team-today--manager-desktop.jpg` | Stat figures are coloured amber ("2 Late") and red ("1 Absent", "1 Overdue tasks"); with green dots that is three status hues plus ink on one screen, against "ink, paper, grey and one warm accent". Team today has two rows of stat tiles (4 then 3) saying overlapping things (Overdue 1 twice). | Ink figures with a status dot beside the label; one tile row. | `apps/web/src/time`, `apps/web/src/ui/templates/templates.module.css` (`.bandValue`) |
| H28 | C | S | `#/absence/balances`, `#/engage/give`, `#/exppolicy/setup`, `#/me/policies`, `#/runkey` | hr | desktop, phone | metrics only | The only off-token type in 217 routes: unstyled `<small>` at 10.8 px and unstyled `<h2>` at 22.5 px (25.5 px on phone). | `<small>` to a 12 px class; h2 to the 22 px token. | `apps/web/src/absence/Balances.tsx:155`, `apps/web/src/engage/Give.tsx:61`, `apps/web/src/exppolicy`, `apps/web/src/runkey` |
| H29 | C | S | `#/` during step 1.2 | hr | desktop | `demo-07-iban-form-1-empty--desktop.jpg` | After the first fix the headline says "1 bank detail is missing. Pay is held until it is fixed." while the tiles under it say "In the salary file AED 933,730.94" and "Held out: None", and the toast says "31 people". An owner reads "held" and "None held" 200 px apart. | For a typo case say "1 bank account number looks wrong. Check it before sign-off." | `apps/web/src/home/PayRunHero.tsx`, `apps/web/src/i18n/en` |
| H30 | C | S | `#/me/help` | employee | desktop | `me-help--employee-desktop.jpg` | Cards in one row space their steps differently (card 2 spreads two steps to fill) and the "Walkthrough" button is 44 px high in cards 1 and 3 and 57 px in card 2. | Steps top-aligned, button pinned to the card foot at 44 px. | `apps/web/src/me` |
| H31 | C | S | `#/setup/migration/parallel` | hr | desktop | `demo-22-parallel--desktop.jpg` | Names wrap ("Khalid Al / Nuaimi") in a 110 px column while "Likely cause" has 480 px free; four header actions in three styles (black button, two text links, a third underlined link). Another reviewer owns Setup; noted because it is in Story 1. | Person column min 180 px. | `apps/web/src/setup` |

## Metrics report (217 routes, as hr)

**Type sizes outside the tokens.** 5 routes, the same at desktop and phone:
`#/absence/balances` and `#/engage/give` (10.8 px `<small>`); `#/exppolicy/setup`,
`#/me/policies`, `#/runkey` (22.5 px `<h2>` on desktop, 25.5 px on phone). The
other 212 routes use only 12/13/15/17/22/28/56.

**Overflow.** No route is wider than the viewport at 1440 or at 390. Sideways
strips inside the page on phone: the group tab strip on 191 routes; table
scrollers on 9 (`div._tableScroll_7x55n`), 8 (`div._scroll_18sow`), and the
roster grid.

**Tap targets under 44 px, phone, worst first** (count of small targets / all
targets):

| route | small / all | what |
|---|---|---|
| `#/payhist/banks` | 32 / 49 | name links 37 px high |
| `#/time-off/tasks` | 31 / 64 | task links 22 px high |
| `#/time-off/roster` | 30 / 53 | name links 19 to 39 px high |
| `#/airticket/setup` | 22 / 60 | inputs 32 px, selects 26 px, 13 px checkboxes |
| `#/pterms/categories` | 22 / 66 | 13 px checkboxes |
| `#/parttime` | 21 / 88 | name links 37 px |
| `#/me/shifts` | 15 / 43 | 13 px checkboxes |
| `#/doc` | 14 / 71 | document links 22 px |
| `#/parttime/probation` | 12 / 77 | name links 37 px |
| `#/absence/balances` | 11 / 40 | inputs 26 px high |
| `#/people/papers/expiring` | 11 / 83 | document links 17 px |
| `#/assist/rules` | 10 / 44 | question links 17 px |

Median on phone is 0, so the problem is concentrated in hand-built forms and
tables. On desktop the median is 27 per page, almost all from the shell header
(34 px buttons) and the 32 px group tabs; worst desktop pages are
`#/time-off/team-today` (77), the appraisal calibration page (70),
`#/time-off/tasks` (67), `#/parttime` (67), `#/time-off/today` (66).

**Other.** 22 routes show the bare text "Nothing here" as their empty state
(for example `#/compoff`, `#/otherpay`, `#/resign`, `#/residency`,
`#/suspension`, `#/pay-run/groups`, `#/pay-run/elements`, `#/intranet`). The
three person profiles also contain "Nothing here" inside a tab. `#/people` has
two h1.

## Are People, Pay run, Time off and Me one product?

No. They share tokens (type sizes, 12 px card radius, 8 px buttons, ink and
paper) but not components.

| | People | Pay run | Time off | Me |
|---|---|---|---|---|
| Page frame | rail, column from x=260 | no rail, "Back to Home", 1136 centred | rail, x=260 | rail, x=260 |
| h1 | list 17/600; record 28; pages 28/600 | stepper pages 28/500; lists 28/600 | 28/600 | 28/600 |
| Header extras | grade chip, avatar | stepper, amber "2 stop pay" | "Open" badge | "N in the list" badge |
| Tabs | grey box (profile), underline text (list), underline (side panel) | underline (settlement) | outlined box (Shifts) | none |
| Tables | master list with avatars, status as grey text | template list, th 13/500 on grey; line table th 13/500 no band | roster grid; Shifts th 13/600; requests as cards | template list |
| Status mark | grey word ("Active") | dot + word; boxed chip with icon + dot for stops | dot + word | dot + word |
| Cards | dark 1 px border and grey fill side by side | grey fill tiles, 2 px black alert cards | white cards, 1 px light border | white cards, no border |
| Empty state | "Nothing here" | "No such settlement" + sentence | sentence in muted text | "Nothing here" |

Me is the cleanest and matches the template; Pay run lists match the template
but in a different frame; People and Shifts are hand-built.

## Design-system notes (computed values seen)

- **Page header (template, 210 routes):** h1 28 px/600, letter-spacing -0.4 px,
  top 199, left 260; badge 13 px muted with a ring dot; description 17 px
  muted, max about 740 px; actions right, 44 px high.
- **Page header (pay run steps, 6 routes):** h1 28/500, -0.28 px, left 152,
  top 232; stepper under it; primary button 40 px high, 15/600.
- **Buttons:** primary black 44 px, radius 8, 15/500 (90 routes); filter and
  segmented 13/500, radius 6, 44 px (39 routes); "More" pill 13/500, radius
  999, 32 px (Me pages); "Explain" 15/500 at 32 px high (5 routes); stepper
  primary 15/600 at 40 px. Grey-fill secondary ("Download") and outline
  secondary both exist with no rule for which to use.
- **Cards:** radius 12 px (251 instances) and 8 px (108). Stat tile: 16 px
  padding, grey fill, value 28/600, label 13 muted, max width 240.
- **Table (template):** th 13/500 `rgb(91,96,104)` on `rgb(241,242,244)`,
  padding 12x16; td 15 px, 12x16; row min 56 px; hairline inset 16 px; action
  column fixed at 216 px.
- **Explain panel:** 560 px, full height under the 32 px demo bar, no radius
  on desktop; on phone a bottom sheet with 16 px top radius. Title 22/500,
  figure 28/600, body 17/400, rows 15 px. Close button 44x44. Opens with a
  slide plus a figure that flies from the page into the header (420 ms), then
  lines stagger in until about 1.5 s.
- **Leave sheet:** 520 px, from y=0, title 22 px, native select and date
  inputs 48 px high.
- **Toast:** bottom centre, ink background, radius 12, 15 px text, check icon,
  "Undo" 13/500 in a 31 px button (44 on phone); arrives at 760 ms, leaves at
  about 6 s.
- **Sign-off stamp:** outlined card, radius 12, 36 px ink disc with a tick,
  label 13/500 muted, name 15/600, time 13 muted; draws in with a double ring.
- **Status:** 8 px dot + word (green, amber, red, grey); stops use a bordered
  chip with icon and dot; People list uses a plain grey word.
- **Empty state:** no shared look in use; mostly a bare "Nothing here" line.

## Demo-path quick wins (under an hour each)

1. H1: do not reserve the empty action column on Settlements and Loans, so
   "James Whitfield" sits on one line and rules reach the card edge.
2. H21: hide the single "1 In this list" tile.
3. H17: make "Open the salary file" the primary black button in the old
   button slot after sign-off.
4. H13: shorten the explain stagger (`STEP_GAP` 48, `STEP_MS` 200, `SPAN` 500).
5. H18: toast at 0 to 150 ms and a 44 px Undo.
6. H6: remove the second heading "Pay" on the salary file page.
7. H5 (short version): move "What the file check found" and "The file in
   brief" above "The file's life".
8. H22: one primary on the settlement card; rename the grey "Download".
9. H29: reword the one-typo headline so it does not contradict "Held out: None".
10. H4: hide "Open" and the key glyph in the phone People list and move the
    status under the name.

## Story 1 step record (fresh story, own Playwright walk)

All steps completed at 1440x900, 1280x720 and 390x844 with no page errors.

| step | shot(s) | judgement |
|---|---|---|
| 1.1 Home as HR | `demo-01-home-hr--desktop.jpg`, `demo-01-home-hr--phone.jpg` | Strong. On the phone the figure card comes before the headline, so "2 bank details are missing" is below the first screen. |
| 1.1 "Why this number" | `demo-02-why-drawer-150ms--desktop.jpg`, `demo-03-why-drawer--desktop.jpg` | Figure flies from the page into the panel header: good. Lines still arriving at 0.85 s (H13). |
| 1.2 IBAN form | `demo-04-iban-form-0-empty--desktop.jpg`, `demo-04-iban-form-0-empty--laptop.jpg`, `demo-04-iban-form-0-empty--phone.jpg`, `demo-07-iban-form-1-empty--desktop.jpg` | Inline card, 44 px field and button, focus ring clear, hint and "Fill from bank letter" well placed. Good at desktop and laptop. Phone: "Fill from bank letter" is under the "Log arrival" bar (H19). |
| 1.2 toast and undo | `demo-09-after-save-1-toast--desktop.jpg`, `demo-07-iban-form-1-empty--desktop.jpg` | Clear wording with the re-checked total. Late (760 ms) and Undo is 31 px high (H18). |
| 1.3 General manager | `demo-12-home-gm-waits--desktop.jpg` | Clean. |
| 1.3 sign-off stamp | `demo-13-signoff-250ms--desktop.jpg`, `demo-14-signoff-result--desktop.jpg`, `demo-14-signoff-result--laptop.jpg`, `demo-14-signoff-result--phone.jpg` | Stamp is the best moment of the story. Next action is demoted and the page shifts down 72 px (H17). |
| 1.4 salary file | `demo-15-salary-file--desktop.jpg`, `demo-15-salary-file--laptop.jpg`, `demo-15-salary-file--phone.jpg`, `demo-16-salary-file-full--desktop.jpg` | Weakest step: frame change, two headings, proof below the fold (H5, H6, H7). |
| 1.5 settlements list | `demo-17-settlements-list--desktop.jpg`, `demo-17-settlements-list--laptop.jpg`, `demo-17-settlements-list--phone.jpg` | Wrapped name and short rules at desktop and laptop (H1, H21). The phone card version is fine. |
| 1.5 settlement | `demo-18-settlement-detail--desktop.jpg`, `demo-18-settlement-detail--laptop.jpg`, `demo-18-settlement-detail--phone.jpg`, `settle-tab-settlement-document--desktop.jpg` | Solid layout. Button mix (H22). "Settlement document" tab uses a native select and prints a raw ISO date "2026-10-01" in the notice text. |
| 1.5 gratuity panel | `demo-20-explain-drawer--desktop.jpg`, `demo-20-explain-drawer--laptop.jpg`, `demo-20-explain-drawer--phone.jpg`, `demo-21-explain-drawer-mid--desktop.jpg`, `demo-21-explain-drawer-bottom--desktop.jpg` | Content is excellent and matches the script to the figure. Too long and slow to assemble (H13, H14, H15). |
| 1.6 parallel run | `demo-22-parallel--desktop.jpg` | Works; wrapped names (H31). |
| Leave: employee | `demo-24-leave-request-form--desktop.jpg`, `demo-24-leave-request-form--phone.jpg`, `demo-25-leave-sent--desktop.jpg` | Works; 22 1/2 becomes 20 1/2. Sheet is a different drawer with native controls (H16). The browser tab title is the truncated sentence "Your October pay arrives on 3...". |
| Leave: manager "Book" | `demo-26-home-manager--desktop.jpg`, `demo-27-manager-booked--desktop.jpg` | Clean: row leaves, headline updates, toast with Undo. |

Other shots kept as evidence for the comparison section:
`me-timecard--employee-desktop.jpg`, `pay-run-approve--hr-desktop.jpg`,
`people-emp-001--hr-phone.jpg`, `people-emp-001-payslip--hr-desktop.jpg`,
`time-off-roster--hr-phone.jpg`, `time-off-team-today--manager-phone.jpg`.
