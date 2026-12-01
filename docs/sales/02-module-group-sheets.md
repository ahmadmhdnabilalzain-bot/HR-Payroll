# One-page sheets: six module groups

INTERNAL. One page per group for the owner to read before a meeting.
Each sheet has what the owner sees, the pain it removes, three screens
to show, what to say, and what not to say. Screens and figures were
read on branch `claude/deal-kit-stage1` (the stage-1 build) on 1 Dec 2026. The sample company is
Zarqan Demo Bank (invented). Addresses are typed after `#`, for example
`#/pay-run/pay`. Story steps are in `01-demo-script-20min.md`.

Status words used here: SOLID (opens with real content on a fresh load),
NEEDS SETUP (empty until the owner does one thing first), THIN (works
but the sample data is small). Read `05-demo-gaps.md` for the list.

---

## 1. HR and Payroll

**What the owner sees.** One screen that answers "can this month be
paid, and what is my next step". Net pay AED 933,730.94 to 31 people,
what is held and why, who must fix what, and a sign-off by a second
person. Under it, everything HR runs in a day, worst first: documents
expiring, letters to sign, staff requests, leave, government cases,
checks and dates.

**The pain it removes.** A salary file that reaches the bank with a
missing or mistyped account. A leaver's gratuity nobody can explain. A
pay run one person prepares and signs alone. Pay changes with no trail.

**Three screens to show.**
1. Home (`#/`): net pay, "2 bank details are missing", the trend with
   -AED 19,669.06 net against September and the three reasons, and
   "Why this number" (gross 938,680.94 less deductions 4,950.00).
2. Pay run, then its Sign-off tab, and Salary file
   (`#/pay-run/pay`): after the fix and a second person's sign-off the
   file shows 31 people, AED 933,730.94, 63 lines, "No problems found
   in the file".
3. Final settlements, James Whitfield (`#/pay-run/settlements/emp-014`):
   AED 191,702.27 so far (gratuity 173,928.08, unused leave 17,774.19),
   with the working and the rule sources one click away.

**Say.** "Every figure opens to its working. The person who prepares a
run cannot sign it off. The system holds back a salary file it cannot
stand behind." **Do not say.** That the file is accepted by a bank or
any authority (the screen says "Not confirmed by a bank test"); that
pension for UAE nationals is worked out (it reads "Not included" on
screen); that money is sent by us (it is not).

**Status.** SOLID. Also real on screen: leave request and booking by
two people, expense claims, loans and advances, off-cycle payments,
payslips, an IT seat that sees no pay, "Hide amounts", and "Compare
old payroll" (`#/setup/migration/parallel`): the product's October run
beside a current system's October, person by person, with the likely
cause of each difference (12 invented people, 6 differ).

---

## 2. Finance and Bookkeeping

**What the owner sees.** The pay run posting itself to the books when
the General manager signs off (journal PR-0001, AED 938,680.94, debits
equal credits), supplier bills and payment batches that a second
person signs, a bank statement matched against what payroll expected,
month locks, and VAT and corporate tax workings prepared for a person
to review.

**The pain it removes.** Payroll typed into the books by hand. Supplier
bills paid twice or without a second pair of eyes. A bank statement
matched line by line in a spreadsheet. A month that is "closed" but can
still move.

**Three screens to show.**
1. Journals and Trial balance (`#/ledger/journals`, `#/ledger/trial`):
   after the pay run is signed off, "Journals posted 20" (PR-0001, AED
   938,680.94, plus 19 demo opening journals) and "Debits equal credits,
   exactly" at AED 1,222,095.94 over 26 accounts.
2. Supplier bills and Supplier payments (`#/payables/bills`,
   `#/payables/payments`): six bills (two paid, two booked at AED
   4,725.00 and AED 12,600.00, one declined, one draft); batch PB-0001
   AED 5,250.00 "Account statement confirms".
3. Bank reconciliation (`#/pay-run/recon`): "Load and match" gives
   "Matched 31 of 38", "6 exceptions"; "Accept all 5 proposals" leaves 1.

**Say.** "A different person signs every bill and every payment batch.
Closed months stay closed; a late item posts to the next open month."
**Do not say.** That the books are complete (in the demo the ledger
carries the payroll journal and demo opening journals only); that anything is filed with, or accepted by, the
tax authority (the VAT page says nothing is sent); that a bank feed is
live (the reconciliation page says the demo has no live bank feed); that e-invoicing is submitted (the
page is a readiness check).

**Status.** On the stage-1 build the books hold 19 demo opening
journals from the start (trial balance AED 283,415.00, 26 accounts after
sign-off); the pay run journal PR-0001 joins them at sign-off. Other
Books pages were not re-read on this pass. Avoid Budget against actual and the VAT Box 1
figure (see gaps 5 and 6).

---

## 3. CRM and Sales

**What the owner sees.** Leads, companies and contacts, a pipeline
board by stage with chance of winning and weighted value, quotations
with a sign-off by a second person and a PDF, follow-ups for quotes
with no answer, renewals due, and five sales reports. Open pipeline
AED 579,000.00; weighted forecast AED 380,550.00.

**The pain it removes.** Quotes lost in email. No view of what will
close this quarter. Renewals missed. A salesperson signing their own
quotation.

**Three screens to show.**
1. CRM overview (`#/crm`): open pipeline, weighted forecast, leads,
   quotations waiting for your sign-off, renewals, follow-ups.
2. Opportunity (`#/crm/opportunities/opp-s1`): Marsa Fresh Foods,
   AED 250,000.00, 85% chance, "To enter Won you need: Signed offer:
   Missing".
3. Quotation Q-S01 (`#/crm/quotes/quote-s1`): AED 63,000.00 with VAT at
   5%, "Signed off by Rashid Al Falasi", "Download PDF". And
   CRM templates (`#/crm/templates`): four templates.

**Say.** "Stages, fields and rules are data in a template. A new kind of
client is a new template." **Do not say.** That your stages are already
set up for the owner's trade (the sample is a bank products desk, gap
8); that messages are sent to customers (the follow-up channel is a
Demo channel and nothing is sent).

**Status.** SOLID, bank-flavoured. Conversion of an accepted quotation
into a customer and an invoice draft exists and passes its automated
check; it was not walked in the live script.

---

## 4. Purchase and Inventory

**What the owner sees.** A requisition, quotes from suppliers compared
side by side, a purchase order signed by the right people for its size,
goods received in parts, and a bill matched against the order and the
goods before it goes to Payables. Stock items, movements, valuation at
weighted average cost, locations and counts.

**The pain it removes.** Buying with no sign-off trail. Paying a bill
that does not match what arrived. Stock nobody can value. A price above
the order slipping through.

**Three screens to show.**
1. Purchase orders (`#/purchase/orders`), PO-0002 with its sign-off
   route and PDF, then Bills to match (`#/purchase/bills`): PI-0003
   "Does not match: Price above the order", PI-0002 "Matched", PI-0001
   handed to Payables.
2. Commitments and open orders (`#/purchase/commitments`): ordered,
   received, billed, open.
3. Stock valuation (`#/stock/valuation`): "Value of stock AED
   12,120.00", weighted average cost, with Stock movements
   (`#/stock/movements`) showing the journal each movement posted.

**Say.** "Order, goods received, bill: all three must agree." **Do not
say.** That stock is large (31 sample items, with a main store and a
site store). Low stock and Counts now hold records (TON-K1 and NTB-A5;
COUNT-1 and COUNT-2); Count variances was not re-read on this pass.

**Status.** Purchase starts filled on the stage-1 build (three orders,
two requisitions, two goods received notes, three bills to match);
Appendix A of the demo script is an optional live walk. The old
"purchase module is not part of this copy" wording is gone from Low
stock and Receipts; Low stock now offers "Raise a purchase
requisition".

---

## 5. Hiring and Talent

**What the owner sees.** A hiring request with a sign-off chain, a
budget for each position, a pipeline board by stage with owners and
targets, interviews and scorecards, offers with a sign-off, a rule-based
CV reader and ranking that decide nothing, referrals, job postings, and
recruiting reports.

**The pain it removes.** Candidates in inboxes. A hire made with no
budget check. Offers with no trail. No idea how long hiring takes or
where candidates drop.

**Three screens to show.**
1. Hiring budget (`#/people/hiring/budget`): first-year budget AED
   1,395,284.67, committed 340,659.67, offered 759,600.00, left
   295,025.00.
2. Pipeline board (`#/people/recruiting/board`): stages Applied,
   Screening, Interview, Offer; "late" flags; scores from scorecards.
3. Recruiting reports (`#/people/recruiting/reports`): 38 days average
   time to hire, 67% offers accepted, stage conversion, sources.

**Say.** "The ranking orders the list; a person decides who moves on."
**Do not say.** That it reads CVs with AI (it uses fixed rules listed
beside each result); that jobs are posted live (the board is a Demo
board and nothing leaves the demo). The Emiratisation block says "the
bank's target": read it as "your own target".

**Status.** SOLID. The Hiring sign-off chain with HR alone signing was
not re-checked on this pass (gap 11); the script does not use it.

---

## 6. Insights and Reports

**What the owner sees.** An executive dashboard that repeats the pay
run's figures without a spreadsheet, a report library with a box to ask
for a report in plain words, a variance report that explains a change
in pay cause by cause, an audit trail whose chain can be checked, and
website and social media insights from demo data.

**The pain it removes.** Monthly reporting built by hand. "Why did cost
move?" with no answer. A change nobody can trace.

**Three screens to show.**
1. Executive dashboard (`#/reports/dashboard-exec`, General manager
   only): net pay AED 933,730.94, -AED 19,669.06 against September,
   people paid 31, each item to check in words.
2. Variance (`#/reports/variance`): gross AED 14,719.06 lower than
   September by cause (leaver, joiner, unpaid leave, back pay, raise,
   overtime), and "Ask for a report" (`#/reports`).
3. Audit trail (`#/reports/audit`): "Check the chain", "Edit one
   entry", check again: "Chain broken at entry 11".

**Say.** "Reports are found by matching your words to the list. Nothing
is written for you." **Do not say.** That the insights are from the
owner's own accounts (they are demo-source figures until the company
connects its own; every social account reads "Not connected"); that the
audit check proves anything legally (the page says it does not).

**Status.** SOLID. Reports open with content. Website and social
insights open already filled with the demo source (dates end 25 October
2026, before the demo day); no account is connected (gap 8).
