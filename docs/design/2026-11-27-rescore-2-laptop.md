# MubinFlow rescore 2: laptop screens

Date: 2026-11-27. Reviewer: visual design critic. This is a read-only
critique: no product code was changed. It rescores the `release`
branch at 4df6771, which contains f2ba9fd plus the later merges of
mfa, ft4, ft5, ft6, kit and mfb. It is measured against
`2026-11-27-rescore.md` (7.9 overall, phone screens included) and
`2026-11-27-motion-audit-2.md` (motion 7.3).

The bar is the owner's: 10/10, as if Apple built it. The palette is
ink, paper and grey only, and colour appears only as a state with a
word beside it. The question for each screen is whether it is craft
(layout, type, spacing, alignment, states, copy) and also whether it
is sophisticated: advanced and premium, not basic.

## Evidence

- Production build (`vite build`) served by `vite preview` on port
  4910, from a detached worktree. Headless Chromium through
  Playwright, at 1440x900, one browser at a time.
- Roles: HR manager and General manager, plus the employee view for
  Documents to sign (it is outside HR's view).
- Path covered:
  - Home, HR and GM, before and after both bank details are fixed.
  - Pay run Review, Fix with the IBAN form open, Fix after both saves,
    Sign-off (HR blocked, GM before and after), and Pay (draft and
    released).
  - People list, Jose Reyes' profile, his payslip, and the "Why this
    number" drawer for the run total, net pay and overtime.
  - Reports index, Variance, the HR dashboard and the Executive
    dashboard (both scrolled).
  - Documents to sign and the sign sheet; E-signatures, which is where
    "Sign 5 documents" on Home lands.
  - Hiring budget, Hiring requests, Request a hire, and a request's
    detail as the GM.
  - Bonus runs: empty, new, and the prepared run.
  - Sales commission: not prepared, prepared, and one statement.
  - Setup (bare `#/setup`) and the command palette, empty and with a
    query.
  - Dark mode, set through the theme control: Home, Review, Fix and
    Variance.
- Each capture also recorded every text run's computed size and
  weight, the h1 position, saturated text colours and page height.
- Shots are in the session scratchpad, not in the repo.

Limits:

- Stills only. Motion is not rescored here; the 7.3 from motion audit
  2 stands until a frame-by-frame pass on this build.
- Report pages reveal their lower sections on scroll. A full-page
  screenshot that does not scroll shows a blank tail. Dashboards were
  therefore rechecked by wheel-scrolling. The first Executive tile
  sat 17px low in one capture, which looks like a stagger frame, not
  a layout bug.
- The e2e gate was running on the same machine, so no timing is
  claimed.

## Headline

Round 2 fixed most of the systemic problems the last rescore named:

- **One PageHead.** Home, People, the payslip, Reports, Hiring, Pay
  and Setup all put a 28/34 semibold h1 at x152, y153. Tabs now sit
  24px above it, so the 70px dead band is gone.
- **The type scale holds.** Every screen I measured uses only
  12/13/15/17/22/28/56. There are no 14px runs and no em-fraction
  money parts. Two weights of the 56 still compete: 300 for the hero
  figures and 600 on Variance.
- **"Why this number" is now good.** Rules read as sentences
  ("Overtime is paid at 125% of the hourly rate"). Each step carries
  its value. The green is gone; source kinds are a filled or hollow
  ink dot with a word. The drawer starts under the demo banner.
- **Honest headers.** Fix says "Fix 2 issues first" (disabled). HR's
  Sign-off says "Waiting for Khalid Al Nuaimi" as plain text.
- **Smaller fixes.** "Nobody is off" replaces the empty 0 tile. The
  trend is a line on a fitted axis. Variance draws an axis break. The
  Executive dashboard has month-on-month diverging bars. `#/setup`
  lands on a live page. The sign sheet's radios are ink.

That moves the hero path, which was already the best part of the
product, to about 8.3. The rest is lower, for two reasons.

1. **The new screens are not at the hero path's standard.**
   - Bonus run prints names as browser-blue underlined links. It is
     the only saturated hue on any laptop screen, and the cause is
     that no global link colour exists.
   - Commission shows a clawback as "+AED 90.00" while it lowers pay.
   - Request a hire is a long form built from native selects and a US
     date field.
   - The GM signs off a new position's budget on a page that shows no
     cost.
2. **Basic, not premium, outside the hero path.**
   - Home is a 2,830px dashboard of seven sections.
   - The Reports index is a 3,380px single column of 28 links.
   - Documents to sign repeats five full signature stamps with their
     fingerprints.
   - Most tables are plain HTML-like grids with every figure
     underlined.

   The best products have one striking idea per screen. Here that
   idea is present on the hero path only.

**Overall craft: 7.8/10.**

- Like for like (the 16 laptop screens scored last time): 8.0, up
  from 7.9.
- All 24 laptop screens, new ones included: 7.7.
- The headline weights the hero path double, since it is what the
  owner demos.
- Sophistication on its own: about 7. The hero path is premium; the
  breadth is competent but generic.

## 1. Scores

| Screen | Last | Now | Premium or basic |
|---|---|---|---|
| Home, HR | 8 | 8 | Premium hero, basic below the fold |
| Home, GM | 8.5 | 8 | Same page as HR; not a GM's page |
| Pay run: Review | 8.5 | 8.5 | Premium |
| Pay run: Fix and the IBAN save | 8 | 8 | Premium idea, plain rows |
| Pay run: Sign-off and stamp | 8 | 8 | Premium |
| Pay run: Pay | 8.5 | 8.5 | Premium hero, long ledger |
| People list | 8 | 8 | Competent, basic |
| Profile | 8 | 8 | Competent |
| Payslip | 8.5 | 8.5 | Premium |
| Why this number (drawer) | 7.5 | 8.5 | Premium |
| Reports index | 7.5 | 7 | Basic |
| Variance | 7.5 | 8 | Premium |
| HR dashboard | 7.5 | 7.5 | Competent |
| Executive dashboard | 7 | 7.5 | Competent |
| Documents to sign (laptop) | - | 6.5 | Basic, heavy |
| Sign sheet (laptop) | - | 7.5 | Competent |
| Hiring budget (new) | - | 7 | Competent |
| Hiring request flow (new) | - | 6.5 | Basic |
| Bonus run (new) | - | 6.5 | Basic, one defect |
| Sales commission (new) | - | 7 | Competent, one defect |
| Setup | 7 | 7 | Competent |
| Command palette | - | 8 | Premium |
| Dark: Home | 8.5 | 8.5 | Premium |
| Dark: Pay run | 8.5 | 8.5 | Premium |
| **Overall (weighted)** | 7.9 | **7.8** | |

"Last" is the 7.9 rescore. Its Dark mode row covered both dark
screens, and its Reports row covered index and summary together.

No screen reaches 9. The closest are Review, Pay, the payslip, the
drawer, Variance and dark mode, at 8 to 8.5.

## 2. Per screen

Each entry gives the three most visible flaws with route, element and
fix, then how the best products handle the same screen.

### Home, HR (`#/home`), 8

1. **Seven sections in 2,830px, with a hole in the middle.**
   - The order is: hero, tiles, Before sign-off and Decisions,
     October against September and Setup to confirm, To do and
     Notices, then department bars.
   - "Before sign-off" ends at y1210 while Decisions runs to y1480,
     which leaves a 270px hole on the left.
   - "October against September" repeats the hero's figures, and
     "Setup to confirm" repeats the hero's pension footnote.
   - Fix: Home is the hero, the four tiles, then one two-column band
     (Before sign-off and Decisions, each capped at 3 with "All").
     Move the comparison, department bars and setup note to Reports
     and the pay run.
   - Where: `home/Home.tsx`, `home/Departments.tsx`, `home/Setup.tsx`.
2. **The hero card has about 80px of dead space** between the action
   row (y568) and the pension footnote (y649).
   - Fix: put the footnote right under the action row, 12px down, or
     fold it into the "Why this number" working.
   - Where: `home/PayRunHero.module.css`.
3. **Dotted underlines are a texture again.**
   - They appear on the tile figures ("14", "2", "4"), on all nine
     department amounts and on every "October against September"
     amount.
   - The "To do" block is a bordered card while "Notices" beside it is
     bare: two surface styles in one row.
   - Fix: underline only derived money. Tile counts are links, not
     explains. One surface for both lists.

Compared with the best: Gusto's and Rippling's admin homes open on
one "run payroll" card and a short to-do list, and stop. Stripe's
dashboard home has one chart and a few key figures. MubinFlow's hero
card is better than either, since it shows a live held amount, the
working and the people who moved. Then the page keeps going like an
intranet.

### Home, GM, 8

1. **It is HR's page with the button greyed.**
   - The h1 is HR's sentence, "2 bank details hold October pay".
   - Under it sit a disabled grey "Sign off October pay" and three
     lines of explanation.
   - Below the fold the GM keeps "HR makes the fixes; you see what is
     open and why."
   - Fix: the GM headline is "October pay waits for 2 bank details".
     No disabled primary: use plain text, "Sign-off opens when HR
     fixes 2 bank details", as Fix already does. Cut the subtitle.
   - Where: `home/PayRunHero.tsx`, `home/StatusLead.tsx`.
2. **Stale after sign-off.**
   - The trend still says "October: prepared, not paid yet"
     (`i18n/en/home.ts` `trendNote`).
   - The headline becomes "October salary file is next" for the GM,
     whose part is done.
   - Fix: after sign-off the trend note reads "October: signed off,
     pays 30 Oct". The GM headline is "You signed off October pay".
3. **No GM-specific content above the fold.**
   - The GM's two waiting decisions (expense, crew overtime) are 700px
     down.
   - Fix: for the GM, Decisions comes first under the tiles, with
     Sign off and Decline inline, as it already renders.

Compared with the best: Workday and Personio give approvers an inbox
first, with decisions as the content. MubinFlow already has the inline
Sign off and Decline buttons; it buries them.

### Pay run: Review (`#/pay-run/review`), 8.5

1. **The title system is still split.**
   - The h1 is the 17px sticky "October 2026 pay run". The visible
     title is a 22px h2, "What this month pays", at y166.
   - Every other page now has a 28px h1 at y153.
   - Fix: keep the sticky row as navigation, but render the step title
     with `PageHead` (28/34 at y153).
   - Where: `payrun/RunBar.tsx` and `payrun/ReviewStep.tsx`, using
     `ui/templates/PageHead.tsx`.
2. **Every "October net" amount is dotted**, and the "Against
   September" column is bold (15/600) while the October amount is
   regular, so the change outranks the pay.
   - Fix: make October net the ink figure and the change secondary.
     Underline only rows whose change has a cause to explain.
3. **The stepper says too little.**
   - It shows four 8px dots, one red, and "Review Done". The red dot
     has no word beside it on this step.
   - Fix: give the dots their step names at 13px ("Review · Fix ·
     Sign off · Pay"), the way Gusto's run steps are labelled. The
     red dot gets "2 stop pay" beside Fix on every step.

Compared with the best: Gusto's review step lists totals, then
"what's changed". MubinFlow's change table with reasons per person is
more informative than anything in Gusto or Deel. This screen is
already at the level of the category leaders; the title system is
what keeps it off 9.

### Pay run: Fix and the IBAN save (`#/pay-run/fix`), 8

1. **Every issue row has four text lines**: the state label, the
   title with the name, a body sentence and a next step. The name
   appears in the title and again in the body. Lines run 970px wide.
   - Fix: add "Stops pay" and "Check" section headers and drop the
     per-row label. Keep two lines per row (title with name, then one
     sentence) and cap the measure at about 640px.
   - Where: `payrun/FixStep.tsx`.
2. **The IBAN form is unchanged from the last two critiques.**
   - It is a bordered card inside the list, with a 940px input that is
     not grouped and not monospaced.
   - Fix: an inline 360px field in tabular figures, grouped in fours
     as typed, with "Save and check" beside it and no inner border.
   - Where: `home/IbanForm.tsx`, which Home shares.
3. **"Pension: confirm the fund" sits in the issues list** as a third
   kind ("Confirm") with a two-line paragraph. It is the same text as
   Home's "Setup to confirm".
   - Fix: make it a single note under the list linking to Setup.

Compared with the best: Rippling's and Deel's pre-run checks are a
compact table with one action per row. MubinFlow's "fold the held
amount into the file" idea is better than theirs; the row anatomy is
heavier.

### Pay run: Sign-off and stamp (`#/pay-run/approve`), 8

1. **The stamp reads "27 October 2026 at 09:30"**, the same minute as
   "Prepared 27 October 2026 at 09:30". It looks fabricated.
   - Fix: the demo clock gives the sign-off a later time, for example
     preparation plus the real minutes since load, with a floor of
     plus 2 hours.
   - Where: the decision time in `demo/` (DEMO.md: "the real Dubai
     clock time on the demo's date").
2. **The GM signs over open checks without being asked.** "6 checks
   are not marked reviewed yet" shows before and after, and Undo is
   bare text in the card.
   - Fix: before signing, show "6 checks not reviewed" with a "Sign off
     anyway" confirmation. After signing, Undo lives in the toast and
     under the stamp only.
   - Where: `payrun/ApproveStep.tsx`.
3. **"Send back" floats unstyled.** In the GM view it is a ghost text
   button at x585 between the figure and the blocker box.
   - Fix: put Send back beside the header's primary as a secondary
     button, or under the stamp column.

Compared with the best: Workday's approval shows who, when and what
was reviewed. The handwritten stamp here is more memorable than any
competitor's sign-off. The timestamp is the one thing that would make
a banker distrust it.

### Pay run: Pay (`#/pay-run/pay`), 8.5

1. **"The file in brief" repeats the hero.** Total, people, bank and
   date appear twice within 400px.
   - Fix: keep only the file name, lines and "Held out" in the brief.
2. **"The file, line by line" is 30 rows inline.**
   - Line numbers run 1, 3, 5 (the allowance lines are hidden).
   - "Days" is centred and set larger than the money columns.
   - Fix: show the first 5 lines with "Show all 61 lines". Number the
     rows 1 to 30 with the file line in a tooltip. Right-align Days in
     13px like the rest.
   - Where: `payrun/PayStep.tsx`.
3. **The draft note is amber text** with no surface ("Draft: the file
   is final once the General manager signs off.").
   - Fix: a neutral line with the amber dot only, matching the other
     state lines.

Compared with the best: Gusto's final step is a confirmation with one
figure and a debit date. This is richer, and right for a regulated
file. It only needs to fold the ledger.

### People list (`#/people`), 8

1. **The Status column is empty for 24 of 31 rows**, and the 7 filled
   say "Needs attention" without saying what.
   - Fix: write the reason in the cell ("Visa expires 8 Nov", "No
     IBAN"), as HiBob and Rippling do in their people tables.
2. **There are no figures in the table.** No pay, start date or
   tenure, and no sorting. It is a directory, not a payroll tool.
   - Fix: add "Start date" and an optional "Monthly gross" column
     (masked by Hide amounts), with sortable headers.
3. **The staff number sits under every name.**
   - Fix: show it only when search matches it.

Compared with the best: Rippling's and HiBob's people lists are dense,
sortable and saved-view driven. This one is calmer but does less.

### Profile (`#/people/emp-017`), 8

1. **The payslip appears twice.** An "October 2026 payslip" grey
   button sits top right, and "Open the October 2026 payslip" is a row
   in the Pay group.
   - Fix: keep the row and drop the header button.
2. **The "Next" aside is a grey card with a grey button** beside white
   grouped lists: a fourth surface.
   - Fix: make it a plain section with an ink link, or the same white
     group style.
3. **Employment rows mix heights.**
   - Rows are 50px, except Emirates ID at 64px with a "Show" ghost
     link.
   - Fix: one row height; "Show" becomes an eye icon button at the row
     end.

### Payslip (`#/people/emp-017/payslip`), 8.5

1. **"Net pay by month" is still six near-equal bars.**
   - Fix: a list with the change against the previous month only when
     it is not zero, or a 1px line on a fitted axis like Home's.
2. **"Print" is a large grey button**, and "How net pay is worked out"
   is a link under it.
   - Fix: one row: "Download PDF" (secondary) and the "Why this
     number" pill, the same component as Home.
3. **The inner padding drifts by 2 to 4px.**
   - The bank name is at x188, the name at x186, the "Net pay" label at
     x187 and "Earnings" at x184.
   - Earnings labels sit 14px under their rule, but the rows are 48px,
     so each row reads top-heavy.
   - Fix: one inset of 32px; centre labels in 44px rows.

Compared with the best: this is the best payslip view I know of in
the category. Deel and Remote show a PDF; Gusto shows a flat table.

### Why this number (drawer), 8.5

1. **The same word three times.** On net pay the drawer says "Net
   pay" in the title, the label and the sentence ("Net pay: AED
   12,450.00.").
   - Fix: the title is the person and period ("Jose Reyes, October").
     The label goes. The sentence explains ("Gross pay less
     deductions.").
2. **Units disagree.**
   - Overtime's summary says "360 minutes" while step 3 says "6
     hours".
   - The hourly rate shows as AED 33.33, so 33.33 × 6 × 125% does not
     visibly make 250.00.
   - Fix: use hours everywhere. Show the rate as "AED 33.333…" or
     state the formula on step 5 ("8,000 ÷ 240 × 6 × 1.25").
   - Where: `packages/engine/src/explain/payroll-catalog.ts`.
3. **Two sheet chromes.**
   - The explain drawer is square and starts under the banner (y32).
   - The e-sign sheet has a rounded leading edge and covers the banner
     (y0).
   - Fix: one `Sheet` geometry for both. Where:
     `ui/templates/Sheet.tsx` and the explain panel.

Compared with the best: no payroll product has this. Gusto's "how is
this calculated" is a static help article. It is the product's
signature, and it now behaves like one.

### Reports index (`#/reports`), 7

1. **3,380px of one column**: 28 rows with 22px titles indented 8px
   (x160), under all-caps eyebrows ("PAY REPORTS"), the only uppercase
   labels in the product.
   - Fix: a two-column grid of 17/22 titles on x152 with one-line
     questions, and group labels in 13px sentence case. It fits in
     about 1,100px.
2. **Nine sub-tabs with "All reports" third.** "Analysis builder" and
   "Sign-off report" come before the index itself.
   - Fix: "All reports" first. Keep only Ask, Templates and Analysis
     builder as tabs; the rest are already rows.
3. **The suggestion chips are lowercase pills** ("variance for
   september") in a third chip style.
   - Fix: sentence case in the segmented-control chip style.

Compared with the best: Rippling's and Personio's report libraries are
card grids with search first. Linear's insights open on the question.
MubinFlow's "Ask for a report" is a good start, buried above a long
list.

### Variance (`#/reports/variance`), 8

1. **The hero minus misreads.** A 56px "−" sits before a 22px "AED",
   so it reads as a dash. The weight is 600, while every other 56 is
   300.
   - Fix: "−AED" both at the unit size before the figure, or the change
     word ("AED 14,719.06 less than September"). Use weight 300.
   - Where: `ui/Money.tsx` signed size `xl`.
2. **The chart and the cause table are two cards** with the same rows
   (cause and amount) said twice.
   - Fix: merge them. The waterfall rows are the table rows, and "Who"
     sits under each cause.
3. **"Change in gross +1 person"** in the total row's "Who" column.
   - Fix: leave the cell empty, or write "James Whitfield left, Kavya
     Iyer joined".

Compared with the best: payroll products rarely have a variance
waterfall at all; finance tools (Pigment, Mosaic) do, with the
same axis-break mark. This is close to theirs.

### HR dashboard (`#/reports/dashboard-hr`), 7.5

1. **The "Measure / Now / Compared with / What it tells you" table is
   still here** below the scroll, with "–" in six of nine "Compared
   with" cells.
   - Fix: drop the column. Put the comparison in the tile, where one
     exists.
2. **"People paid" draws a flat line that jumps at October** on an
   axis that does not start at zero, so 30 to 31 looks like a spike.
   - Fix: a sparkline only where the range is meaningful, or a
     zero-based mini bar.
3. **The department bars take 450px** to say "Retail has 8, the rest 2
   to 5".
   - Fix: a single stacked bar like nationality, with a legend.

Compared with the best: HiBob's and Lattice's HR dashboards are about
movement (joiners, leavers, absences, reviews) with drill-downs. This
one has no links into the people it counts.

### Executive dashboard (`#/reports/dashboard-exec`, GM), 7.5

1. **Cost by department is the same nine-bar block as Home's.**
   - Fix: show cost per head or the month's change per department
     instead. Something Home does not show.
2. **The "Compared with" column mixes kinds.** Money ("AED
   953,400.00"), a cause name ("Leaver (part month)") and dashes sit
   in one right-aligned column. "Held out AED 0.00" says "None"
   elsewhere.
   - Fix: split the table into "Changes" and "Status" lists, or drop
     it for linked tiles.
3. **The diverging bars have tiny values.** −707, +770 and +83 are
   2px slivers beside October's −15k, so most labels float over
   nothing.
   - Fix: label only the bars above 5% of the largest, and put a
     dashed zero line under the labels.

Compared with the best: Stripe's and Ramp's executive views lead with
one sentence and one chart. This one is close, and calmer than most
HR suites.

### Documents to sign (`#/me/sign`, employee), 6.5

1. **Five full signature stamps with 64-character fingerprints**
   stacked in "Signed or declined". The page is 2,330px for three
   things to sign.
   - Fix: signed papers are rows (name, signed date, "View") and the
     stamp opens in the sheet.
   - Where: `people/esign/` (MySign).
2. **A different layout system.** The content is a 700px column
   starting at x372, while every other page starts at x152. The Me tab
   row has 13 tabs and clips "Report" at the right edge.
   - Fix: use the page grid. Fold Me's tabs to 6 with "More".
3. **The pending cards still say "You sign" and "Awaiting signature"**
   with a darker 1px border, a fifth card style.
   - Fix: one row per document: name, due date, "Sign" button, on the
     white grouped list.

Compared with the best: DocuSign and Dropbox Sign show a short "needs
your signature" list and a completed list, one line each. Apple Wallet
shows a pass, not the receipt.

### Sign sheet (laptop), 7.5

1. **The sheet's chrome differs from the explain drawer** (rounded,
   covers the banner); see the drawer entry.
2. **"Signed here, no legal validity is claimed" appears twice**: on
   the page and above the Sign button.
   - Fix: keep it once, above Sign.
3. **Fields are full width.** The "Type your full name" field is 430px
   for a name, and the document box runs to x1416, 24px from the
   viewport edge.
   - Fix: 24px inner padding on both sides. The typed name previews
     live in the signature face under the field.

### Hiring budget (`#/people/hiring/budget`), 7

1. **The table shows "Filled" with a green dot.** Green is fine with a
   word, but "Filled" is the end of a process, not a state to act on.
   - Fix: grey for "Filled", amber only for "Change waiting".
2. **The department filter is a native `<select>`** with the OS
   chevron, beside People's custom select.
   - Fix: use the shared select from People (`FilterList`).
3. **A five-line method paragraph** between the KPIs and the table.
   - The money in the table is set without the muted AED and fils
     treatment used everywhere else.
   - Fix: a one-line "How the budget is worked out" explain link.
     `<Money size="sm">` in the cells.

Compared with the best: Pave and Ramp's headcount planning show
budget against actual as a bar per row. A 4px used-against-left meter
in each row would make this premium.

### Hiring request flow (`#/people/hiring/requests/new` and detail), 6.5

1. **The GM signs off a new position with no cost in view.**
   - The detail shows grade, band and time to fill, but not the
     first-year cost or what is left of the budget.
   - The four actions wrap to two rows.
   - Fix: the aside leads with "First year: AED 216,000" and "Budget
     left after: AED 79,025", each with "Why this number". One
     primary (Sign off), "Ask for changes" secondary, and Decline and
     Put on hold in a "..." menu.
   - Where: `people/hiring/`.
2. **The form is native.**
   - It uses seven native selects and a native date field showing
     "01/04/2027", which is ambiguous in the UAE.
   - The "Remove" links sit below their fields' centre line.
   - "Start again from the template" and "Add a stage" are loose ghost
     text.
   - Fix: the shared select and a date field formatted "1 Apr 2027".
     Put the stage rows in a grouped list with a trailing remove icon,
     and add a sticky action bar.
3. **There is no live cost as the grade changes.**
   - Fix: a right-hand summary that updates with grade, step and start
     date (first-month pay, first year, budget left), the same figures
     the budget page uses.

Compared with the best: Ashby's and Greenhouse's requisition forms are
two columns with a live approval-chain and cost summary. This form is
a long admin page.

### Bonus run (`#/pay-run/bonus`), 6.5

1. **Names are browser-blue underlined links** (`rgb(0,0,238)`).
   - Cause: `pay/variable/Bonus.tsx:229` renders a bare `<a>`, and
     `theme/base.css` has no anchor colour.
   - Fix: `:where(a) { color: inherit; }` in `theme/base.css`, keeping
     the underline for links in text (axe link-in-text-block). Style
     the row name as the row's title.
2. **A copy bug.** "Customer service officer, rated 5. 15 percent of
   basic" joins two clauses with a full stop.
   - Fix: "Rated 5 · 15% of basic".
   - Where: `Bonus.tsx:230`.
3. **Gross bonus and net bonus are the same figure, shown twice.**
   - The list card has a square top-left corner and a 1px grey rule
     down its left edge from the second row on. The same artefact is
     on the commission statement.
   - The empty state opens under a five-line 17px paragraph, with a
     filter showing "All 0, Waiting 0, Signed off 0" and "0 of 0".
   - Fix: show one figure when net equals gross, with "No deductions"
     under it. Repair the record list container. In the empty state,
     hide the filter and put the scheme in one line plus "How the
     bonus is worked out".

Compared with the best: Rippling's off-cycle run is a short table with
one total and the approval chain. Here the per-person explain is the
better idea.

### Sales commission (`#/pay-run/commission`), 7

1. **The clawback sign is wrong.** "+AED 90.00" for a cancelled sale
   lowers pay from 480 to 390, on both the list and the statement.
   - Fix: render the clawback as negative (`Money value={-x.clawback}
     signed`), or unsigned under a "Less clawback" header.
   - Where: `pay/variable/Commission.tsx:115` and `Statement.tsx`.
2. **Percent is spelled out** ("118 percent", "96 percent"), while
   Variance writes "−1.5%".
   - The name column wraps "Latifa Al / Hammadi" while Target has
     150px spare.
   - Fix: write "118%" and add a 40px attainment meter in the cell.
     Widen the first column.
3. **A "5 / In this list" stat tile** and a status line that says the
   same thing twice ("Not prepared HR has not prepared them yet").
   - "Waiting for sign off" here, "Waiting for sign-off" on Hiring.
   - Fix: drop the tile (`FilterList` summary). One status sentence.
     One spelling of sign-off (the e2e spec `variable-pay.spec.ts:53`
     asserts "Waiting for sign off" and must move with it).

Compared with the best: Spiff and CaptivateIQ statements show
attainment as a progress bar against tiers. The tier table here is
clear and correct; it needs the one visual.

### Setup (`#/setup`), 7

1. **There is no Setup index.** `#/setup` drops the user on Pay groups
   (the URL becomes `#/pay-run/groups`) with eight Pay tabs. Leave,
   hours, access and rules are reachable only through the bar menu.
   - Fix: a Setup home: grouped list of areas with a one-line state
     each ("2 pay groups", "Pension: to confirm"), in the manner of
     System Settings.
2. **Values float mid-row.** "Last working day" sits at x1160, short of
   the row end, while "Open" sits at x1250. The count "23" floats
   between the chips and Open.
   - Fix: the value column is the row end. The count joins the label
     ("People, 23").
3. **"Changes / No changes yet." has a 50px gap** under the heading.
   - Fix: use the empty-state template, one line, 15px secondary.

### Command palette (Cmd K), 8

1. **Ranking.** "bonus" puts "Extra pay run" above "Bonus runs".
   - Fix: an exact title prefix wins over a keyword match.
2. **No people in the results** for a query, and no match
   highlighting.
   - Fix: a People group and bold matched letters, as Linear and
     Raycast do.
3. **"Go to payslip" does not say whose**, and the scrim is a flat
   grey.
   - Fix: "Go to my payslip, October". Use a slightly stronger scrim
     with a 4px backdrop blur, the one place depth earns it.

### Dark mode: Home and the pay run, 8.5

1. **The disabled "Fix 2 issues first"** is grey on near-black at a low
   contrast. It should read as text.
2. **The amber "2 items block sign-off · 6 to review"** turns bright
   yellow and is the loudest thing below the hero.
   - Fix: the amber dot plus ink text.
3. **The demo banner and the bar merge** into one dark band.
   - Fix: a 1px hairline between them.

## 3. Consistency checks

| Check | Result |
|---|---|
| Palette | Fail on one screen: browser-blue links on the Bonus run. Otherwise pass. |
| Colour only with a word | Pass. One weak case: green "Filled" on Hiring budget. |
| One PageHead | Pass everywhere except the pay run (17px sticky h1 with a 22px h2). |
| Type scale 12/13/15/17/22/28/56 | Pass on every screen measured. The 56 has two weights (300 and 600 on Variance). |
| Alignment to x152 | Pass, except Documents to sign (x372), report index rows (x160) and a 2 to 4px drift inside the payslip. |
| Controls | Fail: native selects and date fields on Hiring budget and Request a hire. Custom elsewhere. |
| Surfaces | Six card styles: white on paper, grey aside, bordered To do, darker bordered e-sign cards, warm-grey rules box, record list with a broken edge. |
| Copy | "sign off" and "sign-off" both used; "percent" and "%" both used; "None", "Nobody" and "AED 0.00" for the same empty. |
| Number alignment | Good: tabular, muted AED and fils, true minus. Exceptions: the commission clawback sign, Days on Pay, and money without muted fils in Hiring budget. |
| Empty states | Better: "Nobody is off". Weak on Bonus runs (empty filter and long paragraph) and Setup "Changes". |
| States after actions | GM Home trend note goes stale after sign-off; the stamp time equals the preparation time. |

## 4. The 15 changes that raise the overall most

Ranked by expected gain across all scored screens. "Quick" means
under 30 minutes. "Safe" means no e2e or unit literal is known to
depend on it; each quick item still needs `pnpm lines`, the unit
tests and the Arabic twin checked.

| # | Change | Where | Size | Quick and safe |
|---|---|---|---|---|
| 1 | Global link colour: `:where(a){color:inherit}` with the underline kept for links in text; style Bonus row names as titles. | `theme/base.css`, `pay/variable/Bonus.tsx:229` | XS | Yes |
| 2 | Commission: clawback shown negative; "118%" not "118 percent"; widen the name column; drop the "5 In this list" tile. | `pay/variable/Commission.tsx:115`, `Statement.tsx`, `FilterList` summary | S | Yes, except the tile (check `FilterList` users) |
| 3 | Hiring request detail: first-year cost and budget left in the decision aside, one primary, the rest in a menu. Request a hire: shared select, "1 Apr 2027" dates, a live cost summary, a sticky action bar. | `people/hiring/` | M to L | No |
| 4 | Home: trim to hero, tiles and one Before sign-off and Decisions band (capped at 3 each); move comparison, department bars and setup note out; one list surface. GM: Decisions first, no disabled primary, own headline. | `home/Home.tsx`, `PayRunHero.tsx`, `StatusLead.tsx` | M | No |
| 5 | Stale and fake states: trend note after sign-off; the stamp time later than preparation; "Sign 5 documents" opens E-signatures on "To sign 5", not "Awaiting 55". | `i18n/en/home.ts` `trendNote`, the `demo/` decision clock, `home/inbox/TaskList.tsx` | S | Trend note and filter: yes. Clock: check payrun specs |
| 6 | Pay run step titles through `PageHead` (28/34 at y153); dots get step names at 13px. | `payrun/RunBar.tsx`, the step files | M | No |
| 7 | Fix rows: section headers instead of per-row labels, two lines per row, 640px measure; IBAN field 360px, mono, grouped in fours, inline. | `payrun/FixStep.tsx`, `home/IbanForm.tsx` | M | No (IBAN e2e) |
| 8 | Documents to sign: page grid at x152; signed papers as one-line rows opening the stamp in the sheet; one card style; Me tabs folded to 6 plus More. | `people/esign/`, Me tabs | S to M | No |
| 9 | Reports index: two-column grid, 17/22 titles on x152, sentence-case group labels, "All reports" as the first tab. | `reports/` index | M | No |
| 10 | Bonus run: copy "Rated 5 · 15% of basic"; one figure when net equals gross; repair the record list's left edge and corner (also on the commission statement); empty state without the zero filter. | `pay/variable/Bonus.tsx:230`, `bonus-parts.tsx`, record list CSS | S | Copy: yes. The rest: check `variable-pay.spec.ts` |
| 11 | Sign-off: "Sign off anyway" confirmation over unreviewed checks; Undo only in the toast and under the stamp; Send back as a proper secondary. | `payrun/ApproveStep.tsx` | S | No (payrun specs) |
| 12 | One sheet geometry: explain drawer and e-sign sheet share radius and top (under the banner); remove the duplicated legal line; drawer title is person and period. | `ui/templates/Sheet.tsx`, `components/explain` | S | Mostly (esign axe spec) |
| 13 | Dotted-underline discipline: only derived money is underlined; tile counts, department bars and comparison rows are not. Hours, not minutes, in overtime explains; show the formula on the result step. | `components/explain`, `home/PeopleStrip.tsx`, `Departments.tsx`, `payroll-catalog.ts` | S | Underline: yes. Engine text: check `explain-figures` tests |
| 14 | Dashboards: drop the "Compared with" column; zero-based or no sparkline for People paid; Executive department block shows per-head or change, not Home's bars. | `reports/screens/Dashboards.tsx`, `reports/dash/` | S to M | No (`dashboards-d3` spec) |
| 15 | Setup home: a grouped list of every Setup area with its state; row values at the row end; empty "Changes" through the empty-state template. | `setup/Setup.tsx`, `ui/templates/SettingsPage.tsx` | M | No |

Also quick, and below the line on impact:

- Palette: an exact title prefix ranks first.
- Native selects on Hiring budget become the shared select.
- One spelling of "sign-off". The e2e literal in
  `variable-pay.spec.ts:53` must move with it.
- "Filled" uses a grey dot.

Expected result: items 1, 2, 5, 10 and 13 are a day's work and lift
the new screens by about half a point each. Adding items 3, 4, 6, 7
and 8 puts Home, the pay run and the new flows at about 8.5. With
items 9, 11, 12, 14 and 15, the overall lands around 8.6 to 8.8.

A 9 or above needs the one thing this round did not attempt: give
each secondary screen its own premium idea, as the hero path has the
held amount folding into the file and "Why this number". For example:

- an attainment meter on commission;
- live cost on a hiring request;
- a budget meter per seat;
- a pass-style signed paper.

Without that, the breadth stays competent rather than Apple-level.
