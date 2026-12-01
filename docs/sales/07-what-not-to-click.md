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

---

## Salesman notes for the two client PDFs (kept out of the PDFs on purpose)

The PDFs in `pdf/` are client-safe. These notes are for the salesman only.

### Say these first, so you are never caught out

- MubinFlow prepares and checks the salary file. The salary file page reads "Not confirmed by a bank test"; the bank checks it again when it uploads it. Nothing moves money.
- Pension for UAE nationals is shown as not included until the fund's rate is confirmed (Home: "Net pay excludes pension for the 14 UAE nationals").
- Nothing is connected in the demo: ERP connection reads "Not connected" (journal export is available; connectors are added per client), the bank channel is a labelled demo, no bank feed, no authority, no email leaves.
- The second step in the demo uses a labelled test code; the server makes its own check on the routes listed. Do not call it a real second factor.
- The security review page says it is an in-house review and not a certification: 13 built and tested, 3 where deployment sets the value, 4 deployment only, 3 not built, 2 planned. Do not volunteer the list; never contradict it.
- The attendance reader types are fictional examples and no compatibility is claimed.
- The Emiratisation block shows the bank's own target setting, not a legal finding. The sample's CRM and hiring wording is a bank's.
- Arabic has been checked by an automated method, not by a native speaker. Phone layout, the opening film and downloads opened outside the browser were not walked.
- The audit chain reads 60 entries on a fresh load and 61 after the October pay run is signed off in the demo path (the IT seat's Home reads 58).
- Do not cite or open `#/helpdesk/my` (My requests): it is blank in the demo while a fix is in progress.
- Marketing is labelled "available at handover" in the PDF. The module exists as built code (about 74 files under `apps/web/src/marketing`) on branch `claude/build-marketing`, not merged into the stage-1 build; its addresses do not open in the demo.

### Where Keka's public pages describe more (be ready)

Keka says: GPSSA contributions calculated with built-in statutory rules; sync with 120+ biometric devices, geofenced check-ins, offline kiosks and several shift patterns; separate payroll per mainland and free-zone trade licence; 100+ integrations; an AI assistant that answers questions across payroll, attendance, hiring and performance; ISO 27001 and SOC 2 standards and local payroll data hosting (its own statements); performance management and project operations. In the MubinFlow demo nothing is connected and the report finder only matches your words to a list.

### What the Keka help centre and pages showed on 1 Dec 2026 (changes to the comparison)

Searched help.keka.com and keka.com for each capability the first PDF called "not described". Result:
- **Second-person sign-off of payroll: Keka does describe it** (help article "Approval Workflow (Maker-Checker) for Payroll Finalisation": review chain for payroll lock, salary or bonus changes and payroll setting changes). The row now compares depth: MubinFlow also gates bank detail changes and pay run sign-off with a second step, and holds out a person with no account; the PDF asks each vendor to show whether a bank detail change needs a second person.
- **Off-cycle payments: Keka does describe it** (help article "Introducing Off-Cycle Payroll"). Row now says both do; difference is MubinFlow's own sign-off, payment record and books entries for each Other payment.
- **Per-position hiring budget: Keka does describe a version** (workforce-planning page: cost attached to every planned role, hiring limits, requisition or offer blocked at the limit). Row now says both; MubinFlow's screen shows committed, offered and left per position.
- **Variance by cause: Keka describes something similar** (US payroll analytics excerpt: what moved cost each run by hires, exits, overtime, raises, deductions). Row now says both.
- **Settlement working:** Keka describes automatic gratuity calculation; a working screen was not found. The PDF no longer claims it is absent; it asks each vendor to open a settlement step by step.
- **PRO cases:** only visa-tracking and alert pages were found (a blog excerpt). The PDF states what the searches returned, not that Keka lacks it.
- **Helpdesk:** the page was opened. Keka describes automatic routing, per-category SLAs, escalation and department dashboards for HR, IT, Finance and Admin queries; a customer-facing queue is not mentioned.
- Dropped rows: "second step on money routes", "letters from authorities" (not searched), attendance hardware, pension, security-standards and the "where Keka describes more" block.
- Not read: docs.keka.com beyond search results, and Keka's product itself.

### How the PDFs were verified

Opened in the built stage-1 web app (branch `claude/deal-kit-stage1`, commit `348d818f`) on 1 Dec 2026 as HR manager, General manager, IT manager and PRO coordinator. Re-check figures against the head that will be deployed before handing the PDFs over.

### Keka comparison, second pass (1 Dec 2026): what Keka describes, so you are not caught out

Searched keka.com and help.keka.com again; the PDF now keeps only six differences and lists what both describe.
- **Keka describes (do not claim a difference):** maker-checker for payroll lock and salary or bonus changes; off-cycle payroll; F&F settlement with gratuity, notice buyout and loans; comp-off; rotational shifts; loans and advances; partial salary hold; bonus types and components; requisitions with headcount limits and cost per planned role; helpdesk SLAs, escalation and dashboards; audit logs (who, what, when); payroll analytics by cause (US page); a sales pipeline and quotations inside project operations; a monthly journal-voucher integration to an accounting system.
- **Not found in searches (stated as "did not appear in searches", never as "Keka lacks it"):** a general ledger or trial balance inside Keka; purchasing or inventory (only job postings hosted on Keka's careers pages); a tamper check on the audit log; a fresh code before an individual administrator action (Keka describes login two-factor and bank verification that resets on change); a read-only outside auditor seat (Keka describes logs of its own support staff); a PRO case workflow with an outside firm (Keka describes visa tracking, cancellation workflows and alerts).
- **Dropped from PDF 2 because Keka describes the same:** hiring budget per position, settlement working, explained pay changes, compare-old-payroll, comp-off and shifts, Payroll Depth and Time Extras items, executive "ask for a report" (Keka has an AI assistant), data location, attendance hardware, pension. Those stay in PDF 1 as MubinFlow features without comparison.
- **Counts used:** 111 `module.ts` modules in the stage-1 tree; 440 of 484 addresses opened in testing (the rest are employee-, manager- or IT-only or not in stage 1).
- **Doc-based, not seen on a screen:** the optional GA-0001 gratuity accrual journal switch and the loan chain (HR, Finance, General manager) come from docs/verification (payroll-depth-b); the screens say a company sets the chain and the limit.

## Keka re-read, 1 Dec 2026 (salesman only)

- Opened live: audit logs (who, when, old and new values, filters, Excel export, role-restricted) [K13]; login two-factor by text message or email [K14]; bank verification status resets to Not Initiated on change [K15]; roles and permissions: predefined and custom roles with chosen permissions [K23].
- Keka has custom roles, so the "outside auditor seat" row was dropped. Do not claim Keka lacks a read-only role. Ask who can set it to end on a date.
- Keka's support-operations log (K16) is a history of support interactions on the portal; it is not used in the PDF.
- The test code on "Second step" is a labelled test code: say so first.
- Walked on 2b4b40dc1: "Check the chain" reads "all 61 entries fit" for both the General manager and the IT manager after the October sign-off.
