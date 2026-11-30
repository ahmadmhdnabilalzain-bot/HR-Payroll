# MubinFlow UX review, 30 November 2026

Reviewer: Fable UX review session. Branch reviewed:
`claude/integration-wave8` at `8ccd24f7`. Review only: no product code
was changed. Everything here is on branch `claude/ux-review-fable`.

## How this was done

- The app was built (`pnpm --filter @payroll/web build`) and served with
  `vite preview`, then driven with Playwright (Chromium) as HR manager,
  General manager, team manager, employee and IT manager, at 1440x900,
  1280x720 and 390x844.
- A measuring harness (`docs/ux-review/tools/shoot.mjs`) visited **all
  543 routes** of the HR seat at desktop and phone and recorded, per
  page: every computed font size, page overflow, sideways scrollers, tap
  targets under 44 px, the title's size and position, table header and
  cell styles, button shapes, card radii and paddings, and empty-state
  wording. Summaries: `tools/metrics/summary-hr-desktop.txt` and
  `summary-hr-phone.txt`.
- Eight reviewers worked in parallel, one per area: shell and
  navigation; HR and Payroll; Finance and Bookkeeping; CRM, Sales,
  Contracts and point of sale; Purchase, Inventory and Setup; Hiring and
  Talent; Insights and Reports; motion. Each walked its story of
  `docs/sales/01-demo-script-20min.md` click by click, looked at its own
  screenshots, and traced causes into the source. Their full notes,
  with computed values, are in `docs/ux-review/findings/*.md`.
- 398 screenshots (26 MB) are in `docs/ux-review/shots/<area>/`.
- A static audit of the 260 CSS files counted the card, table, button
  and empty-state variants.

Limits, stated plainly:

- Frame timings come from headless Chromium with software rendering.
  Durations, layout shifts and "is it visible" states are exact; frame
  smoothness on a real graphics card was not measured.
- The opening film could only be forced under software rendering, so
  its smoothness is not judged.
- Arabic was judged for layout only, not wording.
- Contrast: axe-core found 0 failures on four pages in light and dark,
  but left 201 nodes undecided (141 of them on People); those were not
  checked by hand.
- The harness's `--theme` flag wrote the wrong storage key during the
  run (fixed afterwards). Theme judgements come only from the shell
  reviewer's own shots, which used the right key.
- Helpdesk: there is no separate helpdesk module. The HR help desk
  inside People requests and `#/me/help` was reviewed with HR and
  Payroll.
- A few fixes name shared components that the reviewer confirmed exist
  but did not open to prove they fit; they are marked in the area files.

## Verdict

The HR Home is the standard: one sentence, one 56 px figure, one black
button, a trend with its three causes. An owner understands the month
in three seconds. The explain panel, the sign-off stamp and the pay-run
story around it are the same quality. If the whole product looked like
that screen it would stand beside the best enterprise software.

It does not. **One click away from Home it becomes a different, rougher
product, and then several different products.** The type scale and the
colours are disciplined almost everywhere (10 of 543 routes use a size
outside the tokens; no hard-coded colour outside the theme; no page
overflows sideways at 390 px). What is missing is everything above the
tokens: there is no shared card, table, page frame, tab row, status
mark or empty state, so every build session made its own. The source
holds 53 `.card` rules, 84 table-header rules and 28 empty-state rules;
the screens show 20 table-header styles, 16 button shapes, 4 title
heights and at least 5 tab styles.

Three things would embarrass a salesperson in front of an owner today:

1. **Finding a page.** 520 pages hang off six rail words. Finance,
   Sales, Purchase and Stock have no entry. The second level is a strip
   of up to 48 tabs (5,691 px inside 1,160 px) that never shows where
   you are. Search sends "trial balance" plus Return to the wrong page;
   10 of 16 demo queries land wrong.
2. **Finance and operations screens that look unfinished.** Money
   columns left-aligned on the supplier bill and both tax returns;
   document lists built as stacks of cards with no columns; a quotation
   and a purchase order that are form dumps, not documents; a board
   whose demo deal is off screen; an executive chart that is one black
   block; raw keys and stale copy on demo screens.
3. **The big screen and the first second.** At 1920x1080 the page is
   scaled with CSS `zoom` and the rail scrolls away. First load shows
   blank paper until a 9 MB script arrives. With animations held at
   their first frame, whole pages are blank, which breaks the product's
   own fail-open rule.

None of this is a redesign. The look is already decided and it is good.
The work is to make the other 500 screens use it.

## Executive summary: the 10 changes that would most raise perceived quality

Ranked by effect on a buyer, with effort (S under a day, M days, L a
week or more). Finding ids point into the ranked list below.

| # | Change | Why it matters | Effort | Findings |
|---|---|---|---|---|
| 1 | **Fix search so a page name plus Return opens that page.** Carry the real route in the answer row; let an exact page name beat the answer; add the 16 demo queries as a test. | The presenter's escape hatch is wrong 10 times in 16. This is the cheapest large gain in the product. | S | NAV-01, NAV-02, NAV-03 |
| 2 | **Give Finance, Sales and Supply their own rail words, cap every tab strip at 7 plus "More", scroll the current tab into view, and delete the duplicate pill rows.** | An owner who asks "where is sales?" must see the word. Today the Journals page shows payroll tabs and no marker. | M | NAV-04 to NAV-07, FIN-03, PUR-01, CRM-03, HIR-03, INS-05 to INS-07 |
| 3 | **One table, used everywhere, with money right-aligned.** Start with the one-line fix for the left-aligned money columns; then replace card stacks in Purchase, Stock, Payables, CRM and Sales with the template table. | A finance head judges the product by its tables. Left-aligned decimals read as amateur within a second. | S then M | FIN-01, SYS-04, PUR-07, PUR-09, CRM-15, HRP-10 |
| 4 | **One page frame.** Every page gets the same header (crumb, 28/600 title at one height, optional state word, one primary action, the rest in one "Export" menu), the rail stays on, and the 19 pages with no gutter get the wrapper. | The demo crosses between a railed frame and a rail-less frame three times in story 1 and the layout lurches 48 to 108 px each time. | M | SYS-05, HRP-07, HRP-08, FIN-04, FIN-05, PUR-S1, PUR-S2, INS-04 |
| 5 | **One card and one KPI tile, taken from Home.** Rebuild the CRM overview, hiring budget, executive tiles, manager Home and recruiting tiles on it. | "AED 579,000.00" is set smaller than "2" on the CRM overview; the four hiring budget figures are body-text size. Headline numbers must look like headline numbers. | M | SYS-03, CRM-04, HIR-06, INS-09, NAV-13 |
| 6 | **Make documents look like documents.** Quotation, purchase order, requisition, goods receipt, bill and offer letter on the existing `Paper` template: letterhead, lines table with right-aligned amounts, totals under the amount column, sign-off record, actions in the title row. | These are what the customer's own customers and suppliers see. Today they are label-and-value text on grey. | M | CRM-05, CRM-06, PUR-09, PUR-05, PUR-04, HIR-15 |
| 7 | **Fix the charts.** The executive "Gross pay, month on month" must plot gross pay; Insights bars must draw at real size (labels are about 22 px on desktop and 6 px on phone); recruiting reports need real charts; one chart kit. | The dashboard is what the owner photographs. Its main chart is an empty card with one block. | M | INS-01, INS-02, INS-11, INS-13, HIR-05, INS-10 |
| 8 | **Remove the page `zoom` at 1680 px and wider, and pin the rail under the top bar.** | On a 1080p projector the rail scrolls off the screen. That is the room the product is sold in. | S | SYS-01, SYS-02 |
| 9 | **Make first paint and fail-open real.** A static shell in `index.html`, the 9 MB route chunk split by section, no entrance that rests at opacity 0, and one motion scale (seven durations, three curves). Cut the explain panel's assembly from 1.8 s to under 0.5 s. | Blank paper for 1.2 s on a fast laptop and 4 s on a slow one; blank Time off and payslip pages when animations stall; a panel still drawing while the presenter reads it. | M to L | MOT-01, MOT-05, MOT-04, MOT-02, MOT-03, MOT-10, HRP-13 |
| 10 | **Clean the demo path of things that read as bugs.** Raw key `swRecruiting.natOT`, "Every Opportunities by stage.", "0 item lines move into stock" under AED 2,040.00 received, "The purchase module is not part of this copy", "All mapped" over rows that say "Not mapped", two different "Offers" pages, a black "Log arrival" bar over the General manager's phone screens, square-cornered talent pages caused by an undefined token. | Each takes minutes to fix and each one, seen once, costs the room's trust. | S | HIR-01, HIR-02, HIR-04, HIR-07, CRM-08, PUR-02, PUR-03, PUR-S4, NAV-08 |

Order of work I recommend: 10 and 1 this week (an afternoon each), 8
the same day, then 3 (first step) and 2 (first steps: scroll into view,
fold at 7), then the shared frame, card and table (4, 5, 3) as one
design-system sprint that the module sessions adopt, then 6, 7 and 9.

One disagreement with the current plan, stated openly: adding more
modules before items 2 to 5 land will make the product look worse, not
better. Each new session adds a 54th card and a 21st table header.
Freeze the shared components first and make their use a merge rule.

## Scorecard against the eight questions

| # | Question | Grade | Evidence in one line |
|---|---|---|---|
| 1 | Visual hierarchy and typography | B | Tokens hold: 12/13/15/17/22/28/56 on 533 of 543 routes; the misses are unstyled `<small>` (10.8 px), `<h2>` (22.5 px) and `<h3>` (17.6 px) on 10 routes (SYS-07). Hierarchy fails where headline figures are set at 13 to 15 px (CRM-04, HIR-06) and where two titles stack (HRP-06). |
| 2 | Spacing, alignment, grid, density, cards, tables, empty and loading states | D | 53 card rules, 20 table-header styles, title at 4 heights and 5 left edges, 16 px ragged left edges inside pages, 45 routes whose empty state is the words "Nothing here" (SYS-03 to SYS-06, SYS-10). |
| 3 | Navigation and findability | D | Deal Kit findings confirmed and measured; see "Navigation" below. |
| 4 | Animation and transitions | C | Individual pieces are tasteful and reduced motion is nearly clean, but the route fade never runs in the build, the scale has drifted to about 21 durations and 15 curves, entrances rest at opacity 0, and first paint is blank (MOT-01 to MOT-12). |
| 5 | Phone layout | B minus | No page overflows at 390 px on any of 543 routes; 97% of tap targets are 44 px or more. But a "Log arrival" bar sits over managers' screens, fixed bars take 23% of the height, the People list overlaps itself, strips scroll with no cue, and pages run to 12,000 px (NAV-08, HRP-04, HRP-19, SYS-09, SYS-11). |
| 6 | Colour and contrast, dark and light | B plus | Disciplined; four themes hold together; 0 axe contrast failures on the pages tested. There is no warm accent at all: the accent token is ink (SYS-08). Status hues are used as figure colours in a few places (HRP-27). |
| 7 | Consistency between modules | D | You can see the session boundaries. Talent pages have square corners from an undefined token; Contracts and POS use a 22 px title where CRM uses 28 px; Setup has nine settings layouts; desk and intel have ten body templates. |
| 8 | First impression of the role homes | HR A minus, GM B, employee C plus, IT C, manager C minus | Three different home designs across five roles; the GM's first screen opens on a disabled dashed button (NAV-11 to NAV-14). |

## Navigation and findability: what was verified, and the fix

Verified with scripted runs (full tables in `findings/shell.md`):

- **Search (Ctrl K).** 16 queries typed, Return pressed. Wrong page 10
  times. "trial balance", "vat return", "stock valuation", "website
  insights", "bank reconciliation", "supplier bills" and "low stock"
  all land on the Reports home with no message. "pipeline" opens the
  recruiting board; "sales" opens Sales commission; "hiring budget"
  opens Cost and budget. Cause, in code: `shell/scope.ts` puts the
  "Answer" group first; `shell/CommandPalette.tsx` (lines 133 to 147)
  builds the answer link as `#/reports/<rest>`; `reports/ask/useAsk.ts`
  keeps only the last part of the route, so `ledger/trial` becomes
  `reports/trial`, which no page answers; `reports/ask/interpret.ts`
  accepts one shared word as a match; `shell/commands.ts` gives an exact
  name no bonus.
- **Rail.** HR and General manager see Home, Inbox, People, Operations,
  Pay, Reports, Setup. 48 finance pages (ledger, books, budgets,
  assets, tax, sales invoices, stock) are filed under "Reports >
  Finance links". CRM and point of sale are under "Pay". Purchasing and
  payables are under "Pay > This month" beside the pay run. Contracts
  are under "Operations". Purchase settings are under "Setup", so the
  rail highlight jumps from Pay to Setup inside one module.
- **Tab strips.** 433 of 543 routes show a sideways strip at 1440 px.
  The finance strip holds 48 tabs: 9 fit at 1440, 8 at 1280, 3 on a
  phone. There is no fade, arrow, "More" or scrollbar, and the strip is
  never scrolled to the current tab: on Journals the marker sits at
  x = 3,297. CRM, Purchasing and POS then add their own row of pills
  that repeats the same destinations under different labels; the CRM
  pipeline shows four rows of switches before any content.
- **Reports.** The rail word opens Payroll summary, not the index that
  holds "Ask for a report", so demo step 6.2 fails as written. The
  index is 115 link cards on a 5,878 px page with no filter.

The fix to ship (detail and file list in `findings/shell.md` section 4):

1. **Rail.** For HR and General manager: Home, Inbox, People, Time,
   Pay, Finance, Sales, Supply, Reports; Setup pinned at the rail foot
   with All pages. `RAIL_MAX` 7 to 9. "Operations" is renamed "Time".
   Finance holds Ledger, Close and statements, Payables, Receivables,
   Tax and e-invoicing, Assets, Budgets. Sales holds CRM, Point of
   sale, Contracts. Supply holds Purchasing, Stock, Stock counts.
   Routes do not change; only `section` and `group` in the module
   `areas.ts` files and `nav/groups.ts` move, so no link breaks.
   Phone keeps five slots; "More" lists the other words as rows.
2. **Second level.** A rail word opens a docked panel (reuse
   `shell/SectionPanel.tsx`) with group names and pages. The strip
   shows only the pages of one group: 7 tabs then "More", current tab
   always visible (`scrollIntoView({ inline: "center" })` in
   `shell/GroupTabs.tsx`), an edge fade when it scrolls. Module pill
   rows are deleted; in-page switches such as Board/List become a
   segmented control. A crumb ("Finance / Ledger") sits above every
   title. The document-tab bar shows only when two tabs are open.
3. **Search.** Carry `section` in the answer target; an exact page
   name beats the answer; show the answer first only when the query
   has a filter word or a "?"; `+10` for an exact label, `+6` for a
   whole-label prefix; hints read "Sales > CRM"; the 16 queries become
   a unit test.
4. **Reports.** The rail opens `#/reports`; the index gets a filter
   field and loses "Finance links".

Smallest useful step, one afternoon: items 1 to 5 of the navigation
quick wins below.

## First impression of each role's home

| Rank | Role | Three-second verdict | Fix first |
|---|---|---|---|
| 1 | HR manager | The best screen in the product. | Counts that disagree ("Fix 8" over 4 rows, "4 waiting" against "All 13"); phone puts the figure before the sentence that explains it. |
| 2 | General manager | Same layout, but the first thing he sees is a disabled, dashed button he cannot press, with four lines of grey text. | A working button "See what blocks sign-off" and one line. |
| 3 | Employee | Clear top (pay, leave, two buttons), then 2,629 px of full-width rows; shortcuts repeated; "Demo controls" printed in the page. | Cap lists at 4 rows, drop duplicate tiles, 720 px measure. |
| 4 | IT manager | Honest but thin: four tiles of unequal height, a lone black button at the right edge, lower third empty. | Equal tiles, action in the header. |
| 5 | Team manager | A different product: white rounded cards, three status glyphs, half-empty 240 px cards, purchase sign-offs buried at the bottom. | Rebuild on the HR tile row; one status mark; sign-offs into "Waiting for you". |

Shots: `shots/shell/home--<role>-desktop.jpg`, `-laptop.jpg`,
`-phone.jpg` and `home-full--<role>-desktop.jpg`. All five should share
one page head (crumb, "Today" at 28 px, the sentence at 22 px).

## Design system: what to unify

The tokens are sound. Keep them. What follows is the layer above them,
which does not exist yet. Each item names the pattern to keep (it is
already in the product), the measured drift, and the rule.

### Type

- Keep 12/13/15/17/22/28/56. Add element defaults in `base.css` so an
  unstyled `small`, `h2`, `h3`, `h4` can never leave the scale (SYS-07).
- Roles: 56 one hero figure per screen; 28 page title and KPI figure;
  22 section lead and secondary figure; 17 page description and drawer
  body; 15 body, table cells, buttons; 13 labels, table headers,
  hints; 12 legal and keycaps.
- Weights: 400 body, 500 labels and buttons, 600 titles and figures.
  Remove 700 (31 uses), 650 (1) and 300 (3).
- Page title: 28/600, letter-spacing -0.4 px. Today 7 routes use 500.
- A money figure is never smaller than the count beside it.

### Spacing and frame

- Scale 4/8/12/16/24/32/48/64 stays. Off-scale literals to remove:
  40 px (55 uses), 6 px (30), 14 px (14), 10 px (14), 5 px (7).
- Page column: 1136 px, left edge 260 px with the rail open. Title top
  at one y for every page. Section headings flush with the column.
- Vertical rhythm: title to description 8; description to content 24;
  between sections 48; inside a card 16 or 24.
- Fixed chrome is 134 px before any content (ribbon 32, bar 56,
  document tabs 46). Fold the ribbon into a chip and hide the document
  tabs until there are two: 78 px back on every screen (NAV-15).

### Page header (one component)

Crumb 13 px muted; title 28/600; state word only when the page has a
state (remove the meaningless "Open", HRP-23); description 17 px muted,
at most 740 px; right side: one primary button, then one "Export" menu
holding Print, Copy link, Download PDF and Download data. No underlined
words as actions. On phone the actions go under the description.
File: `ui/templates/PageHeader.tsx`. 12 modules still write their own.

### Card (three variants, new `ui/Card.tsx`)

| Variant | Look | Use |
|---|---|---|
| Section | no box, 2 px ink top rule, heading 17/600 | Home sections, report sections |
| Panel | white, 1 px `--color-divider`, radius 12, padding 24 | forms, documents, groups |
| Tile | white, 1 px `--color-divider`, radius 12, padding 16 x 24, min height 112 | KPI rows |

KPI tile content: label 13 muted; figure 28/600 tabular (22 for a
second row); one delta or fact line 13; optional spark. The whole tile
is the link; no underlined title. Grids are 3 or 4 equal columns, never
auto-fit with an orphan. Drift today: padding 12/16/24, radius
0/8/12/20, four border colours, 2 px black borders used as alarms.

### Table (one component, `ui/DataTable.tsx` from the template `.table`)

- Header 13/500 muted on `--color-surface-secondary`, padding 12 x 16.
- Cells 15 px, padding 12 x 16, row 48 px (56 with a second line).
- Numbers and money right-aligned, tabular figures, currency code in
  13 px muted; negative with U+2212; an empty cell is an en dash.
- Totals row: 2 px ink top rule, 15/600.
- The row is the link (RowLink); hover is a background change; at most
  one row button plus a "..." menu; no reserved empty action column
  (HRP-01).
- Phone: two-line card rows, the two deciding columns kept; never a
  sideways table for the key comparison (PUR-04).
- Lists of documents are tables, not stacks of cards (PUR-07, CRM-15,
  finance bills, suppliers, assets).

### Buttons

Primary: ink fill, 44 px, radius 8, 15/500, at most one per screen.
Secondary: 1 px border, same size. Quiet: text, no underline, 44 px hit
area. Small 32 px only inside tables and toolbars. Remove the grey-fill
secondary, radius 6, pill and no-radius buttons (16 shapes today).
Top-bar controls go from 34 to 44 px (NAV-16).

### Tabs and filters (two patterns only)

- Navigation between pages or views of a record: underline tabs,
  15/500, 2 px ink underline (`ui/templates/RecordTabs.tsx`).
- Filtering one list: a segmented control with counts.
- Remove: outlined 44 px pill rows in CRM and Purchasing, grey box tabs
  on the person profile, outlined box tabs on Shifts, underlined-word
  filters on Bills and People.

### Status

One mark: 8 px dot plus a 13 px word, in grey, amber, green or red.
The same word in the header and in the row. Remove black filled pills
(they make "Paid", "Booked" and "Active" all shout equally), dotted
pills, diamond and ring glyphs, coloured words with no dot, and status
hues on figures. A 2 px ink border is reserved for sign-off.

### Empty, loading, not found, wall

- Empty: `ui/templates/Empty.tsx`: one 17 px sentence that says why,
  one 15 px line that says what fills it, one button. Never "Nothing
  here" alone. No hero figure of zero above it (FIN-16).
- Loading: skeleton only after 400 ms of waiting, kept at least 300 ms.
- Not found and "not for your role": the same component with a button
  back; no demo wording such as "Use Demo: switch person" (INS-08).
- Stale or self-contradicting notes are removed (PUR-02, PUR-03).

### Drawers and sheets

One drawer: 560 px, starts under the top bar, title 22/500, sticky
head at most 96 px once scrolled, close 44 px. The leave sheet (520 px,
from y = 0, native date and select) joins it (HRP-16). In the explain
panel "Rules used" follows the working directly (HRP-14).

### Forms and settings

Labels above fields, 13/500; fields 44 px, radius 8; no native
`fieldset` grooves or stretched checkboxes (HIR-07); house date field,
never the browser's "11/16/2026". One settings layout, the card-row
pattern of `#/setup`, Leave and End of service, with one sticky save
bar and a real switch. Setup has nine layouts today (PUR-S5).

### Documents

Quotation, order, requisition, receipt, bill, offer and letters use
`ui/templates/Paper.tsx`: letterhead, two-column facts grid, lines
table, totals block right-aligned under the amount column with the
total at 17/600, sign-off record with the stamp, actions in the title
row above the fold.

### Charts (one kit)

Use `ui/templates/ChartKit.tsx` for all of them. Ink for the current
series, grey 500 for comparison, grey 200 for tracks; if a warm accent
is adopted (SYS-08) it marks the current point only. Draw at measured
pixel size, never a scaled `viewBox`, so labels are 12 or 13 px on
every screen. Axis from zero for bars; a truncated axis is labelled. A
title says what is plotted. Compact numbers keep one decimal under
10k. Eight bar implementations exist today (INS-10).

### Motion (full specification in `findings/motion.md`)

| Token | Value | Use |
|---|---|---|
| press | 80 ms | press on any control |
| hover | 120 ms | hover, focus, row highlight |
| move | 200 ms | tab marker, menu, toast in, palette |
| panel | 240 ms | drawer and sheet in, number roll, chart mark |
| hero | 400 ms | at most one per screen, once per session |
| exit | 160 ms | every exit |
| loop | 1400 ms | skeleton sweep only |

Curves: `cubic-bezier(0.2, 0, 0, 1)` in, `cubic-bezier(0.4, 0, 1, 1)`
out, linear for plain fades. No spring. Stagger 20 ms, at most 6 items.
Everything on a screen has settled 400 ms after first paint.

Route change: no fade and no out-phase. The new page replaces the old
in one frame, fully opaque and pressable; wrap the change in
`startTransition` and show the progress line after 150 ms; never an
empty `main`. Delete `crossFadeIn`, the route duration tokens and
`useReveal`. (The fade already never runs in the build, because the
minifier writes `.16s` and `ui/routeMotion.ts` reads it as 0.16 ms.)

Fail-open, as a test: with `Element.prototype.animate` removed, with
all animations paused at frame 0, and with all animations and
transitions switched off, every screen shows all content at full
opacity and every control can be pressed. Today the first and third
pass; the second fails on 51 of 73 keyframes (Time off, payslip and
the pay-run body are blank). Reduced motion: all tokens to 0.01 ms, as
now; remove the one 120 ms exception on the explain drawer.

Performance that reads as motion quality: a static shell in
`index.html` so first paint is not blank paper; split the 9.2 MB route
chunk by rail word; remove the unused `gsap` import in
`demo/motion.ts`; mount the palette's list lazily (it builds about
1,770 nodes and shows nothing for 190 to 250 ms after Ctrl K).

### How to make it stick

- Put `Card`, `DataTable`, `PageHeader`, `Empty`, `RecordTabs`,
  `Segmented`, `Status`, `Paper`, `ChartKit` in `ui/` with a one-page
  gallery route, and add them to the shared header of the build briefs.
- Add lint or unit checks beside the existing ones: no `.card`, `.tile`
  or `.panel` rule in a module stylesheet; no bare `<table>` in a
  module; no literal duration or easing in CSS; no keyframe that starts
  at `opacity: 0` without the motion probe; `var(--radius-md)` and any
  other undefined custom property fails the build (HIR-04).
- Add the harness sweep to CI as a ratchet: the count of table-header
  styles, title positions and button shapes may only go down.

## Demo-path quick wins (one developer, one afternoon)

Each is under an hour, touches a few lines, and is on a screen the
20-minute script shows. In script order. Do the first five whatever
else happens.

**Before anything**

1. SYS-01: delete `html { zoom: 1.2 }` at 1680 px and wider
   (`theme/tokens.css`).
2. NAV-01: carry the route section in the search answer link
   (`reports/ask/useAsk.ts`, `interpret.ts`, `shell/CommandPalette.tsx`).
3. NAV-02: when the first "Jump to" row equals the query, list it
   before the answer (`shell/scope.ts`).
4. NAV-05: scroll the current group tab into view
   (`shell/GroupTabs.tsx`).
5. NAV-06, minimum: fold every strip at 7 tabs plus "More" and add the
   edge fade.

**Story 1, HR and Payroll**

6. HRP-01: no empty 216 px action column on Settlements and Loans, so
   "James Whitfield" stays on one line (`ui/templates/FilterList.tsx`).
7. HRP-21: hide the lone "1 In this list" tile.
8. HRP-17: after sign-off, "Open the salary file" is the black button
   in the old button slot (`home/PayRunHero.tsx`).
9. HRP-13 and MOT-04: explain panel settles in under 0.5 s
   (`components/explain/assembly.ts`: gap 48, step 200, span 500).
10. HRP-18: toast appears with the save, Undo is 44 px (`ui/Toast`).
11. HRP-06: remove the second heading "Pay" on the salary file page;
    HRP-05, short form: move "What the file check found" and "The file
    in brief" above "The file's life".
12. HRP-29: reword "1 bank detail is missing. Pay is held" so it does
    not sit above "Held out: None".

**Story 2, Finance**

13. FIN-01: `.table .num { text-align: end }` in the payables, assets,
    budgets and otherpay stylesheets.
14. FIN-02: add the explain trigger to the Trial balance hero figure,
    or change the script to `#/books/statements`.
15. FIN-14: on Journals put the journals table above "What posts next"
    so PR-0001 is visible at 1280x720.
16. FIN-05: delete the stray "Download" word in the report header.
17. FIN-11: remove the header word "Open" on a bill whose pill says
    "Paid".
18. FIN-20: after "Load and match" and "Accept all", scroll the
    summary back into view.

**Story 3, CRM and Sales**

19. CRM-08: "Every Opportunities by stage." and "Add Opportunity".
20. CRM-01: add a "Quotations" tab or row link on the opportunity
    page, or change the script step.
21. CRM-06: sign-off record without the repeated "Signed off by" and
    without "Sign off needed" under a recorded sign-off.
22. CRM-04, minimum: three-column tile grid, figures at 28 px, tiles
    as links, no underlined titles.
23. CRM-02, stopgap: board columns `minmax(200px, 1fr)` so the demo
    deal is on screen at 1280.

**Story 4, Purchase and Inventory**

24. PUR-02: stop printing "0 item lines move into stock" under a
    receipt worth AED 2,040.00.
25. PUR-03: remove "The purchase module is not part of this copy".
26. PUR-05 and PUR-06: "Sign off" and "Decline" in the title row of
    the requisition; "Waiting for you to sign off." for the signer.
27. PUR-09, partial: right-align numeric columns on the document
    tables; PUR-04, partial: the top pill on PI-0003 reads "Does not
    match".

**Story 5, Hiring and Talent**

28. HIR-01: `{t(n)}` in `recruiting/ats/CvSave.tsx` so Nationality
    stops showing `swRecruiting.natOT`.
29. HIR-07: reset the Skills fieldset and checkbox size.
30. HIR-06: hiring budget figures at 22/600 ("Left" at 28), no dotted
    underline.
31. HIR-04: replace the undefined `--radius-md` in the talent
    stylesheets with `--radius-panel` and `--radius-control`.
32. HIR-02, stopgap: rename or remove the second "Offers" entry in the
    strip so the script's click lands on the page it describes.

**Story 6 and 7, Insights and Reports**

33. INS-05: rail "Reports" opens `#/reports`.
34. INS-01, today: retitle the panel "Change in gross pay, month on
    month"; swap to the trend chart next.
35. INS-02 and INS-11: Insights bars at measured width; one decimal
    under 10k so eight bars do not all read "2k".
36. INS-12: the payroll trend table says "Signed off" when the chart
    does.
37. INS-04: wrap the pension-off state in the page shell.

**Phone and shell**

38. NAV-08: "Log arrival" bar only on Home and attendance, only for
    people with a shift.
39. HRP-04: hide "Open" and the Return glyph on touch; status under
    the name in the People list.
40. NAV-11: the General manager's disabled dashed button becomes a
    working secondary button.
41. MOT-19: delete the unused `gsap` import; MOT-08: close the role
    menu before switching role.

Items 1 to 5, 13, 19, 24, 25, 28 and 31 are the ones I would not let a
demo go out without.

## Ranked finding list

Ids: NAV shell and navigation, HRP HR and Payroll, FIN Finance, CRM
CRM/Sales/Contracts/POS, PUR Purchase/Stock (PUR-S ids are Setup and
IT), HIR Hiring and Talent, INS Insights and Reports, MOT motion, SYS
cross-product. Severity A embarrasses in a demo or breaks use; B
clearly lowers perceived quality; C polish. Effort S, M, L. Screenshot
paths are relative to `docs/ux-review/`. Motion rows carry file and
line in place of a route where the finding is in code.

