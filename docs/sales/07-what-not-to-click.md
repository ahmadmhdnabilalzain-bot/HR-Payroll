# What not to click, and what not to read aloud (one page)

INTERNAL. For the salesman, next to the laptop. First made on 30 Nov
2026 from Gate B's demo-path walk and the gap list; every line below
was re-checked on the stage-1 build (`claude/deal-kit-stage1`) on 1 Dec
2026 unless it says "not re-checked". If a figure on screen differs
from the script, read the screen and say "this is the sample company's
figure".

## Figures that change with what you did first

| Step | Do not read aloud | What the screen reads instead |
|---|---|---|
| 2.1 Journals and trial balance | An old "Journals posted 1" or "AED 938,680.94" as the total | "Journals posted 19" before the pay run is signed off and "20" after; trial balance AED 283,415.00 before and AED 1,222,095.94 after. AED 938,680.94 is the pay run journal PR-0001 only. If you also walk Appendix A, each goods received note adds one journal (21 seen after Appendix A with the pay run not yet signed off). |
| 2.3 Bank reconciliation | "30 of 37" | "Matched 31 of 38"; "6 exceptions", and "1 exception" after "Accept all 5 proposals" |
| "2 stop pay and 6 to check" | Saying HR's pay run shows 6 to check | The General manager's Executive dashboard reads "2 stop pay, 6 to check" before the bank fixes and "nothing stops pay, 6 to check" after |

## Buttons and addresses that trip people

1. Step 1.2: after the first "Save and check" the next button is "Enter
   bank details" again, not "Enter IBAN". Click it and carry on.
2. Step 3.3: there is no `#/crm/quotations`: that address opens the CRM
   overview. Open Quotations with the tab on the CRM page (address
   `#/crm/quotes`).
3. Search bar, two-word names (trial balance, stock items, stock
   valuation, bank reconciliation, supplier bills, hiring budget): never
   press Return on the first row; it opens the Reports list or another
   page. Click the row that carries the page name, usually the second.
   "Executive dashboard" offers only the HR dashboard: use its
   "Executive" tab.
4. IT seat: the IT Home "Check the chain" button showed no result when
   pressed (re-checked 1 Dec). Do not press it as IT. The audit trail
   page's own "Check the chain" (story 6.3, as HR or the General
   manager) works.
5. Appendix A: never use `req-1`; the first requisition you raise is
   REQ-0003 (`req-3`). "Ask suppliers for quotes" and "Make the purchase
   order" are links, not buttons.
6. Cards that look pressable but are dead (Ledger periods and Expense
   map cards, Pay-run Sign-off and Reconciliation cards, Setup
   Accounting cards, Assistant rules, Billing tiles, the Engage wall):
   not re-checked on this pass. Read them; do not press them.

## Screens to leave closed in the meeting

| Screen | Why |
|---|---|
| Insights, every "Connect your account" | Nothing connects; every social account reads "Not connected". (The data itself is filled and dated up to 25 October 2026, so the pages can be shown.) |
| CRM templates: "Use this template" | Do not switch the template in the meeting; show the four cards only |
| CRM: quotation Q-S03 | "Valid until 30 November 2025", already "Accepted": dated before the demo day. Follow-ups page and the Won column: not re-checked |
| Budget against actual (`#/budgets/actual`) | Executive office reads "No actuals yet" and the overall variance is AED -8,320.94: not tied to the other finance screens |
| VAT return Box 1 (AED 50,000.00) | Not checked against the sales on screen |
| Reconciliation "Payroll expected" and "Unexplained difference" | Expected AED 1,125,858.21 (the page now shows what is in it) and difference AED 68,440.00 do not equal net pay AED 933,730.94 on their own: say what is in it or leave them |
| Balance sheet and cash flow (Books) | Not re-checked; earlier builds showed a negative asset and zero cash |
| Tasks lists (`#/time-off/tasks`, `#/home/tasks`) | The HR list still shows "Was due 19 Oct 2026, 8 days ago, Overdue" against the demo day |
| Attendance today, comp-off, document expiry counts, OKR counts | Not re-checked; earlier builds showed the same figure differing between screens |
| Commissions, Labour (main company) | Still "not on for your company" walls |
| Hiring: sign-off chain settings (one-step chain, HR alone) | Not re-checked (an automated check on it failed earlier) |
| Anything under subscriptions, manufacturing or marketing | Not in stage 1: the address reads "This page does not exist" |

## Never say (any step)

A price, a start date or a delivery date; another product's name; that
anything is compliant, certified or accepted by an authority or a bank;
that your data stays in the UAE (say the client chooses and confirms the
location in writing).

Opening film: it needs a graphics card and may not play; if it hangs,
press "Skip".

Standard line for anything not shown: "This is a demo, not all
workflows will run."
