# What not to click, and what not to read aloud (one page)

INTERNAL. For the salesman, next to the laptop. Source: Gate B's
demo-path walk (`docs/verification/gate-b-run4-demo-walk-2026-11-30.md`,
branch `claude/gate-run4-b`) plus the deal-kit gap list. Checked against
the newest wave 8 on 30 Nov 2026. If a figure on screen differs from the
script, read the screen and say "this is the sample company's figure".

## Figures that change with what you did first

| Step | Do not read aloud | What the screen reads instead |
|---|---|---|
| 2.1 Journals and trial balance, only on an older build where Appendix A (Purchase prep) was done | "Journals posted 1", "AED 938,680.94" | "Journals posted 3", total AED 944,680.94 (goods received post AED 6,000.00). Without Appendix A the script is right. |
| 2.3 Bank reconciliation, after the pay run is signed off | "30 of 37" | "Matched 31 of 38" (30 of 37 appears only before sign-off); "6 exceptions" and the fee rule are as written |
| "2 stop pay and 6 to check" | Saying HR's pay run shows 6 to check | The "6 to check" is on the General manager's executive dashboard before the fixes; HR's pay run shows "2 stop pay" only |

## Buttons and addresses that trip people

1. Step 1.2: after the first "Save and check" the next button is "Enter
   bank details" again, not "Enter IBAN". Click it and carry on.
2. Step 3.3: there is no `#/crm/quotations`. Open Quotations with the
   tab on the CRM page (address `#/crm/quotes`).
3. Search bar, two-word names (trial balance, vat return, stock
   valuation, supplier bills): never press Return on the first row; it
   lands on the Reports list. Click the row that carries the page name.
4. IT seat: the IT dashboard's "Check the chain" button does nothing
   when pressed. Do not press it as IT. The audit trail page's own
   "Check the chain" (story 6.3, as HR or the General manager) works.
5. Cards that look pressable but are dead: Ledger periods and Expense
   map cards, Pay-run Sign-off and Reconciliation cards, Setup
   Accounting (`#/setup/erp/gl`) cards, Assistant rules, Billing tiles,
   the Engage wall. Read them; do not press them.

## Screens to leave closed in the meeting

| Screen | Why |
|---|---|
| Insights, "Connect your website" and every "Connect your account" | Nothing connects; every social account reads "Not connected" |
| Insights data (after "Use demo data") | Its dates run to 22 Nov 2026, past the demo day (27 Oct) |
| Stock: Low stock, Counts, Count variances | Empty, and Low stock says "The purchase module is not part of this copy" |
| CRM templates: "Use the template" | Do not switch the template in the meeting; show the four cards only |
| CRM: Follow-ups page, the Won column, quotation Q-S03 | Weak or untied sample data |
| Budget against actual (`#/budgets/actual`) | Headline variance of millions "Favourable 100%" with five cost centres at AED 0.00 |
| VAT return Box 1 (AED 4,354,200.00) | Does not tie to the sales on screen (aged receivables AED 32,375.00) |
| Reconciliation "Payroll expected" and "Unexplained difference" | Expected AED 1,100,558.21 and difference AED 68,440.00 do not tie to net pay AED 933,730.94 |
| Balance sheet and cash flow (Books) | A negative asset (-4,950.00) and zero cash |
| Tasks lists (`#/time-off/tasks`, `#/home/tasks`) | "Sign off the October pay run ... 1 day overdue" and "Was due 19 Oct" show against the demo day |
| Attendance today, comp-off, document expiry counts, OKR counts | The same figure differs between two screens |
| Commissions, Labour on the main company | "Not on for your company" walls; they fill only on other sample tenants |
| Hiring: sign-off chain settings (one-step chain, HR alone) | One automated check on it fails |

## Never say (any step)

A price, a start date or a delivery date; another product's name; that
anything is compliant, certified or accepted by an authority or a bank;
that your data stays in the UAE (say the client chooses and confirms the
location in writing).

Opening film: it needs a graphics card and may not play; if it hangs,
press "Skip".

Standard line for anything not shown: "This is a demo, not all
workflows will run."
