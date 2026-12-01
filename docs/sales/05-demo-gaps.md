# Demo gaps for the controller

Empty, thin or misleading screens found while preparing the deal kit,
ranked by how much each would hurt a LIVE demo to a UAE company owner
or general manager (and the finance head beside them). Branch
`claude/deal-kit` (from `claude/integration-wave8`), first read on 30
Nov 2026 by opening each screen as HR, General manager and IT manager.
Re-read on 1 Dec 2026 on the stage-1 build (`claude/deal-kit-stage1`,
commit `348d818f`): each gap below that changed carries a "Stage-1
update" paragraph; the evidence under it is from the earlier build. The
repository's automated checks were not re-run on 1 Dec. No product code
was changed.

Scale. **A** = can embarrass the presenter or stop a story. **B** =
weakens the story or invites a question that cannot be answered. **C** =
cosmetic or low chance of being seen. Effort is a guess: S (a copy or a
seed change), M (a screen or a wiring), L (a new data set or a new
flow). "Route" names the build session in `docs/BUILD-BRIEFS.md` that
already owns the area; the controller decides.

## Ranked list

| Rank | ID | Sev | Effort | Gap |
|---|---|---|---|---|
| 1 | G1 | A | S to M | Finding a page: search traps and no entry for Finance, Sales, Purchase, Stock in the rail |
| 2 | G2 | A | L | The books carry payroll only, and are empty until the pay run is signed off (stage 1: partly closed, 19 opening journals from the start) |
| 3 | G3 | A | M | Purchase starts empty (stage 1: closed, seeded) |
| 4 | G4 | B | S | Bank reconciliation headline does not tie to the pay run (stage 1: still open, make-up now shown) |
| 5 | G5 | B | S | Budget against actual shows an absurd favourable variance (stage 1: improved) |
| 6 | G6 | B | S | VAT return Box 1 does not tie to the sales on screen (stage 1: changed, not re-tied) |
| 7 | G7 | B | S | Sample is a bank: CRM template, hiring copy, Emiratisation copy |
| 8 | G8 | B | S | Insights: nothing connected, no data until the demo source is loaded, dates past the demo day (stage 1: largely closed) |
| 9 | G9 | B | M | Stock is thin and one stock page has stale copy (stage 1: changed) |
| 10 | G10 | B | S | Screens that read "empty" until an action is taken first |
| 11 | G11 | B | S | One Hiring sign-off check fails |
| 12 | G12 | C | S | A candidate and an employee share a name |
| 13 | G13 | C | S | The older salesman guide marks built finance screens as "NO" |

---

## G1. Finding a page (A)

**Stage-1 update (1 Dec 2026).** Still open and re-checked: for "trial
balance", "stock items", "stock valuation", "bank reconciliation",
"supplier bills" and "hiring budget" the first row (Return) opens the
Reports list or another page; the second row is the right one.
"Executive dashboard" offers only the HR dashboard.

**Evidence.**
- The search bar (Ctrl K or Cmd K): for two-word page names the first
  row is an "answer" row that goes to `#/reports/<name>` and lands on
  the generic Reports list, not the page. Tried: "trial balance", "vat
  return", "stock valuation", "website insights", "bank
  reconciliation", "supplier bills", "low stock" (lands on Stock items).
  "pipeline" lands on the Hiring pipeline board, not the Sales
  pipeline. The second row (press the Down arrow once) goes to the
  right page: `#/ledger/trial`, `#/taxreturns/vat`, `#/stock/valuation`.
- The rail has Home, Inbox, People, Operations, Pay, Reports, Setup and
  nothing called Finance, Sales, Purchase or Stock. Those pages are tabs
  inside Pay (suppliers, purchase, CRM) and Reports (ledger, books,
  budgets, tax, assets, sales, stock), in a long strip that scrolls
  sideways.
**How it hurts.** The owner asks "where is sales?" and the presenter
searches; the first Return lands on a list. It looks lost.
**Workaround in the kit.** Click the right-hand row; typed addresses as
backup.
**Route.** build-ux-residuals or build-ui-home: make the answer row
land on the page when the words name an area, and give the rail (or
"All pages") a group for Finance, Sales, Purchase and Stock.

## G2. The books carry payroll only, and are empty until sign-off (A)

**Stage-1 update (1 Dec 2026).** Partly changed. Before sign-off,
Journals reads "posted 19" (demo opening journals OB-0001 to OB-0019:
sales invoices and receipts, supplier bills, goods received not billed,
the opening stock count, fixed assets) and the trial balance AED
283,415.00; after sign-off "posted 20" and AED 1,222,095.94 over 26
accounts (PR-0001 is AED 938,680.94). The evidence below is from the
earlier build; do not quote its "empty" and "six-account" lines. Books,
Journal export, Month-end close and Books integrity were not re-read on
this pass.

**Evidence.**
- Before the pay run is signed off: Journals "Journals posted 0",
  Trial balance "Nothing here", Books "Nothing is posted yet", Journal
  export "Cannot export", Month-end close "0 of 8 steps done", Books
  integrity "0 journals checked", Bank feeds "Not read yet".
- After sign-off: one journal PR-0001 (AED 938,680.94) and a six-account
  trial balance. Not in the trial balance: the six supplier bills (two
  booked, AED 17,325.00), the sales invoices (aged receivables AED
  32,375.00), stock (AED 12,120.00, "Less opening balance, not in the
  books yet"), fixed assets (cost AED 142,855.00, net book value AED
  98,949.13).
**How it hurts.** A finance head asks "does this trial balance include
my sales and my suppliers?" The honest answer is no. The Finance story
cannot be shown first, and the sub-ledgers do not tie to the books.
**Workaround.** Do story 1 first; never call the books complete.
**Route.** build-finance-core with build-finance-a and build-ports-wiring:
seed (or post through the existing ports) opening journals for sales,
payables, stock and assets so one trial balance, income statement and
balance sheet show real figures.

## G3. Purchase starts empty (A)

**Stage-1 update (1 Dec 2026).** Closed for the demo story. Purchase now
opens with PO-0001 to PO-0003, REQ-0001 (ordered) and REQ-0002 (waiting
for the Department head), GRN-0001 and GRN-0002, and bills PI-0001 to
PI-0003; commitments AED 3,400.00 open. Appendix A is an optional live
walk (new records REQ-0003, RFQ-0001, PO-0004). The evidence below is
from the earlier build.

**Evidence.** `#/purchase`: "Nothing has been raised yet. Start with a
requisition." Requisitions, quotes, orders, goods received, bills to
match, commitments and supplier performance all list nothing. The full
chain takes about 10 minutes and 40 actions (Appendix A of the demo
script) and the state lives only in the browser tab.
**How it hurts.** The story needs a prepared tab; a closed tab or a
reset loses it.
**Workaround.** Appendix A before the meeting; live fallback is the
requisition form only.
**Route.** build-purchase: seed one finished chain (a requisition, an
order, two receipts, a mismatched bill and a matched one handed to
Payables) in the default demo story.

## G4. Bank reconciliation headline does not tie (B)

**Stage-1 update (1 Dec 2026).** The headline now reads "Matched 31 of
38" with "Payroll expected AED 1,125,858.21", "Bank shows AED
1,057,493.21" and "Unexplained difference AED 68,440.00" (AED 15,000.00
after "Accept all 5 proposals"); the page now sets out the make-up of
"Payroll expected" (net pay, expense claims, the leaver's settlement).
Keep the workaround. The evidence below is from the earlier build.

**Evidence.** `#/pay-run/recon` after "Load and match": "Payroll
expected AED 1,100,558.21", "Bank shows AED 1,032,193.21", "Unexplained
difference AED 68,440.00", "Matched 30 of 37", "6 exceptions". The
pay run's net pay is AED 933,730.94 and the salary file AED 933,730.94.
**How it hurts.** The finance head compares the 1,100,558.21 with the
net pay on Home and asks why they differ. Nothing on the screen says.
**Workaround.** Do not read those two figures aloud; show "30 of 37" and
"Accept all 5 proposals".
**Route.** build-finance-a: explain the expected figure (what is in it)
on the page, or align the seeded statement with the run.

## G5. Budget against actual (B)

**Stage-1 update (1 Dec 2026).** Improved. `#/budgets/actual` now reads
"Variance to date -AED 8,320.94", with real actuals for most cost
centres (for example Retail and branches budget AED 144,000.00, actual
AED 145,356.46, "Adverse") and "No actuals yet" on Executive office.
The "100% Favourable" wall and the millions are gone. Not re-tied to the
other finance screens, so still leave it closed unless asked.

**Evidence.** `#/budgets/actual`: "Variance to date +AED 3,585,319.06",
Executive office budget to date AED 875,000.00, actual AED 0.00,
"100.0% Favourable". Only payroll is in the books (G2).
**How it hurts.** An owner reads it as "we are 3.6 million under budget".
**Workaround.** Skip the page in the kit.
**Route.** build-finance-core or build-finance-a: show "no actuals yet"
instead of a favourable variance when actuals are missing, or seed
actuals.

## G6. VAT return Box 1 does not tie (B)

**Stage-1 update (1 Dec 2026).** Changed. `#/taxreturns/vat` now reads
"Box 1, standard-rated supplies, Abu Dhabi AED 50,000.00" (VAT AED
2,500.00), "Being prepared", "Not complete yet", four items to settle
and "Not decided yet" on each input tax. Whether Box 1 ties to the
sales invoices on screen was not checked; do not read Box 1 aloud.

**Evidence.** `#/taxreturns/vat`: "Box 1, standard-rated supplies,
Abu Dhabi AED 4,354,200.00" (VAT AED 217,710.00), against aged
receivables of AED 32,375.00 and four sales invoices of AED 7,350.00 to
AED 28,200.00. The page is "Being prepared. Not complete yet", with
four items to settle and "Not decided yet" on each input tax.
**How it hurts.** The first finance head to compare notices.
**Workaround.** Show only the structure and the line "nothing here is
sent to the authority"; do not read Box 1.
**Route.** build-finance-b: tie the seeded tax period to the seeded
invoices.

## G7. The sample is a bank (B)

**Stage-1 update (1 Dec 2026).** Unchanged: "Template in force: Bank
products desk" and "The bank's target" on Recruiting reports are still
on screen.

**Evidence.** CRM overview "Template in force: Bank products desk";
deals such as "Marsa Fresh Foods: working-capital facility", offer
types Loan, Card, Savings, Account. Recruiting reports: "The bank's
target 45%", "The target is the bank's own setting, to confirm with the
bank". Roles such as Teller and Relationship manager.
**How it hurts.** A non-bank owner sees someone else's company. The
CRM template switch exists (four templates), but nothing was walked
after switching, so the kit does not do it live.
**Workaround.** Say it in the first minute; "your own target goes in
this box"; show the four templates.
**Route.** A small seed session, or build-ux-residuals: generic wording
("the company's target"), and a switch that previews a trading or
services seed. The larger fix (a second sample company, for example a
trading company) is L and would help every owner who is not a bank.

## G8. Insights (B)

**Stage-1 update (1 Dec 2026).** Largely closed. Website, social and
funnel insights open already filled with the demo source ("Demo data:
fictional figures, not from any real account", "336 rows, 2026-08-31 to
2026-10-25" for website, 224 rows for social), so the dates no longer run
past the demo day. Website visits read "17.8K". Social accounts still
read "Not connected": do not press "Connect". The data is still about
careers pages and applications.

**Evidence.** Before loading the demo source: every social account
"Not connected", Website insights "Connect your website", Hiring
funnel "No data yet", Saved views empty. After "Use demo data": website
visits 17,823 and social figures work, with the source line "336 rows,
2026-09-28 to 2026-11-22", which runs past the demo's day (27 October
2026). The website data is about careers pages and applications.
**How it hurts.** Without prep it looks empty; with prep it looks
careers-only, and the dates are in the future.
**Workaround.** Prep step P3; say "demo source".
**Route.** build-insights-deep: load the demo source by default (still
labelled Demo) and end its dates at the demo day.

## G9. Stock is thin; stale copy (B)

**Stage-1 update (1 Dec 2026).** Changed: 31 items in four groups, Low
stock and Counts hold records, stock valuation AED 12,120.00 agrees with
the books. The stale "purchase module is not part of this copy" wording
is gone from Low stock and Receipts, and Transfers holds a transfer
(XFER-2, in transit, AED 192.00). Reservations and Count variances were
not re-read on this pass. The evidence below is from
the earlier build.

**Evidence.** Five office-supply items (AED 12,120.00 in total), one
store. "Low stock: Nothing is low." Counts, Count variances, Transfers
and Reservations empty. The Low stock page says "The purchase module is
not part of this copy" while Purchase exists.
**How it hurts.** A trading or distribution owner sees a toy store; the
copy contradicts the next story.
**Workaround.** Show Items, Valuation and Movements only.
**Route.** build-inventory-depth: update the copy; seed a second
location, a transfer, a reservation, one low item and one count.

## G10. Empty until an action is taken (B)

**Stage-1 update (1 Dec 2026).** Partly changed. Accountant workspace is
now "Active" with one shared item; Books integrity reads "19 journals
checked" and "Checks passed 8 of 8" (and still "Not run yet in this
session" until "Run the check now"); Journal export is "Ready to export";
Recurring journals still reads "No recurring journal yet"; Month-end
close still reads "0 of 8 steps done" for October; Bank reconciliation
still waits for "Load and match". Bank feeds was not re-read.

**Evidence.** Accountant workspace "No accountant"; Bank feeds "Not read
yet" and all zeros; Recurring journals "No recurring journal yet";
Bank reconciliation "Waiting for the bank statement" until "Load and
match"; Journal export log "Nothing has been exported yet"; Books
integrity "Not run yet in this session".
**How it hurts.** Each looks unfinished if opened cold.
**Workaround.** Open them only in the script's order, after the action.
**Route.** build-ux-residuals (Finance-step demo seed is already on its
list): seed one read, one export and one integrity run.

## G11. One Hiring sign-off check fails (B)

**Stage-1 update (1 Dec 2026).** Not re-checked: the automated check was
not re-run on this pass. Keep the workaround (the kit never changes the
sign-off chain).

**Evidence.** `apps/web/e2e/hiring-req.spec.ts:145` "the one-step chain:
HR alone signs a request off" fails on this branch: it cannot find the
text "signs it off." on `#/people/hiring/requests/hreq-new-1`. The other
Hiring checks and the default chain pass.
**How it hurts.** Only if the owner switches the sign-off chain to one
step during the demo. The kit never does.
**Route.** build-hiring-workflow.

## G12. A candidate and an employee share a name (C)

**Stage-1 update (1 Dec 2026).** Unchanged: Priya Nair is on the
pipeline board (Screening, Credit analyst) and is the employee whose
bank details are missing.

**Evidence.** Priya Nair is the employee whose bank details are missing
(Credit and risk) and also a candidate for Credit analyst on the
pipeline board.
**How it hurts.** An attentive attendee asks whether an employee is
applying for a job.
**Route.** Seed fix (rename the candidate).

## G13. The older salesman guide is out of date (C)

**Stage-1 update (1 Dec 2026).** The file still exists unchanged
(`docs/marketing/internal/Salesman-Demo-Guide.md`); this kit replaces
it for the demo.

**Evidence.** `docs/marketing/internal/Salesman-Demo-Guide.md` marks
"bank feeds, VAT and corporate-tax return preparation, e-invoicing
readiness, sales invoicing, inventory, fixed assets, budgeting" as "NO"
and "website and social media insights" as "Nothing to click". Each of
those opens with content on this branch (checked page by page).
**How it hurts.** A presenter following it would hide good screens.
**Route.** Rewrite from `01-demo-script-20min.md` and
`02-module-group-sheets.md`.

---

## What was not checked

The opening film (needs a graphics card in the browser), phone layout,
Arabic layout, downloads opened in another program, the Hiring
"Refer a candidate" and "Interview slots" screens beyond their load,
and the Purchase chain's PDF contents. The Chairman sign-in and the
auditor seat were not opened.

## Cheapest fixes first

If the controller can only route three small things before the first
meetings: (1) G7 generic wording and G12 rename, (2) G1 answer row
lands on the page, (3) G4 and G6 so no figure on a finance screen
contradicts another (G5 has improved on stage 1). If it can route one large thing: G2 and G3 as one
"complete the sample company" session, because a finance head tests
whether the books tie.
