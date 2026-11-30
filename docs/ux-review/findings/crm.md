# UX review: CRM and Sales, Contracts, Point of sale (reviewer `crm`)

Role hr (Fatima Al Ketbi) throughout. Viewports: desktop 1440x900, laptop
1280x720, phone 390x844. Shots: `docs/ux-review/shots/crm/`. Metrics:
`docs/ux-review/tools/metrics/crm-hr-{desktop,phone,laptop}.json`, plus my own
computed-style dumps in `docs/ux-review/tools/tmp-crm/measure-*.json`.
Harness result for all 35 routes: no page overflow, no font size outside the
tokens, one h1 per page, no page errors. The problems are design, not breakage.

## Verdict

CRM, Contracts and POS are three hand-rolled copies of the same wireframe kit,
and none of them looks like the HR Home. Home has a 56 px lead figure, a chart,
a step tracker and 12 px-radius tiles with a clear title / figure / facts /
link anatomy. CRM has six small white boxes with underlined 15 px links, a
13 px money figure next to a 22 px count, and a numbered "How it works" help
list on the front page. An owner's three-second read is "this is the unfinished
part". Navigation is doubled: a group strip and, directly under the title, a
second row of pills with nearly the same items but different labels; on a
phone that second row wraps to four lines (200 px) before any content. The
pipeline board is a horizontal strip of 240 px columns with 118 px headers and
250 px cards, no drag, and no cue that it scrolls: at 1280 the demo deal
(Marsa Fresh Foods, column 5) is completely off screen. The quotation is a
form dump, not a document: no paper, no letterhead, no sign-off stamp, totals
716 px away from the column they total. Demo Story 3 breaks twice as written:
the opportunity page has no "Quotations" tab, and "Setup -> CRM templates" is
row 93 of 94 at y=6403 on a 6989 px page. Contracts and POS additionally use a
smaller page title (22 px vs 28 px) and no state word, so they read as a
different product from CRM, which already reads as a different product from
Home. Every list in the area (leads, quotes, contracts, receipts, invoices) is
a stack of 96 px cards instead of the shared table; only Commission and the CRM
report pages use the real templates, and they look a class better.

## Findings

Shot paths are relative to `docs/ux-review/shots/crm/`. Sev A = embarrasses in
a demo or breaks use, B = clearly lowers perceived quality, C = polish.

| id | sev | effort | route | role | vp | screenshot | what is wrong | exact fix | file |
|---|---|---|---|---|---|---|---|---|---|
| C1 | A | S | `#/crm/opportunities/opp-s1` | hr | desktop | `crm-opportunities-opp-s1--hr-desktop.jpg` | Demo step 3.3 says "click the Quotations tab": this page has no tab row at all (my script timed out looking for a link named "Quotations"; the only links are Home, Edit, New quotation, Back to the pipeline, company, contact, "Q-S01, Sent"). The quotation page one click later does have the tab row, so the row appears and disappears along the path. | Render the module tabs on the opportunity page (`<Tabs at="opportunities" />`, already mapped to Pipeline in `bits.tsx`), or better, after C3, keep one nav and give the page a real trail (C7). Also turn "Q-S01, Sent" into a proper row: number, status pill, total, valid until. | `apps/web/src/crm/Opportunity.tsx` |
| C2 | A | M | `#/crm/pipeline` | hr | laptop, desktop | `crm-pipeline--hr-laptop.jpg`, `crm-pipeline--hr-desktop.jpg`, `crm-pipeline-scrolled-right--hr-desktop.jpg` | Board is 7 columns x 240 px + 12 px gaps = 1752 px inside 1136 px (1440) or 1000 px (1280). At 1280 exactly 4 columns fit and the edge falls in a gap, so nothing hints at 3 more; the demo deal "Marsa Fresh Foods" (column 5, "Under review") is fully off screen. At 1440 its link box is x=1294 to 1482, cut by the viewport. No scroll snap, no edge fade, no count, `scrollbar-width: thin` at the bottom of a 715 px board, below the fold. | Fit the open stages without scrolling: `grid-template-columns: repeat(5, minmax(0, 1fr))` for the open stages and move Won and Lost out of the board into a closed summary row (two compact totals with a link to the list). If scrolling stays: `scroll-snap-type: x proximity`, an edge fade mask on the trailing side, and "5 open stages, 2 closed" in the totals line. | `apps/web/src/crm/crm-pipeline.module.css` (`.board`, line 63), `apps/web/src/crm/Pipeline.tsx` |
| C3 | A | M | `#/crm` (all CRM, Contracts, POS, Sales pages) | hr | desktop | `crm--hr-desktop.jpg`, `contracts--hr-desktop.jpg`, `pos--hr-desktop.jpg` | Two navigation rows that duplicate each other. Row 1, shell group strip at y=143: 9 items, 32 px high, 13 px/500, grey pill on the current one ("CRM overview, Leads, Contacts and companies, Sales pipeline, Sales activities, Quotations, Due for renewal, Quotation follow-ups, Sales reports"). Row 2, module pills at y=233 under the h1: 10 items, 44 px high, 13 px/400, 1 px `#cfd0cc` border, ink fill on the current one ("Overview, Leads, Contacts, Companies, Pipeline, Activities, Quotations, Renewals, Follow-ups, Reports"). Same destinations, two label sets ("Sales pipeline" vs "Pipeline", "Quotation follow-ups" vs "Follow-ups"), two visual styles, 134 px of chrome. | Keep one. Delete the module pill row (`Tabs` in each module) and let the shell group strip be the only section nav; add "Companies" to the group and use the short labels there. Then the h1 sits 56 px under the strip as `PageHead` intends. | `apps/web/src/crm/bits.tsx` (`Tabs`), `apps/web/src/contracts/Bits.tsx`, `apps/web/src/pos/Bits.tsx`, `apps/web/src/sales/Bits.tsx`, `apps/web/src/shell/GroupTabs.tsx`, `apps/web/src/crm/areas.ts` |
| C4 | A | M | `#/crm` | hr | desktop | `crm--hr-desktop.jpg` vs `home-ref--hr-desktop.jpg` | Overview tiles, measured. Grid `repeat(auto-fit, minmax(180px,1fr))` gives 5 x 217.6 px + 1 orphan on row 2. Tile: padding 12 px, radius 8 px, 1 px `#e3e3df`, gap 4 px, no min-height (row 1 = 189 px, orphan = 150 px). Title is an underlined 15 px/400 link whose box is stretched by the grid (57, 44, 64, 58, 57 px) and centred, so the title text starts 31, 25, 35, 20, 31 px from the tile top: a 15 px spread across one row. Figure starts at 85, 72, 83, 77, 76 px. Figure sizes: money is `Money size="sm"` = 13 px/600 digits with 12 px "AED" and ".00"; counts are 22 px/600. So "AED 579,000.00" is visually smaller than "2". | Rebuild per the section "Rebuilding the CRM overview" below. Minimum fix in one hour: `.tiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4)}`, `.tile{grid-template-rows:auto auto 1fr;align-content:start;padding:var(--space-4) var(--space-5);border-radius:var(--radius-panel);min-block-size:136px}`, title as plain 13 px/500 muted label (no underline), whole tile is the link, figure 28 px via `<Money size="lg">` for both money and counts. | `apps/web/src/crm/Overview.tsx`, `apps/web/src/crm/crm.module.css` (`.tiles`, `.tile`, `.tileNum`), `apps/web/src/crm/bits.tsx` (`Amt`) |
| C5 | A | M | `#/crm/quotes/quote-s1` | hr | desktop | `crm-quotes-quote-s1--hr-desktop.jpg`, `crm-quotes-quote-s1-full--hr-desktop.jpg` | Not a document. No paper, no letterhead, no stamp (`[class*=paper]` and `[data-stamp]` both absent) although `ui/templates/Paper.tsx` + `PaperDesk` exist and other letters use them. Lines table is 1136 px wide with the amount column ending at x=1396; the totals block is 420 px wide at x=260, so its amounts end at x=680: 716 px left of the column they add up. Total is 13 px/600, the same size as the body. | Wrap the quotation in `<PaperDesk pdf={...}><Paper company title="Quotation Q-S01" reference date stamp="Signed off">`: letterhead, parties block, lines table, totals right-aligned under "After discount" (`justify-self:end; inline-size:320px`), Total at 17 px/600 with a 2 px rule above, and "Download PDF" in the desk side column. Versions, nudges, files, timeline go below the desk. | `apps/web/src/crm/Quotes.tsx`, `apps/web/src/crm/crm-quotes.module.css`, reuse `apps/web/src/ui/templates/Paper.tsx` |
| C6 | A | S | `#/crm/quotes/quote-s1` | hr | desktop | `crm-quotes-quote-s1--hr-desktop.jpg` | Sign-off record reads as a bug: label "Signed off by" with value "Signed off by Rashid Al Falasi on 13 October 2026" (label repeated in the value), and directly under it a grey line "Sign off needed from the sales manager" that contradicts it. Header shows state word "Open" next to the title and a separate pill "Sent" below. Two filled buttons on one page ("Download PDF" and "Record: accepted"); `PageHead` says at most one. | Value becomes "Rashid Al Falasi, 13 October 2026" and uses `ui/SignStamp.tsx`. Hide the "needed" line once signed off (or reword: "Needed sign-off from the sales manager: done"). Pass the quote state to `PageHead` as `badge` ("Sent") instead of the default "Open". Make "Download PDF" a secondary button in the header actions. | `apps/web/src/crm/Quotes.tsx` (line 157), `apps/web/src/crm/words-quotes.ts`, `apps/web/src/crm/QuoteActions.tsx` |
| C7 | A | S | `#/setup` then `#/crm/templates` | hr | desktop | `story3-01-search-crm.jpg`, `story3-08-setup.jpg`, `story3-08-setup-crm-row.jpg`, `story3-09-crm-templates.jpg` | Demo step "Setup -> CRM templates": Setup is one 6989 px list of 94 rows; "CRM templates" is at y=6403, the second-last row of the last group "Data and company". On arrival the group strip shows "Compare old payroll, Company, Import, Data location ..." (2206 px of tabs in 1160 px) and the current tab is scrolled out of view, so the page gives no sign of where it is. | Demo script: use search ("crm" -> "CRM templates", second result, verified). Product: add a "Sales" group to Setup holding CRM templates, Contract reminders, Till setup; scroll the active group tab into view on mount (`scrollIntoView({inline:"center"})`); add a "Template: Bank products desk. Change" link on the CRM overview. | `apps/web/src/shell/GroupTabs.tsx`, `apps/web/src/crm/areas.ts`, `apps/web/src/crm/Overview.tsx` |
| C8 | A | S | `#/crm/pipeline` | hr | all | `crm-pipeline--hr-desktop.jpg` | Copy bugs on the demo screen: "Every Opportunities by stage." (template `"Every {things} by stage"` with a capitalised plural) and the primary button "Add Opportunity" (also "New Lead" on Leads). The rest of the product is sentence case ("Add employee", "Write an invoice"). | "Every opportunity, by stage." and lower-case the inserted vocabulary word mid-sentence: "Add opportunity", "New lead". | `apps/web/src/crm/words-pipeline.ts` (lines 6, 11), `apps/web/src/crm/words-leads.ts` |
| C9 | B | M | `#/crm/pipeline` | hr | desktop | `crm-pipeline--hr-desktop.jpg` | Card and column design. Column: white, 1 px border, radius 8, padding 12. Header is 5 stacked lines, 118 px: stage 15 px/600, then "1 in this stage", "10% chance", "Value AED 8,000.00", "Weighted AED 800.00" all 13 px/400 in full ink, no hierarchy. Card: `#f6f6f4` on white, radius 8, padding 12, 7 lines of 13 px/400 full ink with literal labels ("Company:", "Owner:", "Close by"), then a "Move to" label and a 44 px native select; 254 to 274 px tall. "10% chance" is printed on every card and in its header. Lost column has no Weighted line, so its cards start 24 px higher (y=559 vs 583). | Header on one line: stage name 15/600 left, count chip right; second line 12 px muted "25% · AED 6,000.00 · weighted AED 1,500.00"; fixed header height 56 px. Card: title 15/500 (no underline, whole card clickable), company 13 muted, amount 15/600 right-aligned on the title row, footer row with owner avatar (`ui/Avatar`) and close date 12 muted; drop the per-card chance. Target card height about 96 px. | `apps/web/src/crm/Pipeline.tsx`, `apps/web/src/crm/crm-pipeline.module.css` (`.colHead`, `.card`) |
| C10 | B | L | `#/crm/pipeline` | hr | desktop | `crm-pipeline--hr-desktop.jpg` | No drag. `[draggable=true]` count is 0, card cursor is `auto`; moving a deal is a native select "Choose a stage" inside every card (and a "Move to" label repeated above the select in every list row although the column is already headed "Move to"). A kanban that cannot be dragged reads as a mock-up; Won and Lost deals also show the select. | Add pointer drag with a grab handle (6-dot glyph, `cursor: grab`), drop targets outlined 2 px ink, keyboard path kept via a "Move" item in `ui/templates/Menu.tsx` (`MoreMenu`) instead of the select. Remove the control on closed deals. In the list, drop the in-cell "Move to" label. | `apps/web/src/crm/Pipeline.tsx`, `apps/web/src/crm/crm-pipeline.module.css` |
| C11 | B | S | `#/crm/pipeline` | hr | desktop | `crm-pipeline--hr-desktop.jpg` | The two headline figures of the screen, "Open value AED 579,000.00" and "Weighted forecast AED 380,550.00", are 13 px/600 in a flex row at y=398, smaller than the "Board / List" pills above them. The demo asks the presenter to click the weighted figure: its button is 96 x 21 px. | Totals as a figure row like Home's "In the salary file / Held out": label 13 px muted, figure 22 px/600 (`Money size="md"`), 44 px min tap height on the explain trigger, sitting on the title line's right or directly under the lede. | `apps/web/src/crm/crm-pipeline.module.css` (`.totals`, line 49), `apps/web/src/crm/Pipeline.tsx` |
| C12 | B | S | `#/crm` | hr | desktop | `crm--hr-desktop.jpg` | The front page of the module spends its lower half on a "How it works" numbered list (5 lines, 13 px), "Your access: Sales manager." and a dashed "This records and checks. It sends nothing..." box. Home never explains itself; it shows work. | Move "How it works" behind the round info button already at bottom right (or a collapsed disclosure); put access in the header meta line; keep the dashed note only in the footer via `ui/templates/PageFoot.tsx`. | `apps/web/src/crm/Overview.tsx` |
| C13 | B | M | `#/contracts`, `#/pos` and all their sub-pages | hr | desktop | `contracts--hr-desktop.jpg`, `pos--hr-desktop.jpg`, `crm--hr-desktop.jpg` | Different page header from CRM and Sales. Contracts/POS: own `<h1 class="h1">` at 22 px/600, line 33 px, y=199, no state word, no lede slot, no actions slot (so "New contract" drops under the filters at y=464). CRM/Sales: shared `PageHead`, 28 px/600, line 34 px, y=183, state word "Open", action on the title line. Home: 28 px/500. Three title treatments in one product. | Replace the module `Page` in Contracts and POS with `PageHead` (title, lede, actions). Decide one title weight (Home's 500) in `templates.module.css`. | `apps/web/src/contracts/Bits.tsx` (line 38), `apps/web/src/pos/Bits.tsx` (line 43), `apps/web/src/contracts/contracts.module.css` (`.h1`), `apps/web/src/pos/pos.module.css` (`.h1`) |
| C14 | B | M | `#/crm/quotes`, `#/contracts/register`, `#/pos/sales`, `#/sales/invoices`, `#/crm/leads` | hr | desktop | `crm-quotes--hr-desktop.jpg`, `contracts-register--hr-desktop.jpg`, `pos-sales--hr-desktop.jpg`, `sales-invoices--hr-desktop.jpg`, `crm-leads--hr-desktop.jpg` | Four filter designs for the same job. CRM quotes: 11 outlined 44 px pills identical to the section tabs, wrapping to 2 rows, so the page opens with three rows of look-alike pills. Contracts: the same pills. POS sales: a filled primary button "All" followed by underlined text links "Completed, Voided, Waiting to sync", then a second such row. Sales invoices: a segmented control inside a full-width 1136 px bordered box with an 8 px-radius ink chip. | One filter component: the shared `FilterList` chips (as Commission uses) with counts, 32 px high on desktop, single row with overflow into "More". Never a primary button as a filter state. | `apps/web/src/crm/Quotes.tsx`, `apps/web/src/contracts/Register.tsx`, `apps/web/src/pos/Sales.tsx`, `apps/web/src/sales/Bits.tsx`, reuse `apps/web/src/ui/templates/FilterList.tsx` |
| C15 | B | L | same list pages | hr | desktop | `crm-quotes--hr-desktop.jpg`, `pos-sales--hr-desktop.jpg`, `pay-run-commission--hr-desktop.jpg` | No tables. Every register is a stack of bordered cards about 96 to 118 px high (3 quotations fill 320 px; a POS receipt card is 118 px for a number, a name and a date). Columns do not align between rows, nothing sorts. Commission and the CRM report pages use the shared table (th 13 px/500 muted on `#f1f2f4`, 44 px; td 15 px, 48 px rows) and look like finished software next to these. | Use the shared table from `ReportPage`/`templates.module.css` (`.table`, `.tableScroll`) for quotes, leads, contracts, receipts, invoices, customers: columns Number, Name, Company, Status, Valid until, Amount (right-aligned, tabular). Keep the card form for phone only. | `apps/web/src/crm/Quotes.tsx`, `apps/web/src/crm/Leads.tsx`, `apps/web/src/contracts/Register.tsx`, `apps/web/src/pos/Sales.tsx`, `apps/web/src/sales/Bits.tsx` |
| C16 | B | S | `#/contracts`, `#/contracts/register` | hr | desktop | `contracts--hr-desktop.jpg` | "Rules used" pill is broken: 98 x 44 px, `display:flex; align-items:baseline`, so the 18 px text sits 1 px from the top edge with 25 px of empty pill below it. It is the first control on the Contracts front page. | `.rules{display:inline-flex;align-items:center}`; or reuse the Home "Why this number" link style and move it to the header meta. | `apps/web/src/contracts/contracts.module.css` (`.rules`, line 301) |
| C17 | B | S | `#/crm`, `#/crm/pipeline`, `#/crm/quotes/quote-s1` | hr | phone | `crm--hr-phone.jpg`, `crm-pipeline--hr-phone.jpg`, `crm-quotes-quote-s1--hr-phone.jpg` | Phone: the module pill row wraps to 4 lines = 200 px, under a group strip that already scrolls the same items (1049 px in 382 px). On the pipeline the first deal card starts at y=825 of 844, and the fixed "Log arrival" bar (y=734, 45 px) plus tab bar (y=783, 61 px) cover everything below 734: zero cards visible on arrival; the page is 4433 px long. On the overview the first figure appears at y=549. | With C3 the 200 px block goes. Until then: `.tabs{flex-wrap:nowrap;overflow-x:auto}` under 600 px. Pipeline on phone: stage picker (segmented scroller with counts) + one stage's cards, not seven stacked columns. | `apps/web/src/crm/crm.module.css` (`.tabs`, line 58), `apps/web/src/crm/crm-pipeline.module.css` (line 71) |
| C18 | B | S | `#/crm/quotes/quote-s1`, `#/crm/opportunities/opp-s1`, `#/crm/pipeline/list` | hr | desktop | `crm-quotes-quote-s1--hr-desktop.jpg`, `crm-pipeline-list--hr-desktop.jpg` | Trail and strip flip between sibling pages. Board (`#/crm/pipeline`): group strip, no crumbs. List (`#/crm/pipeline/list`): crumbs "Home / Pipeline", no group strip. Quotation: "Home / Quotation Q-S01" (skips CRM and Quotations). Opportunity: "Home / Marsa Fresh Foods..." plus a separate underlined "Back to the pipeline" link. The document tab is titled "Activities" while the strip says "Sales activities". | Pass `crumbs` to `PageHead` on detail pages: "CRM / Quotations / Q-S01", "CRM / Pipeline / Marsa Fresh Foods"; drop the loose "Back to the pipeline" link; register `pipeline/list` under the group so the strip stays. | `apps/web/src/crm/bits.tsx` (`Page`), `apps/web/src/crm/Opportunity.tsx`, `apps/web/src/crm/Quotes.tsx`, `apps/web/src/crm/areas.ts` |
| C19 | B | S | `#/crm/activities`, `#/crm/reports`, `#/crm/nudges` | hr | desktop | `crm-activities--hr-desktop.jpg`, `crm-reports--hr-desktop.jpg`, `crm-nudges--hr-desktop.jpg` | The module pill row exists on Overview, Leads, Contacts, Pipeline, Quotations, Renewals but not on Activities, Reports, Follow-ups (lede at y=233 instead of 293). Content jumps 60 px as one walks the group strip. | Solved by C3 (remove the row everywhere). | `apps/web/src/crm/Activities.tsx`, `apps/web/src/crm/Reports.tsx`, `apps/web/src/crm/Nudges.tsx` |
| C20 | B | S | all CRM pages | hr | desktop | `crm--hr-desktop.jpg`, `crm-leads--hr-desktop.jpg` | Every CRM and Sales title carries the default state word "Open" with a ring mark ("CRM and sales  o Open", "Leads  o Open", "Quotation Q-S01  o Open" while its real state is "Sent"). It is noise on index pages and wrong on records. Home uses that slot for something real ("4 waiting for you"). | Pass a meaningful state: overview "1 waiting for your sign-off", leads "2 being worked", pipeline "6 open"; records pass their own status; otherwise render nothing (make the default `undefined` rather than `tpl.stateOpen`). | `apps/web/src/ui/templates/PageHead.tsx` (default state), `apps/web/src/crm/bits.tsx` |
| C21 | B | S | `#/crm/leads`, `#/crm/quotes`, `#/contracts/register`, `#/sales/invoices` | hr | desktop | `crm-leads--hr-desktop.jpg`, `sales-invoices--hr-desktop.jpg` | Status marks are re-implemented per module (`crm-leads .status`, `crm-quotes .pill`, `contracts .status`, `pos .status`, `sales .status`, `crm-renewals .pill`), all 26 to 28 px, 13 px/400, radius 999, but with different rules for filled ink vs outline vs dashed, and Sales adds a strike-through "Void". Five of eight leads show a heavy black "Converted" pill, the loudest thing on the page for the least actionable state. None use the shared `StatusPill`. | Use `ui/templates/StatusPill.tsx` with its tones everywhere; reserve ink fill for the one state that needs action, outline for neutral, muted text for done/closed. | `apps/web/src/crm/crm-leads.module.css`, `apps/web/src/crm/crm-quotes.module.css`, `apps/web/src/contracts/contracts.module.css`, `apps/web/src/pos/pos.module.css`, `apps/web/src/sales/sales.module.css` |
| C22 | B | S | `#/pos`, `#/pos/till`, `#/pos/shifts` | hr | desktop | `pos--hr-desktop.jpg`, `pos-till--hr-desktop.jpg` | POS overview is four tiles of zeros and a dashed demo note on an otherwise empty 900 px page; tile titles are mixed (two plain text, two underlined links); "Today's sales" figure is 13 px money over a dotted rule while "No shift open" and "0" are 22 px. The Till shows a 640 px wide black "Open the shift" button under 11 unaligned denomination inputs laid out 4 + 4 + 3 with the "AED 1,000.00" label touching its input. | Seed one open shift with sales for the demo. Tiles as in C4. Denominations in a 2-column label/input table (label right-aligned, 96 px inputs), primary button at natural width (`inline-size:auto`). | `apps/web/src/pos/Overview.tsx`, `apps/web/src/pos/Till.tsx`, `apps/web/src/pos/pos.module.css` |
| C23 | B | S | `#/sales/invoices` (all `#/sales/*`) | hr | desktop | `sales-invoices--hr-desktop.jpg` | Sales lives under the "Reports" rail item with the finance group strip (5691 px of tabs in 1160 px: "Payroll journal, Gratuity liability, Cost and budget ..."); the current tab is not visible in the strip. CRM, which feeds it, lives under "Pay". A user going quote -> invoice changes rail section and loses the strip context. | Put Sales (customers, quotes, invoices, receipts, aged receivables) in the same group as CRM, or a "Sales" group beside it; scroll the active tab into view. Decide on one of "Quotes" (Sales) and "Quotations" (CRM): today both exist as separate lists. | `apps/web/src/nav/groups.ts`, `apps/web/src/shell/GroupTabs.tsx`, `apps/web/src/sales/SalesView.tsx` |
| C24 | C | S | `#/crm/quotes/quote-s1`, `#/crm/opportunities/opp-s1` | hr | desktop, phone | `crm-quotes-quote-s1-full--hr-desktop.jpg` | Doubled headings: h2 "Timeline" then a card whose first line is h2 "Timeline"; h2 "Attachments" then card h2 "Files" then a 22 px h2 "No files on this record yet." inside a 2 px ink-topped empty box, the largest text on the quotation after the title. "Follow-up nudges / No nudges yet." is bare grey text, a third empty-state style on one page. | One heading per section; use `Empty compact` (13 px) for both empties; move the add-file form behind an "Add file" button. | `apps/web/src/crm/bits.tsx`, `apps/web/src/crm/Quotes.tsx`, `apps/web/src/contracts/Attach.tsx` |
| C25 | C | S | `#/crm/opportunities/opp-s1` | hr | desktop | `crm-opportunities-opp-s1--hr-desktop.jpg` | Summary grid is `repeat(auto-fit, minmax(180px,1fr))` again: 5 + 5 fields with label 13 px muted, value 15 px/600 for everything, so nothing leads. "85% chance" repeats the label "Chance". Stage progress bar is 360 px wide and unlabelled per stage. "To enter Won you need: Signed offer: Missing" is a bullet list in body text: the one thing the demo calls out has no visual weight. | Lead with value (22 px/600) and weighted value beside the title; use shared `KeyValues` for the rest; replace the bar with the Home `StepTracker` showing the 7 stage names; show the checklist as a row with a status pill "Missing" and an "Attach" action. | `apps/web/src/crm/Opportunity.tsx`, reuse `apps/web/src/home/StepTracker.tsx`, `apps/web/src/ui/templates/RecordTabs.tsx` (`KeyValues`) |
| C26 | C | S | `#/crm/activities` | hr | desktop | `crm-activities--hr-desktop.jpg` | Run-together text "Task Owner: James Whitfield" / "Call Owner: Latifa Al Hammadi" (kind and owner label with no separator); "Mark done" is a 44 px outlined button on every row, heavier than the row title (13 px/600). | "Task · James Whitfield"; title 15 px/500; "Mark done" as a 32 px quiet button or a checkbox at the row start. | `apps/web/src/crm/Activities.tsx` |
| C27 | C | S | `#/crm/pipeline` (explain panel) | hr | desktop | `story3-04-forecast-explain.jpg` | The explain panel is the best-finished thing in the area (560 px, 22 px title, 28 px figure). Two flaws: the "Weighted total" row is numbered "7" as if it were a seventh deal, and rows are not in pipeline or value order (212,500; 78,000; 6,750; 1,500; 800; 81,000). | Do not number the total row; sort by weighted value descending. | `apps/web/src/crm/pipe-util.ts` (`forecastExplain`) |
| C28 | C | S | `#/crm/templates` | hr | desktop, phone | `story3-09-crm-templates.jpg`, `crm-templates--hr-phone.jpg` | 6920 px page on desktop, 12907 px on phone: template chooser, stages, fields and rules all on one scroll. Three card paddings on one page (16, 12 and 24 px) and two radii (8 and 12). The "In force" card is marked only by a 2 px border; the three other cards carry full-width 44 px outlined buttons of different vertical positions (y=469, 508, 488). | Split into tabs with shared `SettingsPage`: Template, Stages, Fields, Rules. Pin card actions to the card bottom (`grid-template-rows: auto 1fr auto`). | `apps/web/src/crm/Templates.tsx`, `apps/web/src/crm/crm-setup.module.css`, reuse `apps/web/src/ui/templates/SettingsPage.tsx` |
| C29 | C | S | all pages in the area | hr | desktop | `crm--hr-desktop.jpg` | Links: every tile and row title is an underlined ink link (15 px/400, underline offset 3 px). On Home the underline is reserved for the small "more" link at the foot of a tile (13 px/600). Six underlined headings in a row read like a 1990s index page. | Titles are plain text; the whole tile or row is the click target (`ui/RowLink.tsx` / `ui/rowClick.ts`, already imported in CRM), with hover background `--color-surface-2`. | `apps/web/src/crm/crm.module.css` (`.tile a`), `apps/web/src/contracts/contracts.module.css`, `apps/web/src/pos/pos.module.css` |

## Rebuilding the CRM overview to the standard of the HR Home

What Home does (measured at 1440, `home-ref--hr-desktop.jpg`): crumb row at
y=175, h1 28 px/500 at y=207 with a real state ("4 waiting for you"); page
gap 24 px; a lead statement (h2 22 px/500) with one 56 px figure and one 52 px
primary button; a chart at the right; a step tracker between two 2 px ink
rules; a four-cell fact strip; tiles 272 px wide, padding 16 px 24 px, radius
12 px, 1 px `#e4e6e9` border, flex column with gap 8 px, title 15 px/600,
figure row 30 px, facts 13 px muted, and a 44 px "more" link (13 px/600,
underlined) pinned to the bottom.

Rebuild `#/crm` as follows (all tokens exist):

1. Header: `PageHead title="CRM and sales"`, state "1 quotation waiting for
   your sign-off" (real count), lede 17 px "Bank products desk" with a
   "Change template" text link, action "Add opportunity" (one filled button).
   No module pill row (C3).
2. Lead block, two columns 7/5 on the 12-column grid, gap 24 px:
   left, h2 22 px/500 "6 open opportunities, AED 579,000.00 in the pipeline",
   then the weighted forecast as the page's one large figure: `Money` at
   `--text-figure` 56 px with 22 px "AED" and fils, wrapped in the existing
   `Explainable`, and under it 13 px muted "Weighted by each stage's chance.
   Why this number". Right, a stage funnel: seven horizontal bars (ink,
   `--color-bar-2..4` for later stages), label left, value right, built with
   `ui/templates/Chart.tsx` `BarChart`.
3. Stage tracker between two `--rule-w` 2 px ink rules, reusing
   `home/StepTracker.tsx`: New 1, Contacted 1, Meeting 2, Application 1,
   Under review 1, each a link to the board filtered to that stage.
4. Four-cell fact strip (the Home `Kpis` pattern, hairline dividers, no
   boxes): Leads being worked 2; Quotations waiting for your sign-off 1;
   Renewals due 1; Follow-ups due 1. Label 13 px muted on top, figure
   22 px/600 below, each cell a link, 44 px min height.
5. Two work lists side by side in 12 px-radius panels (padding 16 px 24 px),
   like Home's "Fix" and "Waiting for a decision": "Next to do" (overdue and
   due-today activities, 3 rows, `ui/Row.tsx`) and "Closing this month"
   (opportunities by close date with amount right-aligned).
6. Footer: `PageFoot` with the "records and checks, sends nothing" line.
   "How it works" moves to the info button.

Result: one figure at 56 px, four at 22 px, nothing at 13 px that is a
headline; one grid; no orphan tile; no underlined headings.

## Pipeline board and quotation detail: measured summary

Board (1440): container 1136 px, scroll width 1752 px; 7 columns of 240 px,
gap 12 px; column padding 12 px, radius 8 px, border 1 px `#e3e3df`, white;
column header 118 px (5 lines); card `#f6f6f4`, padding 12 px, radius 8 px,
gap 4 px, 254 to 274 px tall, all text 13 px; move control = native select
188 x 44 px; no draggable elements; totals line 13 px above the board; board
top at y=445, first card title at y=605. At 1280: 4 whole columns, 3 hidden.
Phone: columns stack (358 px wide, 437 px each), page 4433 px, first card at
y=825.

Quotation (1440): header pills row, then status pill "Sent" (26 px) beside a
filled "Download PDF" button 135 x 44 px at y=293; meta grid 5 columns of
217.6 px with a sixth field wrapping alone to row 2 (the same auto-fit orphan
as the overview); lines table 1136 px, th 13 px/600 with no background, td
13 px, 37 px rows; totals 420 x about 120 px at x=260, 13 px, dotted
underlines on every amount (each is an explain trigger); three action
buttons at y=766; page 2052 px. Phone: lines table scrolls sideways (435 px in
358 px) and cuts the "After discount" header to "Aft".

## Are Contracts and POS the same product as CRM?

Same skeleton (copied CSS: `.wrap`, `.tabs`, `.tile`, `.honest` are identical
rule for rule), different finish. Computed values at 1440:

| pattern | CRM / Sales | Contracts | POS | Home (reference) |
|---|---|---|---|---|
| h1 | 28 px/600, lh 34, y=183, via `PageHead` | 22 px/600, lh 33, y=199, own h1 | 22 px/600, lh 33, y=199, own h1 | 28 px/500, lh 34, y=207 |
| state word by title | "Open" always | none | none | real ("4 waiting for you") |
| crumbs | none on index, "Home / x" on details | none | none | "Home /" |
| primary action | on the title line (y=178) | below filters ("New contract" y=464) | in the content, 640 px wide | in the lead block, 52 px high |
| group strip | 9 items | 4 items (no "Setup") | 7 items (all prefixed "Till") | none |
| module pills | 10, 44 px, y=233 | 5, 44 px, y=248 (includes Setup) | 7, 44 px, y=248 | none |
| overview tiles | 6 in 5+1, 218 x 189, title = underlined link | 6 in one row, 179 x 169, title = underlined link, figure is an explain button | 4 in one row, 275 x 129, titles mixed text/link | 272 x 316, pad 16/24, radius 12 |
| tile padding / radius | 12 px / 8 px | 12 px / 8 px | 12 px / 8 px | 16 x 24 px / 12 px |
| tile figure | 22 px count, 13 px money | 22 px count | 22 px count/text, 13 px money | 22 to 56 px |
| filters | outlined 44 px pills | outlined 44 px pills + 4 selects in a full-width row | primary button + underlined links, two rows; full-width 1136 px search input | not applicable |
| list rows | cards, about 96 px, title 15/600 plain text + chevron | cards, about 98 px, title = underlined link, no chevron | cards, about 118 px, title = underlined link | rows with avatars |
| tables | own `.table`: th 13/600, no fill, pad 8 x 12; shared table only on reports | none on index pages | none on index pages | shared: th 13/500 muted on `#f1f2f4`, 44 px; td 15 px, 48 px |
| status mark | `.pill`/`.status`, 26 px, 13/400, ink fill for won/accepted/converted | `.status`, 26 px, ink fill "Active", outline "Expiring", dashed bold "Overdue" | `.status`, 26 px, outline only | state word with mark; `StatusPill` |
| empty state | shared `Empty` (2 px ink top, 22 px line, pad 24, radius 12) mixed with bare 13 px grey text | bare text and dashed boxes | bare 13 px text ("No one has asked for a discount above their limit.") | not applicable |
| honesty note | dashed box 13 px, pad 8 x 12, radius 8 | two dashed boxes | one dashed box | footer line |
| buttons | shared `button.module.css`: 44 px, 15/500, radius 8, `#10151c` | same | same, but stretched to 640 px | same, 52 px for the lead action |

Conclusion: buttons and type tokens are shared; page header, tabs, tiles,
filters, rows, status marks and empty states are each re-implemented per
module with small differences. They are siblings of each other and strangers
to Home.

## Design-system notes (what I actually saw)

- Page header: two implementations. `ui/templates/PageHead.tsx` (CRM, Sales,
  Commission, CRM reports): h1 28 px/600 lh 34; state word 13 px muted with a
  ring mark; lede 13 px muted in CRM (module `.muted`) but 17 px muted on
  Commission and report pages (template `.lede`). Module h1 (Contracts, POS):
  22 px/600. Home: 28 px/500.
- Container: max 1200 px, page padding 32 px, wrap gap 16 px in my modules
  vs 24 px on Home; phone padding 16 px.
- Group strip (shell): 40 px bar, items 32 px high (44 px on phone), 13 px/500,
  padding 0 12 px, radius 999, current = ink text on grey, others `#5b6068`.
- Module pills: 44 px, 13 px/400, padding 0 16 px, 1 px `#cfd0cc`, radius 999,
  current `#15171a` fill with `#f6f6f4` text, gap 8 px, wraps.
- Tile: padding 12 px, radius 8 px, 1 px `#e3e3df`, white, gap 4 px; title
  15 px/400 underlined link with 44 px min height; figure 22 px/600; note
  13 px `#5b6068`.
- Card rows: same box as the tile; title 15 px/600; meta 13 px muted; amount
  13 px with 12 px currency and fils, right-aligned.
- Module table (`crm.module.css .table`): 13 px; th 600, no fill; cells
  padding 8 px 12 px; 1 px `#e3e3df` row rule; vertical-align top.
  Shared table (reports, commission): th 13 px/500 `#5b6068` on `#f1f2f4`,
  padding 12 px 16 px, 44 px; td 15 px, 48 px, baseline.
- Buttons: 44 px, 15 px/500, radius 8 px, padding 0 16 px; primary `#10151c`
  on white text; secondary transparent with 1 px `#7c818a`. Selects 44 px,
  13 px, radius 8 px, `#f6f6f4` fill, native arrow.
- Status pills: 26 to 28 px, 13 px/400, padding 2 px 12 px, radius 999, 1 px
  border; variants ink-filled, outlined, dashed, dashed + strike-through.
- Empty: shared `Empty` = white, radius 12 px, padding 24 px, 2 px ink top
  border, 13 px "Nothing here" + 22 px/500 sentence, 110 px high. Module
  `.empty`/`.honest` = dashed 1 px `#cfd0cc`, radius 8 px, padding 8 x 12 or
  16 px, 13 px muted.
- Explain panel: right sheet 560 px, full height, title 22 px, figure 28 px,
  numbered rows 15 px with right-aligned amounts. Best pattern in the area.
- Motion: none seen in the area beyond the explain sheet sliding in; tiles,
  board and tabs change without transition (0 running animations reported by
  the harness on every route).
- Colour: ink, paper, greys only. No stray hues. Contrast fine.
- Tap targets: phone metrics show 0 to 6 controls under 44 px per route
  (worst: `#/crm/templates` 6). Desktop explain triggers are 21 px high.

## Demo-path quick wins (under an hour each)

1. C8: fix "Every Opportunities by stage." and "Add Opportunity" / "New Lead".
2. C1: add the tab row (or a "Quotations" link with a proper row) to the
   opportunity page so step 3.3 works as scripted.
3. C6: sign-off record: remove the repeated "Signed off by", hide the
   "Sign off needed" line once signed, show "Sent" instead of "Open".
4. C4 minimum fix: three-column tile grid, `align-content:start`, 28 px
   figures for money and counts alike, no underlined titles.
5. C11: pipeline totals at 22 px with a 44 px explain trigger.
6. C2 stopgap: `grid-auto-columns: minmax(200px, 1fr)` for the five open
   stages and Won/Lost collapsed, so "Under review" is on screen at 1280.
7. C16: centre the "Rules used" pill text.
8. C5 stopgap: right-align the totals block under the amount column and set
   Total to 17 px/600.
9. C7: change the script to "search crm -> CRM templates"; scroll the active
   group tab into view.
10. C17 stopgap: single-line scrolling pills on phone.
11. C27: unnumber the "Weighted total" row in the explain panel.
