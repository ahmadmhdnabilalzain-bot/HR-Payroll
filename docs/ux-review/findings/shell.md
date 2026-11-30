# Shell, navigation and first-impression homes (reviewer: `shell`)

Shots: `docs/ux-review/shots/shell/` (49 JPEGs, 3.0 MB). Scripts: `docs/ux-review/tools/tmp-shell/`
(`palette.mjs`, `nav.mjs`, `strips.mjs`, `misc.mjs`, `misc2.mjs`, `themes.mjs`, `chart.mjs`); raw results in
`palette.json`, `nav.json`, `strips.json`, `axe.json` in the same folder.

## Verdict

The shell's surface is calm and well made: the rail, top bar, palette and index sheet look like one
product, the four themes hold together, axe finds zero contrast failures, and the Arabic mirror is
nearly complete. The HR Home is a strong first screen.

The information architecture underneath it is broken. An HR manager can reach **520 pages** through
**six rail words**. Finance, sales, purchasing and stock have no rail word at all: 48 finance pages are filed
under "Reports > Finance links", CRM under "Pay > Sales", purchasing under "Pay > This month" next to the
pay run. The second level is a single sideways strip that holds up to **48 tabs in 5,691 px**, shows 8 or 9
of them, has no fade or arrows, and **never scrolls the current tab into view**: on Journals the "you are
here" pill sits at x = 3,297 on a 1,440 px screen. The palette, the only escape hatch, sends "trial balance",
"vat return", "stock valuation", "website insights", "low stock" and "supplier bills" + Enter to the **Reports
home or a wrong page**, because an "Answer" row with a wrongly built link is ranked above the correct
"Jump to" row. A salesperson who types "trial balance" in front of a finance director lands on the wrong page.

The five homes are three different designs (HR/GM hero, manager cards, employee/IT ruled tiles), and on
phone a black "Log arrival" bar is pinned over the HR manager's, General manager's and IT manager's
screens on every page.

## 1. Home ranking (first three seconds, desktop 1440)

| Rank | Role | Shot | Blunt judgement |
|---|---|---|---|
| 1 | hr | `shots/shell/home--hr-desktop.jpg`, `home-full--hr-desktop.jpg` | The best screen in the product. One sentence, one 56 px figure, one black button, a trend with the three movers, the run stepper. An owner understands the month in three seconds. Flaws: "Fix 8 / All 8" shows 4 rows; "Waiting for a decision 4" sits beside "All 13 priorities"; rail Inbox has no count while the title says "4 waiting for you". |
| 2 | gm | `shots/shell/home--gm-desktop.jpg`, `home--gm-laptop.jpg` | Same layout, but the primary action is a **disabled, dashed-border ghost button** ("Sign off October pay") with a 4-line grey paragraph under it. The most senior person's first screen opens on something he cannot press. On a 1280x720 laptop the progress bar is already cut at the fold. |
| 3 | employee | `shots/shell/home--employee-desktop.jpg`, `home-full--employee-desktop.jpg` | Clear top (net pay, leave left, two buttons). Then it turns into a 2,629 px list of full-width hairline rows; "Everyday jobs" repeats Payslip and Request leave that are 150 px above; a full-width black "Log arrival" bar inside a card; "Demo controls" visible in the page. Reads as a form, not a home. |
| 4 | it | `shots/shell/home--it-desktop.jpg`, `home-full--it-desktop.jpg` | Honest and tidy but thin: four ruled tiles of unequal height (Connections is 190 px, the others 110 px, leaving a hole), a 52 px black button floating alone at the right edge, and the page ends at 1,072 px with the lower third empty. The Notices column rules run 9 px past the page's right edge (x = 1,405 vs 1,396). |
| 5 | manager | `shots/shell/home--manager-desktop.jpg`, `home-full--manager-desktop.jpg` | A different product: white rounded cards with three different status marks (diamond "Needs action", ring "Watch", tick "OK"), 240 px tall cards that are half empty, a 22 px sentence as h1 and a second 22 px "My team" under it. "Waiting for you" (one row) and "Team today" start at different y (589 vs 598). Purchase-order sign-offs sit in a to-do list at the very bottom, not in "Waiting for you". |

Sign-in (`shots/shell/signin--none-desktop.jpg`, `signin--none-phone.jpg`): clean and on-token (22/15/13 px),
but it lists **19 people** in five groups as 96 px cards; the five demo personas fill the first screen and the
page then scrolls for about 1,500 px. No product statement, no company mark, the wordmark only.

## 2. Verified navigation facts (own Playwright runs, role hr unless stated)

### 2a. Palette (Ctrl+K, type, Enter) at 1440x900

| Query | First row (group, hint) | Landed hash | h1 | Right page? |
|---|---|---|---|---|
| trial balance | Trial balance (Answer, Reports) | `#/reports/trial` | Reports | **No.** Real page is `#/ledger/trial`, second row |
| vat return | VAT return (Answer) | `#/reports/vat` | Reports | **No.** Real: `#/taxreturns/vat` |
| stock valuation | Stock valuation (Answer) | `#/reports/valuation` | Reports | **No.** Real: `#/stock/valuation` |
| website insights | Website insights (Answer) | `#/reports/website` | Reports | **No.** Real: `#/insights/website` |
| bank reconciliation | Bank reconciliation statement (Answer) | `#/reports/recon` | Reports | **No.** Wrong target and dead link; `#/pay-run/recon` is row 2 |
| supplier bills | Supplier extras (Answer) | `#/reports/payables` | Reports | **No.** `#/payables/bills` is row 2 |
| low stock | Stock items (Answer) | `#/reports/items` | Reports | **No.** `#/stock/low` is row 2 |
| pipeline | Pipeline board (Jump to, People) | `#/people/recruiting/board` | Pipeline | **No** for a sales demo: recruiting board. "Sales pipeline" is row 2 |
| sales | Sales commission (Jump to, Pay) | `#/pay-run/commission` | Sales commission | **No.** Payroll commission; CRM and sales invoices below |
| purchase orders | Purchase orders (Jump to, Pay) | `#/purchase/orders` | Purchase orders | Yes |
| crm | CRM overview (Jump to, Pay) | `#/crm` | CRM and sales | Yes |
| journals | Journals (Jump to, Reports) | `#/ledger/journals` | Journals | Yes |
| settlements | Final settlements (Jump to, Pay) | `#/pay-run/settlements` | Final settlements | Yes |
| hiring budget | Cost and budget (Answer) | `#/reports/cost-budget` | Cost and budget | **No.** "Hiring budget" is row 2 |
| executive dashboard | HR dashboard (Answer) | `#/reports/dashboard-hr` | HR dashboard | **No** as hr (wrong dashboard, no hint why). As gm: Executive dashboard, correct |
| audit trail | Audit trail (Answer) | `#/reports/audit` | Audit trail | Yes |

**10 of 16 wrong; 7 of them land on the Reports home with no message.** Shots:
`shots/shell/palette-trial-balance--hr-desktop.jpg`, `palette-low-stock--hr-desktop.jpg`,
`palette-pipeline--hr-desktop.jpg`.

Why, in code:
1. `apps/web/src/shell/scope.ts` `GROUPS.all = ["answer","actions","people","go","recent"]`: the Answer
   group is always first, so Enter takes it.
2. `apps/web/src/shell/CommandPalette.tsx` lines 133 to 147: the answer is offered for any query of two or
   more words that `interpret()` matches, and its link is built as
   `` `#/reports/${asked.rest...}` `` and `navigate("reports", ...asked.rest)`.
3. `apps/web/src/reports/ask/useAsk.ts` `askContextOf`: targets are every area with
   `a.section === "reports"` (the *bar word*), keeping only `routeOf(a).rest`. The 48 finance pages and
   13 Insights pages are filed under the Reports word but live at `#/ledger/...`, `#/stock/...`,
   `#/taxreturns/...`, `#/insights/...`. Their route section is dropped, so `ledger/trial` becomes
   `reports/trial`, which no view answers.
4. `apps/web/src/reports/ask/interpret.ts` `score()`: a report "matches" when one word of over 3 letters
   from its label is in the query ("stock" matches Stock items for "low stock"; "supplier" matches Supplier
   extras; "budget" phrase matches Cost and budget for "hiring budget"), with no check that an exact page
   label exists.
5. `apps/web/src/shell/commands.ts` `score()`: only prefix points (4 label start, 3 word start, 2 contains);
   ties fall back to registry order. "pipeline": "Pipeline board" (4) beats "Sales pipeline" (3). "sales":
   six labels score 4 and "Sales commission" is merely registered first. Exact label equality has no bonus.

### 2b. Where Finance, Sales, Purchase and Stock sit

Rail for hr and gm: Home, Inbox, People, Operations, Pay, Reports, Setup. No Finance, Sales, Purchase or
Stock entry (confirmed in `nav.json`). Counts of pages per rail word for hr: People 139, Operations 68, Pay 80,
Reports 115, Setup 92, plus Requests 1 and Me 25 off the rail = **520**.

| Module (route) | Rail word | Group (strip) | Pages |
|---|---|---|---|
| Ledger `#/ledger/*` (journals, chart, trial, matrix, periods, export, bank feeds) | Reports | Finance links | 7 |
| Books `#/books/*`, Budgets, Assets, E-invoicing, Accountant, Tax returns | Reports | Finance links | 19 |
| Sales invoicing `#/sales/*` (customers, quotes, invoices, receipts, aged) | Reports | Finance links | 5 |
| Stock `#/stock/*` | Reports | Finance links | 11 |
| CRM `#/crm/*` | Pay | Sales | 9 |
| Point of sale `#/pos/*` | Pay | Point of sale | 7 |
| Purchasing `#/purchase/*` | Pay | This month (with Pay run, Sign-off, Salary file) | 7 |
| Payables `#/payables/*` | Pay | This month | 4 |
| Insights `#/insights/*` | Reports | Insights | 13 |
| Contracts `#/contracts/*`, Project billing | Operations | Contracts, Project billing | 6 |

"Reports > Finance links" holds 48 pages; "Pay > This month" holds 31. Customer quotes exist twice
(`#/sales/quotes` under Reports, `#/crm/quotes` under Pay).

### 2c. Tab strips (group strip = `nav[data-vt="tabs"] ul`, `shell/GroupTabs.module.css .tabs`)

| Route | Tabs | scrollWidth / clientWidth 1440 | 1280 | 390 | Fully visible 1440/1280/390 | Affordance | Current tab on screen? |
|---|---|---|---|---|---|---|---|
| `#/ledger/journals` | 48 | 5691 / 1160 | 5691 / 1024 | 5691 / 382 | 9 / 8 / 3 | none | **No**: tab 26, left edge x = 3297, scrollLeft 0 |
| `#/stock/items` | 48 | 5691 / 1160 | 5691 / 1024 | 5691 / 382 | 9 / 8 / 3 | none | No |
| `#/purchase/orders` | 31 | 3486 / 1160 | 3486 / 1024 | 3486 / 382 | 12 / 10 / 4 | none | **No**: tab 26, x = 3023 |
| `#/reports/variance` | 15 | 1905 / 1160 | 1905 / 1024 | 1905 / 382 | 9 / 8 / 3 | none | Yes (tab 6) |
| `#/people` | 12 | 1300 / 1160 | 1300 / 1024 | 1300 / 382 | 10 / 9 / 4 | none | Yes (first) |
| `#/crm` | 9 | 1049 / 1049 (fits) | 1049 / 1024 | 1049 / 382 | 9 / 8 / 3 | none | Yes (first) |
| `#/pay-run/pay` | no strip (own stepper, breadcrumb "Pay / Pay run /") | | | | | | |

"None" is measured: `mask-image: none`, no `::after` gradient on the list or its parent, zero buttons inside
the nav, `scrollbar-width: none`. The only hint is a label cut mid-word at the edge ("Asset reg", "Branch p").
`GroupTabs.tsx` never calls `scrollIntoView`; the `FOLDS` "More" fold applies to the Me section only.

Stacked rows above the content (y = 89 to 280 on desktop):
- `#/crm/pipeline` (`shots/shell/doctabs-two--hr-desktop.jpg`): **four** rows of switches: document tabs
  ("Today | Pipeline x | +"), group strip (9 text pills, 32 px), module pill row (10 outlined pills, 44 px:
  Overview, Leads, Contacts, Companies, Pipeline ...), then Board / List pills. Rows 2 and 3 are the **same
  nine destinations with different labels and a different style** ("Sales pipeline" vs "Pipeline",
  "Quotation follow-ups" vs "Follow-ups").
- `#/purchase/orders` (`shots/shell/strip-purchase-orders--hr-laptop.jpg`): document tab, group strip showing
  *payroll* tabs ("Pay run, Sign-off, Salary file, Past runs ...") with no current pill visible, then the
  module's own 9-pill row.
- `#/people`: document tab, group strip, list filter tabs (All 31 / Needs action 7 ...), record tabs
  (Overview / Pay / Time / Documents): four tab idioms on one screen, three different styles.

## 3. Findings

Severity A = embarrasses in a demo or breaks use; B = clearly lowers perceived quality; C = polish.
Role hr unless stated. Paths are under `docs/ux-review/shots/shell/`.

| id | sev | effort | route | role | viewport | screenshot | what is wrong | exact fix | file |
|---|---|---|---|---|---|---|---|---|---|
| SH-01 | A | S | palette | hr, gm | all | `palette-trial-balance--hr-desktop.jpg` | Answer row link drops the route section: 7 of 16 demo queries land on Reports home (table 2a) | Carry the full route in `ReportTarget` (`section` + `rest`) and build `href`/`run` from it; see section 4.2 step 1 | `apps/web/src/reports/ask/useAsk.ts`, `reports/ask/interpret.ts`, `shell/CommandPalette.tsx` |
| SH-02 | A | S | palette | hr, gm | all | `palette-low-stock--hr-desktop.jpg` | Answer group outranks an exact page-name match; "low stock" opens Stock items, "supplier bills" opens Supplier extras, "hiring budget" opens Cost and budget | Rank order and exact-match rule in section 4.2 steps 2 to 4 | `apps/web/src/shell/scope.ts`, `shell/CommandPalette.tsx`, `shell/commands.ts` |
| SH-03 | A | S | palette | hr | all | `palette-pipeline--hr-desktop.jpg` | "pipeline" opens the recruiting board, "sales" opens Sales commission; hint says only "People"/"Pay", so two identical-looking rows cannot be told apart | Section 4.2 steps 3 and 5: exact/whole-label bonus, module-aware tie-break, hint = "Sales > CRM" (word > group) | `apps/web/src/shell/commands.ts`, `shell/CommandPalette.tsx` (hint), `crm/areas.ts` keywords |
| SH-04 | A | M | rail | hr, gm | desktop, laptop | `home--hr-desktop.jpg`, `allpages-reports--hr-desktop.jpg` | No Finance, Sales, Purchasing or Stock in the rail; 48 finance pages under "Reports > Finance links", CRM and purchasing under "Pay" (table 2b). A finance buyer cannot find the ledger by looking | Section 4.1 | `apps/web/src/nav/registry.ts`, `nav/rail.ts`, `nav/groups.ts`, `nav/types.ts`, module `areas.ts` files |
| SH-05 | A | S | `#/ledger/journals`, `#/stock/*`, `#/purchase/*` | hr | all | `strip-ledger-journals--hr-desktop.jpg`, `strip-purchase-orders--hr-laptop.jpg` | Current tab is off-screen (x = 3297 of 1440; scrollLeft 0). The strip shows unrelated payroll tabs with no pill, so the page looks unplaced | In `Tabs`, after mount and on route change: `row.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" })` (instant, no smooth). Then replace the strip per 4.1 | `apps/web/src/shell/GroupTabs.tsx` |
| SH-06 | A | M | `#/ledger/journals`, `#/stock/items`, `#/purchase/orders`, `#/reports/variance` | hr | all | `strip-ledger-journals--hr-desktop.jpg`, `strip-ledger-journals--hr-phone.jpg` | 48, 48, 31 and 15 tabs in one sideways strip (5691 px at any width; 3 visible on phone), hidden scrollbar, no fade, no arrows | Cap at 7 visible + "More" menu for every section (set `FOLDS` to all, `SHOWN = 7`), add edge fade `mask-image: linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 24px), transparent)` only when scrollable. Real fix: groups of at most 9 (4.1) | `apps/web/src/shell/GroupTabs.tsx`, `shell/GroupTabs.module.css` |
| SH-07 | A | M | `#/crm`, `#/crm/pipeline`, `#/purchase/orders` | hr | all | `doctabs-two--hr-desktop.jpg`, `strip-crm--hr-desktop.jpg`, `strip-crm--hr-phone.jpg` | Two rows of the same module navigation: group strip (9 text pills, 32 px, 13 px) and the module's own pill row (10 outlined pills, 44 px), different labels for the same pages; on phone the pill row wraps to 4 lines (190 px) under a scrolling strip | One of the two must go. Keep the shell's group strip, delete the module pill rows in CRM and Purchasing (their `._tabs_` lists), or hide GroupTabs for sections that own a tab row (extend `OWN_STEPS` to `^(crm|purchase|pos)(\/|$)`) until 4.1 lands | `apps/web/src/shell/GroupTabs.tsx` (`OWN_STEPS`), `apps/web/src/crm/*`, `apps/web/src/purchase/*` |
| SH-08 | A | S | every page | hr, gm, manager, it | phone | `home--gm-phone.jpg`, `home--hr-phone.jpg`, `strip-crm--hr-phone.jpg`, `home-ar--hr-phone.jpg` | A black full-width "Log arrival" bar (45 px, fixed at y = 734) sits above the tab bar on every page for the General manager, HR manager and IT manager, but not for the employee, who is the one who logs attendance. Page text shows through the 4 px gap between it and the tab bar. It stays English in Arabic | Show it only on Home and on the attendance page, only for seats with a shift today, dismissible; give the bar `inset-block-end` equal to the tab bar height with no gap and an opaque background; translate the label | `apps/web/src/clock/Bars.tsx`, `apps/web/src/clock/clock.module.css` (`.phone`), `apps/web/src/clock/useClock.tsx` |
| SH-09 | B | S | rail | hr | desktop | `menu-display--hr-desktop.jpg` vs `home--hr-desktop.jpg` | Rail count for Pay reads 3 on a fresh load and 7 after any CRM page has been opened (measured: stays 3 for 4.5 s, 7 after visiting `#/crm`): the number depends on which lazy modules have loaded | Either count only eagerly known areas, or load area counts for the rail up front; a count must not change because a page was visited | `apps/web/src/nav/rail.ts` `railCount`, lazy `areas()` in `crm/module.ts` and peers |
| SH-10 | B | S | `#/` | hr | desktop | `home--hr-desktop.jpg`, `home--gm-desktop.jpg` | Inbox shows no count for HR while the page title says "4 waiting for you"; for the GM Inbox shows 4. People 29, Operations 7, Reports 7, Setup 3 are unexplained numbers on five of seven rows: the rail reads like an unread-mail list | Inbox count = the same number as the Home title for every deciding seat. Other words: show a count only when it stops pay (one dot, not a number), keep numbers for Inbox only | `apps/web/src/nav/rail.ts` `railCount` |
| SH-11 | B | S | `#/` | gm | desktop, laptop | `home--gm-desktop.jpg`, `home--gm-laptop.jpg` | Primary action is a disabled dashed ghost button plus 4 lines of 13 px grey text; pushes the fact line and "Why this number" down 160 px compared with HR | Replace with a filled secondary button "See what blocks sign-off" (links to Fix) and one line: "Waits for 2 bank details. Fatima is on it since 09:30." Keep the hero heights identical to HR | Home hero component (`apps/web/src/home/`, the run approval block) |
| SH-12 | B | M | `#/` | manager, employee, it | desktop | `home--manager-desktop.jpg`, `home--employee-desktop.jpg`, `home--it-desktop.jpg` | Three home designs. HR/GM: crumb + 28 px "Today" + status, h1 at y = 207. Others: no crumb, a 22 px sentence as h1 at y = 183, and the document tab is titled with the whole sentence ("Your October pay arrives on 3...") | One page head for all five: crumb "Home /", h1 "Today" 28/500, the sentence as the 22 px lead under it (as HR has). Tab title "Today" for every role | `apps/web/src/home/*` role homes, `shell/tabs/titles.ts` |
| SH-13 | B | M | `#/` | manager | desktop | `home--manager-desktop.jpg` | White 12 px-radius cards with 3 status glyph styles, 240 px tall with 80 px of dead space each; nowhere else on a Home | Use the HR tile row (top rule 2 px ink, label 13 px muted, figure 28 px, one line 13 px, no box) and the one status mark used elsewhere (6 px dot + word) | manager home cards under `apps/web/src/home/` |
| SH-14 | B | S | `#/` | employee | desktop | `home-full--employee-desktop.jpg` | 2,629 px page; "Everyday jobs" grid repeats Payslip, Request leave and Log attendance that are already buttons above/below; "Demo controls" text visible inside the attendance card; 9 full-width request rows with status at the far right edge, 860 px from its label | Drop the duplicate tiles (keep Letters, Documents, Ask), cap requests at 4 + "All requests", constrain lists to 720 px, move demo controls to the "i" helper | employee home under `apps/web/src/home/` |
| SH-15 | B | S | all | all | desktop, laptop | `home--gm-laptop.jpg` | Fixed chrome before any content: ribbon 32 + bar 56 + document-tab bar 46 = 134 px, then crumb and title; first figure at y = 400 of 720 on a laptop. With a group strip, content starts at y = 183 to 202 | Fold the demo ribbon into a 13 px chip beside the wordmark (saves 32 px); show the document-tab bar only when 2 or more tabs are open (saves 46 px on first impression) | `apps/web/src/shell/TopBar.tsx` `Ribbon`, `shell/tabs/TabStrip.tsx` |
| SH-16 | B | S | top bar | all | desktop, laptop | `home--hr-desktop.jpg` (metrics `tools/metrics/shell-hr-desktop.json`) | Every top-bar control is 34 px high (bell, messages, language, display, Hide amounts, person) against the 44 px rule; rail foot buttons 40 px; rail "All pages in ..." buttons 32 px; group tabs 32 px; search field 40 px. 45 targets under 44 px on HR Home at desktop | `.iconBtn`, `.langBtn`, person button: `block-size: 44px; min-inline-size: 44px` (bar is 56 px, it fits); rail `.footBtn` 44 px; `.tab` `min-block-size: 44px` with 32 px visual pill via padding | `apps/web/src/shell/TopBar.module.css` (lines 123, 223), `shell/Rail.module.css` (139, 187), `shell/GroupTabs.module.css` |
| SH-17 | B | S | "More" | hr | phone | `more--hr-phone.jpg` | "More" opens the Operations index: 68 rows, 4,317 px of scroll, section pills cut at "Reports" (579 px in 358 px, no fade); Setup, Requests and Me are off-screen. `phoneMore()` (ten favourite rows) exists but is not what opens | Open the short More page (the ten `PHONE_MORE` rows + the section list as 44 px rows with page counts), then drill in; collapse groups by default on phone | `apps/web/src/shell/TopBar.tsx` `PhoneTabs`, `nav/phone.ts`, `nav/IndexSheet.tsx` |
| SH-18 | B | S | "All pages" | hr | desktop | `allpages-reports--hr-desktop.jpg` | The index is the only complete map and it is a flat list: Reports has 115 rows in 6 columns of up to 48; no page descriptions, no module grouping inside "Finance links"; the header spends a line on keycaps | After 4.1 each group has 9 rows at most; until then split "Finance links" by module with 12 px sub-labels (Ledger, Books, Assets, Stock, Sales, Tax) | `apps/web/src/nav/IndexSheet.tsx`, `nav/indexModel.ts` |
| SH-19 | B | S | rail | all | desktop | `home--hr-desktop.jpg` | The word "Operations" opens `#/time-off` (leave) and holds leave, attendance, rosters, OKRs, fleet, contracts; "Pay" opens the pay run but holds CRM and purchasing; "Setup" uses the same file icon family as documents | Rename per 4.1 ("Time" stays Time); icon for Setup = gear | `apps/web/src/i18n/en/shell.ts` (`navTime`), `nav/registry.ts` `WORD_ICON` |
| SH-20 | B | S | `#/` | hr | phone | `home--hr-phone.jpg` | Hero order flips on phone: the figure card comes first and the sentence that explains it ("2 bank details are missing") comes after, below the fold; the fact line breaks into three pieces at different baselines ("Net pay to 31 people" / dot / "pays on 30 Oct" / "in 3 days" lower) | Keep sentence, then figure, then button; make the fact line `display: block` text with inline separators instead of wrapping flex items | HR home hero CSS under `apps/web/src/home/` |
| SH-21 | B | S | all | all | all | `home--manager-desktop.jpg`, `home--gm-desktop.jpg`, `home-ar--hr-phone.jpg` | The floating round "i" button (44 px, fixed bottom corner) covers content: "No record" status in the manager's Team today, "Step 2 of 5" on GM Home, list rows on phone | Move it into the top bar next to the display menu, or reserve a 64 px bottom inset for it | helper button component (fixed, search for its `aria-label` under `apps/web/src/shell` / `ux`) |
| SH-22 | C | S | person menu | hr | desktop, phone | `menu-person--hr-desktop.jpg`, `menu-person--hr-phone.jpg` | "HR manager · HR manager" printed twice; item heights 36/39/44/54 px in one menu; 15 persona rows make the menu scroll with a half-cut row at the bottom; on phone "Notifications, 13 unread" wraps and is followed by a "13" badge; phone offers only "Switch to dark theme" (no Sunlit/OLED) | Print job title once; all rows 44 px; move the 10 "switch to a seat" rows behind "More seats"; label "Notifications" + badge; reuse the 4-theme segmented control | `apps/web/src/shell/RoleMenu.tsx`, `shell/PersonMenu.module.css` |
| SH-23 | C | S | `#/` | hr | desktop | `home-hidden--hr-desktop.jpg` | Hide amounts works (no raw figure left in the page text) but the hero changes width: the button jumps 33 px to the right, the six mask dots are 12 px grey discs unlike the small dots everywhere else, and the trend line is flattened to a straight line, which reads as "no change" | Fix the hero figure's width (`min-inline-size` in `ch`), use the same mask glyph size scaled to 56 px, and hide the line rather than flatten it | `apps/web/src/ui/Money.tsx`, `ui/mask.ts`, home trend chart |
| SH-24 | C | S | `#/` | hr | desktop | `home-full--hr-desktop.jpg` | "Fix 8 / All 8" over 4 rows; "Waiting for a decision 4" with link "All 13 priorities": three different totals in one row of columns | Header count = rows shown ("4 of 8"); link text "All 8 to fix", "All 4 decisions" | HR home priorities block under `apps/web/src/home/` |
| SH-25 | C | S | `#/people` | hr | phone | `strip-people--hr-phone.jpg`, `people-ar--hr-phone.jpg` | Every list row shows "Open" and an Enter keycap on a touch screen; "Needs attention" overlaps the grade chip on the Ayesha Siddiqui row | Hide the keycap and "Open" under `(pointer: coarse)`; let status wrap under the name | People list row CSS (`_views_ie3vz_` module, `apps/web/src/people/`) |
| SH-26 | C | S | `#/` | hr | desktop, phone | `home-ar--hr-desktop.jpg`, `home-ar--hr-phone.jpg` | RTL: layout mirrors correctly (rail right, stepper and progress bar right-to-left, no overflow). Defects: the keycap reads "K⌘"; the two chart value tags lose their white chip and sit greyed on the line; the trend runs right-to-left (June at the right), unusual for a money time series; movers' reasons and the phone "Log arrival" bar stay in English | `kbd { direction: ltr; unicode-bidi: isolate }`; position chart tags with logical insets; keep the chart `dir="ltr"` | `apps/web/src/shell/TopBar.module.css` `.kbd`, home trend chart CSS |
| SH-27 | C | S | sign-in | none | desktop, phone | `signin--none-desktop.jpg`, `signin--none-phone.jpg` | 19 persona cards (96 px each) in five groups; no statement of what the product is; card chips ("Grade 8", "Employee") are noise to a buyer | Show the five demo-story people as cards, the other 14 behind "Other seats (14)"; one 15 px line under the title saying what the product does | `apps/web/src/shell/SignIn.tsx` |
| SH-28 | C | S | harness | n/a | n/a | n/a | Review harness `--theme` writes localStorage `theme`; the app reads `prefs` = `{"lang","theme"}` (`lib/prefs.ts`). On desktop the default is "light", so `--theme dark|sunlit|oled` shots from `shoot.mjs` at desktop/laptop are **light theme**. My theme shots use the right key | Other reviewers' desktop theme shots need re-taking with `localStorage.prefs` | `docs/ux-review/tools/shoot.mjs` |

## 4. Proposed navigation fix (the deliverable)

### 4.1 Information architecture to ship

Principle: a rail word is a department a buyer would name. A word opens a **second-level panel** (grouped
menu), never a strip of more than seven tabs.

**Rail, at most 8 entries + Setup pinned at the foot.** `RAIL_MAX` goes from 7 to 9 for hr/gm only.

| Seat | Rail entries (in order) |
|---|---|
| hr | Home, Inbox, People, Time, Pay, Finance, Sales, Supply, Reports; foot: Setup, All pages, Fold |
| gm | Home, Inbox, People, Time, Pay, Finance, Sales, Supply, Reports; foot: Setup |
| it | Home, Inbox, People, Time, Reports; foot: Setup (unchanged, 6) |
| manager | Home, Requests, Time, Pay, Me (5; Requests moves up beside Home, it is their inbox) |
| employee | Home, Pay, Time, Requests, Me (5, unchanged) |
| Finance officer / accountant seats (grants) | Home, Inbox, Finance, Supply, Reports; foot: Setup |

Phone bottom bar stays five slots: Home, Inbox, People, Pay, More; More opens the short More page (SH-17)
listing Finance, Sales, Supply, Time, Reports, Setup as rows.

**New words and what moves** (`SectionId` gains `"finance" | "sales" | "supply"`):

| Word | Groups (each at most 9 pages; these are the tabs) | Comes from |
|---|---|---|
| Finance | Ledger (Journals, Chart of accounts, Trial balance, Posting matrix, Periods and close, Journal export, Bank feeds) · Close and statements (Statements, Month-end close, Recurring journals, Books integrity, Accountant workspace) · Payables (Suppliers, Supplier bills, Supplier payments, Statement check, Supplier extras, Invoice import) · Receivables (Customers, Sales invoices, Customer receipts, Aged receivables) · Tax and e-invoicing (VAT return, Corporate tax, E-invoicing readiness, Invoice checks, Invoice export) · Assets (4) · Budgets (3 + Cost and budget) | Reports > Finance links; Pay > This month (payables) |
| Sales | CRM (Overview, Leads, Contacts and companies, Pipeline, Activities, Quotations, Renewals, Follow-ups, Sales reports) · Point of sale (7) · Contracts (4) | Pay > Sales, Pay > Point of sale, Operations > Contracts |
| Supply | Purchasing (Requisitions, Supplier quotes, Purchase orders, Goods received, Bills to match, Commitments, Supplier performance) · Stock (Items, Movements, Low stock, Valuation, Locations, Transfers, Reservations) · Stock counts (Counts, Receipts, By location, Count variances) | Pay > This month; Reports > Finance links |
| Pay | This month drops to the run itself (Pay run, Sign-off, Salary file, Past runs, Off-cycle, Checks before pay, Bank reconciliation, Bonus runs) + existing Changes, Owed and leaving, Pay controls | 31 becomes 8 |
| Reports | Pay reports, People and dashboards, Analysis and trail, Insights (website/social), Process and rules. "Finance links" is deleted | 115 becomes 67 |
| Time | The word "Operations" is renamed "Time" (it opens leave and holds leave, attendance, rosters, overtime) | label only |

Duplicate "Quotes" (`#/sales/quotes`) and "Quotations" (`#/crm/quotes`): keep one entry under Sales > CRM,
the other reachable from the invoice flow only.

**What happens to the tab strips**
1. Clicking a rail word opens a **panel** (the existing `SectionPanel`/index layout, docked 280 px beside the
   rail, not a modal): group names as 12 px labels, pages as 36 px rows, current page marked. This replaces
   "click a word, land on its first page, hunt in a strip". Pinned and recent stay at the top of the panel.
2. The group strip stays, but only ever shows the pages of **one group of at most 9**: with the groups above
   nothing exceeds 9. Hard rule in code: 7 tabs then a "More" menu for every section (`FOLDS` removed,
   `SHOWN = 7`), current tab always among the seven, `scrollIntoView` on mount, edge fade when scrollable.
3. A module that has its own pill row (CRM, Purchasing, POS) loses it: the shell strip is the one tab row.
   In-page view switches (Board / List, All / Needs action) become a segmented control at the right of the
   toolbar, visually distinct from navigation.
4. A breadcrumb line returns on every page with a strip: "Finance / Ledger" (13 px muted, above the h1),
   so the page is placed even when the strip is scrolled.
5. Document tabs ("Today +") appear only when a second tab exists.

**Files**
- `apps/web/src/nav/types.ts`: extend `SectionId`.
- `apps/web/src/nav/registry.ts`: `BAR` (hr, gm add `finance`, `sales`, `supply`; `setup` last), `WORD`,
  `WORD_ICON` (finance: `wallet`-family ledger icon, sales: `chart`, supply: box), `WORD_ORDER`, `UNLISTED`.
- `apps/web/src/nav/rail.ts`: `RAIL_MAX = 9`; render `setup` in the rail foot (flag on the entry) so the main
  list is at most 9; `phoneSlots` unchanged.
- `apps/web/src/nav/groups.ts`: add the Finance, Sales and Supply groups above; delete
  `g("reports","finance",...)`, `g("pay","sales",...)`, `g("pay","pos",...)`.
- Module area files, change `section`/`group` only (routes do not change, so no link breaks):
  `ledger/areas.ts`, `bankfeed/areas.ts`, `gexport/areas.ts`, `books/*/areas.ts`, `accountant/areas.ts`,
  `assets/areas.ts`, `budgets/areas.ts`, `einvoice/areas.ts`, `books/einvoice/areas.ts`,
  `taxreturns/areas.ts`, `sales/areas.ts`, `payables/areas.ts`, `books/payx/areas.ts` (to Finance);
  `crm/areas.ts`, `pos/areas.ts`, contracts areas (to Sales); `purchase/areas.ts`, `stock/areas.ts`
  (to Supply).
- `apps/web/src/i18n/en/shell.ts` and `ar/shell.ts`: `navFinance`, `navSales`, `navSupply`; `navTime: "Time"`.
- `apps/web/src/shell/GroupTabs.tsx` + `.module.css`: fold for all sections, scroll-into-view, fade.
- `apps/web/src/shell/Rail.tsx`: word click opens the docked panel (reuse `SectionPanel.tsx`).
- `apps/web/src/nav/phone.ts`: `PHONE_MORE` gains the three words as rows.
- `apps/web/src/reports/ask/useAsk.ts`: no longer needs finance pages (they leave the Reports word), which
  removes the cause of SH-01 for them, but fix the link anyway (4.2).
- `apps/web/src/nav/kernel.expect.ts` and nav tests will need their expected lists updated.

### 4.2 Palette ranking change

Why the answer wins today: `scope.ts` puts `answer` first for scope "all"; `CommandPalette.tsx` offers an
answer for any 2-word query that `interpret()` scores above 0; `interpret.score()` accepts one shared word.

Change, in order of value:
1. **Correct link** (`reports/ask/interpret.ts`, `useAsk.ts`, `CommandPalette.tsx`): `ReportTarget` gets
   `section: string`; `askContextOf` stores `routeOf(a).section`; the palette builds
   `hrefOf(asked.section, ...asked.rest)` and `navigate(asked.section, ...asked.rest)`. Month and department
   filters append to `rest` only when `section === "reports"`.
2. **Exact page beats answer** (`CommandPalette.tsx`): compute `const exact = byGroup.go.find(c =>
   norm(c.label) === norm(text) || norm(shortLabel) === norm(text))`. If `exact` exists, do not build the
   answer row at all when its target is the same area, and otherwise order groups
   `["go", "answer", "actions", "people", "recent"]`. Pass a flag into `groupsFor(scope, text, offers,
   exactPage)` in `scope.ts`.
3. **Answer only when it is an answer** (`CommandPalette.tsx`): show the Answer group first only when the
   query carries a filter (`asked.filterText !== ""`), starts with "?", or matched a multi-word phrase from
   `PHRASES`; a bare label-word match goes **below** "Jump to". In `interpret.score()` require every
   non-stop word of the query to be in the label or a phrase (so "low stock" no longer matches "Stock items",
   "supplier bills" no longer matches "Supplier extras").
4. **Scoring** (`commands.ts` `score()`): add `+10` when the normalised label equals the query, `+6` when
   the label starts with the whole query, `+1` per query word found in `keywords`; keep 4/3/2 per word.
   Sort the whole `go` group by score, then by an explicit `rank` on the area (default 0) instead of
   registry order.
5. **Disambiguation** (`CommandPalette.tsx` `areas` mapping): `hint` becomes `"${word} > ${group}"`
   ("Sales > CRM", "People > Hiring"), and add keywords in `crm/areas.ts` ("pipeline deals opportunities
   sales") so one-word "pipeline"/"sales" queries tie-break by `rank` to the CRM page (give `crm.pipeline`
   and `crm.overview` `rank: 1`; the recruiting board keeps its label "Candidates" as the short name it
   already has in `nav/short.ts`).
6. Add a unit test table with the 16 queries above and the expected first href
   (`apps/web/src/shell/commands.test.ts` or beside `scope.ts`).

## 5. Themes, contrast, Arabic

- Theme storage: `localStorage.prefs` JSON (`apps/web/src/lib/prefs.ts`), applied as `<html data-theme>`;
  default "light" on wide screens, "system" under 760 px. See SH-28 for the harness key mismatch.
- Dark "Ink" (`home--hr-desktop-dark.jpg`, `people--hr-desktop-dark.jpg`): bg #0b0b0c, text #ecedee,
  surface #1c1c1e, muted #a2a7ae. Holds up well; primary buttons invert to near-white. The chart tags and
  points appear only after the draw-in animation (missing in a shot taken 0.6 s after load, present at 3 s):
  the entrance is slow enough to be caught half-drawn.
- OLED (`home--hr-desktop-oled.jpg`): pure black, white text; the unpaid part of the progress bar
  (#2a2a2a on #000) nearly disappears. Otherwise same as Ink.
- Sunlit (`home--hr-desktop-sunlit.jpg`, `people--hr-desktop-sunlit.jpg`): white, pure black text, 2 px
  rules and 2 px input borders, chart tags lose their chip. High contrast as intended; the heavier hairlines
  between list rows make the People list look like a spreadsheet.
- None of the four themes shows the "one warm accent" on these screens: the accent token is ink
  (`--color-accent` #f4f6f8 dark, #000 sunlit, #fff oled). Status colours (amber dot, green "Up to date",
  red "Declined") are the only colour. Consistent, but the product claim of a warm accent is not visible in
  the shell.
- axe-core `color-contrast` (role hr, 1440x900): **0 violations** on `#/`, `#/people`, `#/crm`,
  `#/ledger/journals` in both light and dark. Incomplete (axe could not decide, mostly text over
  pseudo-element or layered backgrounds): Home 3, People 141, CRM 9, Journals 48 in each theme. No worst
  offenders to list; the 141 on People deserve a manual look (avatar initials and grade chips).
- Hide amounts on Home: masks every figure including the chart and movers (no raw amount left in the page
  text); layout shift and flattened chart noted in SH-23.
- Arabic (`home-ar--hr-desktop.jpg`, `people-ar--hr-desktop.jpg`, `home-ar--hr-phone.jpg`,
  `people-ar--hr-phone.jpg`): `dir=rtl`, rail on the right, no horizontal overflow at 1440 or 390, tab
  strips, stepper, progress bar and list/detail split all mirror correctly; figures stay LTR. Defects in
  SH-26 and SH-08.

## 6. Design-system notes (computed, light theme)

- Top bar: ribbon 32 px (12 px text) + bar 56 px; wordmark 184x26; search field 640x40, radius 8, 15 px
  placeholder, kbd 12 px; icon buttons 34x34; person button 34 px high (26 px avatar, 12 px "Signed in as",
  15 px/500 name). Phone: all header buttons 44x44, header 89 px sticky.
- Rail: 216 px (64 folded), padding 12/8/8, rows 44 px, gap 4, radius 8, 15 px/500, icon 20; current row =
  ink fill, white text; counts 13 px right-aligned; foot buttons 40 px; per-row index button 32x32.
- Document-tab bar: 46 px, tab 13 px/500 with 2 px ink underline, "+" 32x32.
- Group strip: `ul` gap 4, tabs 32 px high (44 on coarse pointers), padding-inline 12, pill radius 999,
  13 px/500 muted; current = `--color-button-secondary` fill. Module pill rows (CRM, Purchasing): 44 px
  outlined pills, 13 px, current = ink fill. Record tabs (People detail): 15 px with underline. Three tab
  styles in the product.
- Page head: HR/GM Home crumb 13 px at y = 186, h1 28 px/500 at y = 207, status mark 13 px beside it;
  other homes h1 22 px/500 at y = 183, no crumb; module pages h1 28 px at y = 183 (CRM, Purchasing, Stock),
  199 (Journals, Variance) or 202 (People): three different title baselines under the same strip. Content
  left edge 260 (1440) / 248 (1280) / 16 (390); content width 1136 / 1000.
- Buttons: primary ink fill, 44 px (hero 52 px), radius 8, 15 px/500, padding-inline 16 (hero 24);
  secondary 1 px border, same metrics; link buttons underlined 15 px.
- Cards: HR/GM Home sections are unboxed with a 2 px ink top rule; inner tiles radius 12, padding 16/24.
  Manager cards radius 12, white, 1 px border, padding 16/24. Employee attendance card radius 8, padding 16.
  IT tiles: no radius, top rule. Phone hero card radius 20.
- Type: only 12/13/15/17/22/28/56 px found on all five homes at all three viewports (no off-token size).
  On phone `--text-md` becomes 17 px.
- Status marks: 6 px coloured dot + 13 px word (IT, to-do lists), ring/diamond/tick glyphs (manager cards),
  coloured text only ("Declined" in red on the employee Home), check + green text ("Up to date" on Journals).
- Palette: 860 px wide, field 54 px (17 px text), rows 40 px (15 px label, 13 px hint), group labels 13 px,
  preview pane 380 px with "Open" (ink) and "In a new tab" buttons, legend row 13 px.
- Index sheet ("All pages"): full-screen sheet, title 28 px, section pills 40 px (current ink fill), groups in
  3 columns of 272 px with 2 px top rule, rows 45 px, 15 px; side column Pinned / Recent / Saved views.

## 7. Demo-path quick wins (under an hour each)

1. SH-01: carry the route section in the palette answer link (3 files, about 10 lines).
2. SH-02 (minimal form): in `scope.ts` change `all` to `["actions","go","answer","people","recent"]` when
   the first `go` row's label equals the query; otherwise leave as is.
3. SH-05: `scrollIntoView({ inline: "center", block: "nearest" })` for the current group tab.
4. SH-06 (minimal form): `FOLDS` for every section with `SHOWN = 7`, plus the edge fade.
5. SH-07 (minimal form): extend `OWN_STEPS` so CRM, Purchasing and POS pages hide the shell strip while
   their own pill row exists.
6. SH-08: restrict the phone "Log arrival" bar to Home and attendance and to seats with a shift.
7. SH-10: Inbox count equals the Home "waiting for you" number for HR.
8. SH-11: replace the GM's disabled dashed button with a working secondary button and one line.
9. SH-12 (minimal form): tab title "Today" for manager, employee and IT homes.
10. SH-16: top-bar controls to 44 px.
11. SH-22: remove the duplicated job title in the person menu.
12. SH-26: isolate the keycap direction in RTL.
