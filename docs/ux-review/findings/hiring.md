# Hiring and Talent: UX review findings (`hiring`)

Reviewed as hr (Fatima Al Ketbi), fresh story. 49 routes shot at desktop
(1440x900), metrics for all 49 at phone (390x844), Story 5 walked by script
at desktop, laptop (1280x720) and phone. Metrics:
`docs/ux-review/tools/metrics/hiring-hr-desktop.json`, `hiring-hr-phone.json`.
Scripts: `docs/ux-review/tools/tmp-hiring/` (walk.mjs, walk2.mjs, probe.mjs).
All shot paths below are under `docs/ux-review/shots/hiring/`.

## Verdict

This area is at least four products wearing one shell. Hiring budget and the
"moves" Offers list look like the HR Home family (grey table header band,
segmented filter, Money component). Recruiting (`#/people/recruiting/*`) is a
second kit: 20 px radius KPI tiles, bare underlined link lists, borderless
tables with 13/400 headers. OKR and Learning are a third: 12 px cards with a
dark 1 px #7c818a outline, their own pills. The `talent-*` screens are a
fourth and the worst: every card, input and select has square corners because
the CSS uses a token that does not exist (`--radius-md`), with native
selects, native checkboxes and a groove fieldset. A buyer sees the product
change style three times inside the 2.5 minutes of Story 5.

Story 5 itself has two demo traps. The script says click "Offers": the first
"Offers" on screen is the tab-strip entry, which goes to a different Offers
page (`#/people/moves/offers`) where Anika Rao is "Draft", while the real
recruiting Offers page says "Waiting for sign-off". And the "Read a CV" form
shows a raw translation key (`swRecruiting.natOT`) in the Nationality field
with 44 px black native checkboxes under it. "Reports and analytics" has no
chart at all: three plain tables and five 46 px slivers. The hiring budget's
four figures are 15 px text, the same size as body copy; they do not read as
a KPI row. The pipeline board is the best screen here but wraps the fifth
stage ("Hired") onto a second row instead of scrolling, and has no drag
affordance, avatars or score mark beyond a grey sentence.

No page overflows sideways at any viewport (docOverflow 0 on all 49 at
phone), type tokens hold except one 17.55 px heading, and phone tap targets
are mostly fine (worst: Interview slots, 33 under 44 px). The foundation is
sound; the inconsistency is the problem.

## Findings

| id | sev | effort | route | role | viewport | screenshot | what is wrong | exact fix | file |
|---|---|---|---|---|---|---|---|---|---|
| H1 | A | S | `#/people/recruiting/cv` (after "Use the sample: relationship manager") | hr | desktop, phone | s5-09-cv-sample--hr-desktop.jpg, s5-09-cv-sample--hr-phone.jpg | Nationality select shows the raw key `swRecruiting.natOT` as its selected value; every option renders the key, not the word. On the demo path. | `NATIONALITIES` holds message keys; render `{t(n)}` instead of `{n}` in the option (AddCandidate.tsx line 99 does the lookup the same way: check and align both). | apps/web/src/recruiting/ats/CvSave.tsx (line 81-82), apps/web/src/recruiting/panels/AddCandidate.tsx |
| H2 | A | M | `#/people/recruiting` -> "Offers" | hr | desktop | s5-05-offers--hr-desktop.jpg vs s5-05b-rec-offers--hr-desktop.jpg; s5-06-offer-anika--hr-desktop.jpg vs s5-06b-rec-offer-anika--hr-desktop.jpg | Two Offers pages with the same h1 "Offers". The tab strip "Offers" goes to `#/people/moves/offers` (3 grey stat tiles, Anika Rao = "Draft", opens a paper letter page whose action is "Ask Khalid Al Nuaimi to sign off"). The hub link "Offers" goes to `#/people/recruiting/offers` (Anika = "Waiting for sign-off", opens the generic item page where Fatima herself signs). Same offer OL-2026-0005, two statuses, two signers, two layouts. A salesperson following "Click Offers" lands on the wrong one (my script did). | One Offers list and one offer page. Short term: remove the `people/moves` entries (Open positions, Candidates, Offers, Advertised jobs, Referrals and agencies) from the hiring tab strip, or redirect `#/people/moves/offers` to `#/people/recruiting/offers`; make both read one status. | apps/web/src/people/moves/Offers.tsx, apps/web/src/recruiting/Lists.tsx, apps/web/src/nav |
| H3 | A | M | all hiring routes (24 of the 49) | hr | desktop, laptop, phone | people-hiring-budget--hr-desktop.jpg, s5-03-board--hr-laptop.jpg | The module tab strip holds 24 entries in one line: scrollWidth 2792 px in a 1160 px strip (382 px on phone), no fade, arrow or "more". Only 11 fit at 1440; at 1280 the 10th is cut mid-word ("Inte"). "Recruiting" appears twice in view (the hub and "Recruiting offers" truncated to "Recruiting"); labels duplicate each other (Candidates vs Pipeline board, Offers vs Recruiting offers, Interviews vs Interview slots, Alumni vs Pool and alumni). Talent strip has 18, Pay strip 18, Setup 17. | Cap the strip at 6 to 8 siblings per group (Budget, Requests, Recruiting, Pipeline, Interviews, Offers, Reports) and move the rest behind a "More" menu (ui/templates/Menu.tsx); add an edge fade mask on overflow; never show two tabs with the same visible label. | apps/web/src/nav (registry), apps/web/src/ui/TabsBar.tsx, TabsBar.module.css |
| H4 | A | S | `#/talent-succession/map`, `#/talent-verify`, `#/talent-payprop/proposals`, `#/talent-payprop/table`, `#/talent-assess/interviews` (and sets, results, pools, settings, extras) | hr | desktop | talent-succession-map--hr-desktop.jpg, talent-verify--hr-desktop.jpg, talent-payprop-proposals--hr-desktop.jpg, talent-assess-interviews--hr-desktop.jpg | Every card, input, select and filter chip has border-radius 0 with a 1 px #7c818a outline and a transparent fill: computed `r0px b1px solid rgb(124,129,138) bg transparent`. Cause: the CSS uses `var(--radius-md)`, which is not defined in tokens.css (only control 8, panel 12, lg 20, pill 999), so the radius is dropped. Looks like an unstyled wireframe next to Home (12 px, #e4e6e9, white). | Replace `--radius-md` with `--radius-panel` for cards and `--radius-control` for inputs and chips (17 uses in 8 files); switch card border to `--color-divider` and background to `--color-surface`. | apps/web/src/talentx/succession/succession.module.css, talentx/verify/verify.module.css, talentx/payprop/payprop.module.css, talentx/assess/assess.module.css, talentx/switch/switch.module.css, apps/web/src/theme/tokens.css |
| H5 | A | M | `#/people/recruiting/reports` | hr | desktop, laptop, phone | s5-07-reports--hr-desktop.jpg, s5-07-reports--hr-phone.jpg | "Reports and analytics" contains no chart: 0 SVG on the page. Stage conversion is a table with a 46 px wide, 8 px high bar pushed to the far right edge (1342 to 1388 px), 750 px away from the number it explains. Source effectiveness and time in stage are bare number grids. Home has a real line chart with axis labels and value flags; ui/templates/ChartKit.tsx exists and is not used here. The demo line "stage conversion Applied 17 ... Accepted 2" has nothing to point at. | Draw stage conversion as a 5-row horizontal funnel using ChartKit (ink bars, value label at bar end, "% of stage before" in muted 13 px), full content width, 24 px bar height; sources as a stacked ink/grey bar per source; time in stage as bar with a target tick (reuse the OKR `.bar` + expected tick). Keep the tables under a "Show the figures" disclosure. | apps/web/src/recruiting/Reports.tsx, apps/web/src/recruiting/recruiting.module.css (.bar line 317), apps/web/src/ui/templates/ChartKit.tsx |
| H6 | A | S | `#/people/hiring/budget` | hr | desktop, laptop, phone | s5-01-budget--hr-desktop.jpg, s5-01-budget--hr-phone.jpg | The four budget figures are 15 px/500 with a 13 px label, the same size as body text and smaller than the page lede (17 px). Each has a dotted underline (they are buttons) so they read as links, not KPIs. Recruiting hub tiles two clicks later are 22 px/600 in bordered tiles; Home's hero is 56 px. Column boxes are 266 px wide, left aligned, figures end at 381, 657, 947, 1237 px: no shared right edge and no dividers. The stacked meter under them is 8 px with square-ended segments inside a pill track (r0 inside r999). | Make it one KPI row: label 13 px muted, figure `--text-xl` 22 px/600 tabular (28 px for "Left", the number the script sells), 1 px `--color-divider` rule between columns, drop the dotted underline in favour of the "How the budget is worked out" link. Round only the outer ends of the meter and raise it to 12 px. | apps/web/src/people/hiring/Budget.tsx, apps/web/src/people/hiring/hiring.module.css (.figures line 29, .meter line 534), apps/web/src/people/hiring/Meter.tsx |
| H7 | A | S | `#/people/recruiting/cv` | hr | desktop, phone | s5-09-cv-sample--hr-desktop.jpg, s5-09-cv-sample--hr-phone.jpg | "Skills on the list" is a native `<fieldset>` with the browser default `2px groove rgb(239,239,239)` border, and native checkboxes stretched to 129x44 px boxes that render as 44 px black squares with a white tick. Selects are native (appearance auto, browser arrow). Looks like unstyled HTML on the demo path. | Reset the fieldset (border 0, padding 0, legend as 13 px label) and use 20 px checkboxes inside 44 px label rows, `accent-color: var(--color-accent)`; give selects the product chevron (see the "All departments" control on the budget page). | apps/web/src/recruiting/ats/CvSave.tsx, apps/web/src/recruiting/recruiting.module.css |
| H8 | B | S | `#/people/recruiting/cv` | hr | phone | s5-09-cv-sample--hr-phone.jpg | "What the rules read" is a 4-column table at 390 px: the Rule column is cut after 2 or 3 letters per line and "Text it matched" is off screen; nothing signals a sideways scroll. The whole point of the screen ("each rule beside its result") is unreadable on a phone. | Below 760 px stack each field as a card: Field (13 muted), Result (15/600), Rule (13), Text matched (13 muted). | apps/web/src/recruiting/ats/CvReader.tsx, apps/web/src/recruiting/Scroll.tsx |
| H9 | B | M | `#/people/recruiting` | hr | desktop, phone | s5-02-recruiting--hr-desktop.jpg, s5-02-recruiting--hr-phone.jpg | The hub is four tiles and then a bare column of 9 underlined text links (Pipeline board, Interviews, Offers, Referrals, Talent pool, Reports and analytics, Read a CV, Rank candidates, Interview slots and links) with no grouping, icon or description. "Waiting for you" and "Open positions" are also underlined-link lists with 13 px grey trailers. Reads as a sitemap, not a workspace; nothing like Home's rows with avatar, amount and status. | Replace the link column with the product's row/tile pattern (ui/EverydayTiles.tsx or ui/RowLink.tsx): 3 groups (Work the pipeline, Decide, Tools), each tile with icon, name, one line. Use ui/Row.tsx for "Waiting for you" with a status mark on the right. | apps/web/src/recruiting/Hub.tsx, apps/web/src/recruiting/ats/HubLinks.tsx |
| H10 | B | S | `#/people/recruiting`, `#/people/recruiting/reports` | hr | desktop | s5-02-recruiting--hr-desktop.jpg, s5-07-reports--hr-desktop.jpg | KPI tiles here: radius 20 px, padding 12 px, 1 px #e3e3df, number 22/600. OKR and Learning KPI tiles: radius 12, padding 16, 1 px #7c818a (dark outline), number 28. Moves Offers tiles: radius 12, no border, grey fill #f1f2f4, 240 px fixed width. Home cards: radius 12, 16/24, #e4e6e9. Four KPI tile designs in one area. | One KPI tile: `--radius-panel` 12 px, padding 16/24, 1 px `--color-divider`, white, number 28/600, label 13 muted. Apply to .kpi in recruiting, okr, learning, moves. | apps/web/src/recruiting/recruiting.module.css (.kpi line 302), apps/web/src/okr/okr.module.css, apps/web/src/learning/learning.module.css, apps/web/src/people/moves/moves.module.css |
| H11 | B | M | `#/people/recruiting/board` | hr | desktop, laptop | s5-03-board--hr-desktop.jpg, s5-03-board--hr-laptop.jpg | The board is a 4-column grid (`275px x4` at 1440, `241px x4` at 1280) with 5 stages, so "Hired" wraps alone to a second row under "Applied" and reads as a stray panel; there is no horizontal scroll at any width. At 1280 the 13 px "Score 4.0 of 5 from 3 scorecards" line runs to within 2 px of the card edge. | `grid-auto-flow: column; grid-auto-columns: minmax(240px, 1fr); overflow-x: auto` so all 5 stages sit on one row and scroll with a snap; or make "Hired" a collapsed 56 px end column showing its count. | apps/web/src/recruiting/recruiting.module.css (.board line 238), apps/web/src/recruiting/Board.tsx |
| H12 | B | M | `#/people/recruiting/board` | hr | desktop | s5-03-board--hr-desktop.jpg | Card design is four stacked text lines plus a 44 px full-weight outlined button on every card (5 identical "Move to ..." buttons in view), so buttons dominate the board. No avatar or initials, the role is 13 px grey, "late" is only red 13 px text (#b42318) appended to the days line with no mark, and the score is a grey sentence, not a mark. Column radius 20 vs card radius 8. Cards have no hover/drag affordance. | Card: initials avatar (ui/Avatar.tsx) + name 15/600, role 13 muted; one meta row with a "late" status mark (ui/Status.tsx, danger dot + "12 days, late") and a compact score chip "4.0" with 5-segment ink bar; move action as a 32 px ghost button or a kebab that appears on hover/focus. Column radius 12. | apps/web/src/recruiting/Board.tsx, apps/web/src/recruiting/recruiting.module.css (.col 245, .card 272) |
| H13 | B | M | `#/people/recruiting/board` | hr | phone | s5-03-board--hr-phone.jpg | On a phone the 5 stages stack into one 2,985 px column; there is no stage switcher or jump strip, so "Offer" is four screens down. Fixed "Log arrival" bar (45 px) plus bottom nav (61 px) take 106 px of the 844. | Add a sticky segmented stage strip under the title (Applied 2, Screening 3, Interview 2, Offer 3, Hired 1) that swaps the visible column; reuse the segmented control from Hiring requests. | apps/web/src/recruiting/Board.tsx |
| H14 | B | M | `#/item/rec-candidate/cand-005` (open a candidate from the board) | hr | desktop, phone | s5-04-candidate--hr-desktop.jpg, s5-04-candidate--hr-phone.jpg | The candidate profile is the generic issue template: cards titled "What it is", "Why it matters", "Since when", "How to fix it", then the actual profile tabs buried inside the "How to fix it" card at 760 px down the page. A candidate is not a problem to fix. Breadcrumb says "Home / ..." not Recruiting, and the rail loses its People highlight. No photo or initials, no stage stepper, contact and CV are plain definition rows; "Nationality LB" shows a code, not a country. The "Save the note" and "Attach" buttons sit beside 196 px inputs in a 750 px card. 1,863 px tall on desktop, 3,105 px on phone. | Give candidates a record layout like the appraisal page (people-appraisal shot): avatar + name + stage mark header, a 5-step stage line (ui/ProgressLine.tsx), tabs directly under the header, the right rail for "Waiting on / Since / Due" and the primary action. Drop the four explainer cards into one collapsed "About this record". Crumb: Recruiting / Pipeline / name. | apps/web/src/item (item page), apps/web/src/recruiting/panels |
| H15 | B | M | `#/item/rec-offer/offer-005` | hr | desktop, phone | s5-06b-rec-offer-anika--hr-desktop.jpg, s5-06b-rec-offer-anika--hr-phone.jpg | The recruiting offer page shows the letter as a 13 px plain-text block in a dashed 1 px box: no letterhead, no amounts table, no signature line. The other offer page for the same letter (H2) has a proper paper sheet with letterhead and dotted leader rows. Below the letter sit four differently styled actions in one row: black "Download PDF", grey "...", grey filled "Download", underlined "Open the candidate", then an outlined "Open the offer letter page". 2,210 px tall; Sign off is at 1,250 px. | Reuse the paper component (ui/templates/Paper.tsx, as on `#/people/moves/offers/offer-005`) for the letter; move Sign off / Return / Decline into the right rail at the top; one download control. | apps/web/src/recruiting/Lists.tsx, apps/web/src/recruiting/offers.ts, apps/web/src/ui/templates/Paper.tsx |
| H16 | B | S | `#/people/moves/offers/offer-005` | hr | desktop | s5-06-offer-anika--hr-desktop.jpg | The paper letter is the best document in the area but is half empty: the sheet is 1,000 px tall with content ending at 640 px, so 360 px of blank paper before the page footer; "Start date" and "Probation" are loose sentences under an aligned amounts table; the signature line is a bare 320 px rule with "Draft: not yet signed off" in 13 px grey; no notice period, no signatory name or title, no reference to grade. The letter head uses the fictional bank name in 17 px caps with no logo block. | Size the sheet to content with a 96 px bottom margin; put Start date, Probation, Notice into the same leader-row table; add signatory block (name, title, date) and a "DRAFT" watermark or stamp (ui/SignStamp.tsx) instead of grey text. | apps/web/src/people/moves/Letter.tsx, apps/web/src/people/moves/moves.module.css |
| H17 | B | S | `#/people/recruiting/ranking` | hr | desktop | s5-10b-rank-rm--hr-desktop.jpg | "Rank candidates" first lands on a near-empty page: 3 underlined links under "Pick a requisition" and 500 px of nothing. After picking, the Total column sits 9 px lower than the rest of each row (the total is an underlined button with its own padding), no bar or visual for the weighted total, all number columns left aligned, and the CV column repeats "Read from the CV on file" five times. | Default to the first open requisition with a select to switch; right-align numeric columns with tabular figures; fix the Total cell baseline (`vertical-align: baseline`, remove button padding); add a 64 px ink bar for the total; replace the repeated CV sentence with a footnote. | apps/web/src/recruiting/ats/Ranking.tsx |
| H18 | B | M | all tables in the area | hr | desktop | s5-07-reports--hr-desktop.jpg, people-hiring-budget--hr-desktop.jpg, hirecost--hr-desktop.jpg, learning-reports--hr-desktop.jpg, okr-dashboard--hr-desktop.jpg | Six table header styles: recruiting th 13/400, pad 8/8, no band, td 15; budget and moves lists: grey band #f1f2f4 header 13/500 on a white rounded card; hirecost th 13/700 with a dark 1 px rule under it, td 13; learning th 13/600 and dark #7c818a row rules; OKR th 13/500, td 13; talent-assess th 15/700 pad 12; payprop/succession report th 13/500 pad 12/16. Row rule colours alternate between #e3e3df and #7c818a. | One table recipe from the budget list: header 13/500 muted on `--color-surface-2` band, td 15, 12/16 padding, 1 px `--color-divider` rules, numeric columns right aligned. Apply through a shared class. | apps/web/src/recruiting/recruiting.module.css, apps/web/src/learning/learning.module.css, apps/web/src/okr/okr.module.css, apps/web/src/hirecost, apps/web/src/talentx/assess/assess.module.css |
| H19 | B | M | `#/learning`, `#/learning/catalogue`, `#/learning/reports`, `#/tempstaff`, `#/talent-verify`, `#/okr/company`, `#/people/hiring/requests`, `#/hirecost` | hr | desktop | learning--hr-desktop.jpg, tempstaff--hr-desktop.jpg, talent-verify--hr-desktop.jpg, okr-company--hr-desktop.jpg, people-hiring-requests--hr-desktop.jpg, hirecost--hr-desktop.jpg | Six second-level tab designs under the same module strip: Learning = 44 px outlined boxes r8, 13/500, selected solid black; Temp staffing = outlined boxes r8, 15/400, selected only by 15/600 and a darker border; Background checks = square boxes r0, 13/400; OKR periods = pills r999, selected black; Hiring requests / Offers = grey segmented control r6 with white selected chip; Cost of hire = underlined text links. Learning shows two tab rows stacked (module strip + its own). | Standardise on the segmented control (as on Hiring requests) for filters and on ui/TabsBar.tsx underline tabs (as on the appraisal page) for sub-pages; delete the bespoke ones. | apps/web/src/learning/learning.module.css (line 99-110), apps/web/src/tempstaff/tempstaff.module.css, apps/web/src/talentx/verify/verify.module.css, apps/web/src/okr/okr.module.css (line 48), apps/web/src/hirecost |
| H20 | B | S | `#/okr/company`, `#/okr/review/q4-2026` | hr | desktop | okr-company--hr-desktop.jpg, okr-review-q4-2026--hr-desktop.jpg | Each key result prints its status mark twice: "On track / 52 now, from 41, target 55 / On track"; on the review page the two disagree on the same row ("At risk ... On track", "At risk ... Watch") with no label saying which is which. Status marks are 12 px solid black discs, heavier than the 6 px status dots used everywhere else in the area. | Show one status per row; if the second is the last check-in's confidence, label it "Last check-in: Watch" in 13 px muted. Use ui/Status.tsx dots. | apps/web/src/okr (row component), apps/web/src/okr/okr.module.css |
| H21 | B | M | `#/okr/tree` | hr | desktop | okr-tree--hr-desktop.jpg | The alignment tree is an indented list of underlined links with grey trailing text ("Company, Khalid Al Nuaimi, Year 2026 Own 80%, aligned 40%"). No progress bar (the dashboard has them), no connectors beyond a hairline, no collapse. 3,047 characters of text on a screen meant to show structure. | Row = title link, owner avatar, 96 px progress bar with expected tick (reuse okr `.bar`), status mark right aligned in a fixed column; add expand/collapse per company objective. | apps/web/src/okr |
| H22 | B | M | `#/talent-payprop/proposals` | hr | desktop, phone | talent-payprop-proposals--hr-desktop.jpg | 31 square-cornered outlined cards, one per person, each with its own outlined 44 px "How it is worked out" button (32 identical buttons, 3,444 px tall, 9,349 px on phone). Column positions drift per card (Current basic starts at 517, 527, 525 px) because each card lays out independently. Budget bar is an 8 px solid grey #7c818a track that looks 100% used while the text says AED 0.00 of 22,330.00. This screen lives under the Pay rail with the Pay tab strip, not with Talent. | Make it one table (shared recipe, H18) with right-aligned money columns and a row-level "Explain" icon button; fix the budget meter to use the budget page Meter (empty track = `--color-divider`). | apps/web/src/talentx/payprop/Proposals.tsx, apps/web/src/talentx/payprop/payprop.module.css |
| H23 | B | S | `#/talent-assess/interviews` | hr | desktop, phone | talent-assess-interviews--hr-desktop.jpg | "Add an interview slot" shows the panel as a wall of 30 native checkboxes with every employee's name inside a groove fieldset; native date and time inputs with browser glyphs (mm/dd/yyyy); 33 tap targets under 44 px on phone, the worst in the area. | Replace the checkbox wall with the people picker (apps/web/src/people/Picker.tsx); use people/DateField.tsx; put the form behind an "Add slot" button in a drawer (ui/Drawer.tsx). | apps/web/src/talentx/assess/Interviews.tsx, apps/web/src/talentx/assess/assess.module.css |
| H24 | B | S | `#/talent-payprop/table` | hr | desktop | talent-payprop-table--hr-desktop.jpg | Two h1 on one page ("Rating-to-percent table" and "Budget pool", both 28/600 with their own status mark): the only route in the area with h1 count 2. The rating grid repeats the labels "From (%) / Starting (%) / To (%)" on all five rows, and the row label "Rating 1" is bottom-aligned 12 px below its inputs' centre. | Second title becomes an h2 (17/600); print the three column labels once as a header row; centre row labels on the inputs. | apps/web/src/talentx/payprop/Table.tsx |
| H25 | B | S | `#/learning/catalogue` | hr | desktop | learning-catalogue--hr-desktop.jpg | The table's header band spans the full 1,136 px but the rows and their rules stop at 1,164 px, leaving a 232 px blank white block on the right; every column is the same 129 px so "Anti-money-laundering refresher" wraps to 3 lines while "Kind" has 90 px spare. | Give the Course column `width: 32%` and let the table fill the card (`width: 100%`, `table-layout: auto`). | apps/web/src/learning (catalogue list), apps/web/src/ui/templates/FilterList.tsx |
| H26 | B | S | `#/review360`, `#/staffing`, `#/people/recruiting/ranking` | hr | desktop | review360--hr-desktop.jpg, staffing--hr-desktop.jpg | Near-empty screens with no designed empty state: 360 feedback is one row and 500 px of blank; Staffing is two buttons, a bold sentence "No day in October 2026 is below a minimum." and a grey footnote. Month switcher is two 44 px outlined buttons with the month as loose bold text between. | Use ui/templates/Empty.tsx (icon, one line, one action) for the all-clear state; show the month as a calendar strip (ui/templates/MonthCalendar.tsx) even when nothing is flagged; 360: add the cycle's progress bar (12 of 16) in the row. | apps/web/src/staffing, apps/web/src/review360/Cycles.tsx, apps/web/src/ui/templates/Empty.tsx |
| H27 | B | S | `#/hirepol` | hr | desktop, phone | hirepol--hr-desktop.jpg | Job description templates are 23 native `<details>` with the browser's black triangle marker; the "Add a position" h3 computes to 17.55 px on desktop and 19.9 px on phone (the only off-token size in the area: it inherits a `summary`/em size). Settings card is a two-column form whose help text and field swap sides between rows. | Style the disclosure with the product chevron (ui/Icon.tsx) in 44 px rows with dividers; set the heading to `var(--text-md)`; keep label-left, field-right on every row. | apps/web/src/hirepol |
| H28 | B | S | area-wide page header | hr | desktop, phone | home--hr-desktop.jpg vs people-hiring-budget--hr-desktop.jpg | h1 here is 28/600; Home's h1 is 28/500. Home has a crumb row and h1 top at 207 px; these pages have no crumb (the tab strip replaces it) and h1 top at 199 px; record pages (candidate, CV, rank) bring the crumb back and drop the strip. On phone the h1 top is 153, 157, 165 or 181 px depending on the route. The grey "Open" dot beside almost every title ("Recruiting o Open", "Staffing o Open") says nothing. | One header component (ui/templates/PageHeader.tsx) with fixed weight 600 or 500 everywhere, always crumb + title, strip below; remove the "Open" mark where there is no real state. | apps/web/src/ui/templates/PageHeader.tsx, PageHeader.module.css |
| H29 | C | S | `#/people/hiring/budget`, `#/people/recruiting/reports`, `#/okr/review/q4-2026`, `#/learning/reports` | hr | desktop | people-hiring-budget--hr-desktop.jpg | Header actions are three unrelated controls in a row: black "Download PDF" (r8), a grey filled 44 px "..." square (#e4e6e9), and an underlined text link "Download". Two downloads side by side with no hint how they differ. | One split button: "Download" primary with a menu (PDF, CSV, data) using ui/DownloadDoc.tsx + ui/templates/Menu.tsx. | apps/web/src/ui/DownloadDoc.tsx, apps/web/src/ui/DownloadData.tsx |
| H30 | C | S | `#/people/recruiting/board`, `#/item/rec-candidate/cand-005` | hr | desktop | s5-03-board--hr-desktop.jpg, s5-04-candidate--hr-desktop.jpg | Colour: "late" and "Outside the grade band." are set in red #b42318 text, and the status dots use amber #8a5300, green and red. The claimed palette is ink/paper/grey with one warm accent; here red text carries meaning with no icon or mark, and `--color-accent` is itself ink (#10151c), so there is no warm accent at all in this area. | Keep red for one thing (late/blocked) and always pair it with a mark from ui/Status.tsx; move "Outside the grade band" to a warning pill. | apps/web/src/recruiting/Board.tsx, apps/web/src/ui/Status.tsx, apps/web/src/theme/tokens.css |
| H31 | C | S | `#/people/recruiting/board` | hr | desktop | s5-03-board--hr-desktop.jpg | "Order by weighted score" is a 13 px native checkbox floating under the lede; "Closed, 6" at the bottom is another bare underlined link list. No stage total, filter by requisition or search on the board. | Put a requisition select and the sort toggle (as a switch) in a toolbar row aligned with the board's left edge; render Closed as a collapsed sixth section with count. | apps/web/src/recruiting/Board.tsx |
| H32 | C | S | `#/people/recruiting/reports` | hr | desktop | s5-07-reports--hr-desktop.jpg | A report page ends in a settings form ("Settings HR owns": three inputs each with its own Save button below, misaligned with their fields) and a row of three loose links. Emiratisation block still says "The bank's target" (demo gap 7). | Move the three settings to `#/hirepol` (Hiring setup) and link to it; one Save. Change copy to "Your target". | apps/web/src/recruiting/Reports.tsx, apps/web/src/hirepol |
| H33 | C | S | `#/resume` | hr | desktop | (metrics only: hiring-hr-desktop.json) | The route list and brief call `#/resume` "CV reading", but the page title is "Back from long leave"; the CV reader is at `#/people/recruiting/cv`, which has no tab strip entry and is reachable only from the hub link list. | Add "Read a CV" and "Rank candidates" to the recruiting tabs/More menu; fix the review route list. | apps/web/src/nav, apps/web/src/recruiting/nav.ts |

## Design-system notes (computed, desktop 1440 unless said)

Page header
- h1 28 px / 600, top 199 px, left 260 px, main width 1,224 px (Home: 28/500,
  top 207). Phone h1 22/600, top 153 to 181 px depending on route.
- Lede 17 px grey under the title on every page; status mark "o Open" 13 px.
- Module strip: `ul._tabs_zx20y_9`, items 13/500, 32 px high, current item
  pill r999 with grey fill; 24 items on hiring (2,792 px), 18 talent, 7 OKR.

Cards
- Home: r12, 1 px #e4e6e9, white, pad 16/24.
- Recruiting KPI: r20, 1 px #e3e3df, white, pad 12/12, number 22/600.
- Board column: r20, no border, #f1f2f4, pad 12; board card r8, 1 px #e3e3df,
  white, pad 12, no shadow; 275 px columns at 1440, 241 at 1280, 358 phone.
- OKR / Learning KPI and cards: r12, 1 px #7c818a, white, pad 16/16; number
  28. Learning list rows: r8, 1 px #7c818a, pad 8/12.
- Moves Offers stat tiles: r12, no border, #f1f2f4, pad 16.
- Hirecost / Hirepol settings card: r12, 1 px #e4e6e9, pad 24/24.
- Talent (succession, verify, payprop, assess): r0, 1 px #7c818a, transparent,
  pad 16/16 (`--radius-md` undefined).
- Item page (candidate, offer): r12 white cards, h2 17/600, h3 15/600.

Tables
- Recruiting: th 13/400 pad 8/8, no band; td 15.
- Budget, moves Offers, Hiring requests, catalogue: grey band header, 13/500,
  white r12 card, td 15, 56 px rows.
- Hirecost: th 13/700 pad 8/12, td 13. Learning: th 13/600, td 13.
  OKR: th 13/500, td 13. Talent-assess: th 15/700 pad 12, td 15.
  Payprop/succession reports: th 13/500 pad 12/16, td 15.

Buttons
- Primary: 44 px, r8, 15/500, #10151c fill. Secondary: 44 px, r8, 15/500,
  1 px #7c818a. Tertiary: 44 px, r8, 1 px #cfd0cc on white. Ghost 32 px r8.
- Odd ones: grey "..." 44 px #e4e6e9; talent-verify chips r0 13/400.

Tabs and pills
- Segmented filter (budget, requests, offers, catalogue): 44 px, r6, 13/500,
  grey track, white selected chip with count.
- Record tabs (appraisal, moves offer, candidate): underline, 15 px.
- Learning sub-nav: 44 px r8 outlined, 13/500, selected black.
- OKR period: 44 px r999 outlined, 13/400, selected black.
- Tempstaff: 44 px r8 outlined, 15/400, selected 15/600 darker border.

Progress bars
- Budget meter: track 8 px (summary) and 4 px (rows), r999, #e4e6e9;
  segments r0, ink #15171a and grey #868c95.
- OKR: 8 px r999, track #e4e6e9, fill #15171a, plus an "expected" tick.
- Recruiting reports: 8 px r999 track #e3e3df, fill r0, 46 px wide.
- Payprop budget: 8 px r0 solid #7c818a. Home: 8 px r4 and 6 px r2.

Status marks
- 6 px dot + 15 px word (budget, offers, requests, learning): grey, amber
  #8a5300, green, red. OKR uses 12 px black disc / triangle / half disc
  glyphs. Succession uses boxed words ("Thin" dashed, "Strong" solid, r0).
  Board uses red text only.

Empty states
- Text only everywhere: "No notes yet." 13 px grey, "No agency is registered
  yet." 13 px grey above a form, "No day in October 2026 is below a minimum."
  15/600. No icon, no shared Empty component in this area.

Charts
- None in the whole area (0 SVG charts on all 49 routes). Home has one line
  chart (ink line, 13 px axis labels, value flags). ChartKit is unused here.

Motion
- Nothing area-specific seen; pages swap with the shell transition only. The
  board has no drag or move animation; moving is a button click.

Phone
- No page overflow on any of 49 routes. Tables scroll inside wrappers
  (hirecost 523 in 358, learning reports 524, okr report 652, payprop report
  560) with no scroll hint. Tap targets under 44: talent-assess/interviews
  33, hirepol 23, okr/departments 9, okr/dashboard 9, learning/reports 7.
- Longest pages: payprop proposals 9,349 px, okr/company 7,700, learning
  reports 7,076.

## Demo-path quick wins (under an hour each)

1. H1: `{t(n)}` in CvSave.tsx so Nationality stops showing `swRecruiting.natOT`.
2. H7: reset the Skills fieldset and checkbox size in the CV form.
3. H6: budget figures to 22/600 (Left at 28), dividers, no dotted underline.
4. H2 (stopgap): rename the strip entry `#/people/moves/offers` or remove the
   five `people/moves` entries from the hiring strip so "Offers" is unique.
5. H11: one-row board with horizontal scroll (three CSS lines on `.board`).
6. H4: replace `--radius-md` with `--radius-panel` / `--radius-control` in
   the five talentx CSS files (or define the token once in tokens.css).
7. H10: recruiting `.kpi` radius 20 -> 12 and padding 12 -> 16/24.
8. H17: default the ranking page to the first open requisition.
9. H20: print one status mark per key result.
10. H32: "The bank's target" -> "Your target" on recruiting reports.
