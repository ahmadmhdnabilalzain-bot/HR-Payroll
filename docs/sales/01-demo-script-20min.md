# 20-minute demo script for a company owner or general manager

For the owner, presenting from a laptop. Six stories, one per module
group, in a fixed order. Every screen below was opened on branch
`claude/deal-kit-stage1` (the stage-1 build, commit `348d818f`), served
as the built web app and clicked through with a browser script, and
every figure was read off the screen on 1 Dec 2026. If a figure on
screen differs from this page, trust the screen and say "this is the
sample company's figure". Steps that could not be reproduced are listed
at the end of this page under "Not reproduced".

INTERNAL. Do not give this page to a client.

## The five rules for the room

1. The sample company is Zarqan Demo Bank, an invented bank with 31
   staff. Say it in the first minute: "The sample happens to be a bank.
   The screens are the same for any UAE employer. Every person, number
   and amount is invented."
2. Say "as we read the law" and "we will confirm". Never say compliant,
   certified, guaranteed or accepted by any authority, bank or body.
3. Say "your current system". Never name another product.
4. Never quote a price, a start date or a delivery date. If asked: "We
   agree that with you in the pilot conversation."
5. If a screen is empty or you are asked for something you did not
   show, use the standard line: "This is a demo, not all workflows will
   run." Then show the nearest solid screen. Never improvise a claim.

## Order matters

Do the stories in this order. The finance books hold the sample
company's opening history from the start (Journals shows "posted 19",
trial balance AED 283,415.00). The pay run's own journal PR-0001 joins
them only when the General manager signs the run off in story 1 (then
"posted 20", AED 1,222,095.94). If the owner asks to start with
Finance, do story 1 steps 1 to 3 first, then go on.

## Before the meeting (10 minutes, not part of the 20)

All of this happens in ONE browser tab. The demo keeps its story in the
tab: a reload keeps it, closing the tab or `?reset=1` clears it.

| # | Do | Check |
|---|---|---|
| P1 | Open the demo link in a fresh private window on the laptop. Zoom to 110% or 125% for a big screen. | The top bar reads "MubinFlow demo: fictional data". |
| P2 | On "Sign in to Zarqan Demo Bank" click "Fatima Al Ketbi, HR manager". If an opening film plays, press "Skip". | Home reads "2 bank details are missing. Pay is held until they are fixed." |
| P3 | Insights data: nothing to do on the stage-1 build. Website and social insights open already filled with the demo source. (If you ever see them empty, add `#/insights/import` to the address and click "Use demo data for Website", then "Use demo data for Social media".) | Open "Website insights": it says "Demo data: fictional figures, not from any real account." and "336 rows, 2026-08-31 to 2026-10-25". |
| P4 | Purchase starts filled: three orders PO-0001 to PO-0003, two requisitions, two goods received notes and three bills to match. Nothing to prepare. Appendix A (about 8 minutes) is optional: it adds a fourth order, PO-0004, so you can walk a requisition to a matched bill live. | `#/purchase/orders` shows "3 of 3 orders shown". |
| P5 | Keep the offline copy of the demo on the desktop for a dead network. | It opens by double click. |
| P6 | Go back to Home as Fatima. Do not close the tab. | Net pay still reads AED 933,730.94. |

How to go to a page, anywhere: the left rail has Home, Inbox, People,
Operations, Pay, Reports, Setup. Pay and Reports open a tab strip
across the top (scroll it sideways); Finance, Sales, Purchase and Stock
pages sit in those strips. Faster: press the search bar (or Ctrl K,
Cmd K on a Mac), type the page name, and CLICK THE ROW that carries the
page name with its group word (Pay, People, Reports). Do not press
Return on the first row. Checked on this build: for "trial balance",
"stock items" and "stock valuation" the first row opens the generic
Reports list and the second row is the page; for "bank reconciliation"
and "supplier bills" the first row is a different page (a report, and
"Supplier extras") and the second row is the one wanted; for "hiring
budget" the first row is "Cost and budget" and "Hiring budget (People)"
is the second; "executive dashboard" offers only "HR dashboard" (gap 1
in `05-demo-gaps.md`). Backup: type the address ending shown as "Address"
after each step; the story is kept when only the part after `#` changes.

## Clock

| Story | Group | Minutes | Clock |
|---|---|---|---|
| 0 | Opening | 1 | 0:00 to 1:00 |
| 1 | HR and Payroll | 5 | 1:00 to 6:00 |
| 2 | Finance and Bookkeeping | 3 | 6:00 to 9:00 |
| 3 | CRM and Sales | 2.5 | 9:00 to 11:30 |
| 4 | Purchase and Inventory | 2.5 | 11:30 to 14:00 |
| 5 | Hiring and Talent | 2.5 | 14:00 to 16:30 |
| 6 | Insights and Reports | 2.5 | 16:30 to 19:00 |
| 7 | Close | 1 | 19:00 to 20:00 |

If you are late at 9:00, cut story 5 to its first two steps and story 4
to the orders list and the commitments page. Never cut story 1.

---

## Story 0. Opening (0:00 to 1:00)

Ask one question and write the answer down: "What was the last thing
that went wrong in your current system, and what did it cost you?" Then
say: "I will show you one real month: pay, books, sales, buying, hiring
and reports, in one place. Where something is not in today's demo, I
will say so."

## Story 1. HR and Payroll (1:00 to 6:00)

Signed in as Fatima Al Ketbi, HR manager. Pain this removes: a pay run
that goes to the bank with a wrong or missing account, and a
settlement nobody can explain.

**Step 1.1 Home (1:00 to 2:00).** Click "Home".
They see: "2 bank details are missing. Pay is held until they are
fixed." The net pay figure AED 933,730.94 "Net pay to 31 people", "pays
on 30 Oct". To the right the trend June to October with "-AED 19,669.06
net against September" (the figure uses the true minus sign, U+2212),
and under it three reasons: James Whitfield (left), Kavya Iyer
(joined, sick day unpaid), Ayesha Siddiqui (loan deduction).
Click "Why this number". The panel adds it up: gross AED 938,680.94
less deductions AED 4,950.00 = net AED 933,730.94; "In the salary file
(30 people) AED 908,430.94"; "Held out, no IBAN (1 person) AED
25,300.00". Press Esc.
Say: "Home answers one question first: can this month be paid? Every
figure opens to show how it was worked out."

**Step 1.2 Fix the two bank details (2:00 to 3:00).** Click "Enter bank
details" (the box reads "IBAN for Priya Nair"). Click "Fill from bank
letter", then "Save and check": Home now reads "1 bank detail is
missing", "30 ready", and the button is still "Enter bank details".
Click it again (the box now reads "IBAN for Juma Al Zaabi", the
mistyped one), then "Fill from bank letter", then "Save and check".
They see: Home reads "October pay is ready for sign-off"; "31 ready";
"In the salary file AED 933,730.94"; "Held out: None"; the button reads
"Go to sign-off".
Say: "The system will not let a month be signed off while one person
cannot be paid, or an account number has a typo the bank would return.
It catches it before payday."
If it goes wrong: "Undo" shows for a few seconds; worst case open the
person menu (top right) and choose "Reset the demo story", then redo
1.2 (30 seconds). Remember a reset also clears Appendix A if you did it.

**Step 1.3 Sign off as a second person (3:00 to 4:00).** Click the
round initials at the top right, choose "KN General manager Khalid Al
Nuaimi". Home reads "October pay waits for your sign-off". Click "Sign
off October pay". (Before both bank details are fixed this button is
greyed and the page names who is holding the run back.)
They see: "Sign-off recorded", "Khalid Al Nuaimi", "27 October 2026 at
09:42", and "October salary file is next". The time comes from the demo's own
clock, which starts at 09:42.
Say: "One person prepares, a different person signs off. HR cannot sign
off their own run."

**Step 1.4 The salary file (4:00 to 4:40).** Click "Open the salary
file" (it is a link). They see "File October pay", "Salary file AED
933,730.94", "31 people, Zarqan Demo Bank, dated 27 October 2026",
"Ready to upload to Zarqan Demo Bank. Not confirmed by a bank test.",
"Lines 63: 31 salary, 31 allowance, 1 control", "Held out: Nobody", "No
problems found in the file", a "Download salary file" button, and a
five-step "life of the file" (File issued, Submitted, Paid or returned,
Reconciled, Closed) that has not started. Address: `#/pay-run/pay`.
Say: "We check the layout and every account before it leaves. Your bank
checks it again when you upload. We do not send money."

**Step 1.5 A leaver's settlement, explained (4:40 to 6:00).** Switch
back to Fatima. Press the search bar, type "settlements", press
Return or click the row "Final settlements" (Pay), or use the address
`#/pay-run/settlements` (the page tab reads "Settlements"). Click "James Whitfield".
They see: gratuity AED 173,928.08; unused leave AED 17,774.19 (18.71
days); notice pay, deductions and other dues marked "Not worked out"
with "To add by hand before paying: use Add other dues"; "Gratuity and
leave pay so far AED 191,702.27"; "Pay by 29 October". Click the
gratuity figure: the side panel shows service 7 years and 220 days, a
day's basic wage AED 950.00, first 5 years at 21 days = AED 99,750.00,
the next 2 years 220 days at 30 days = AED 74,178.08, total 183.08
days, limit of two years' basic wage AED 684,000.00 not reached; under
"Rules used" each rule names its source (Federal Decree-Law 33 of 2021,
Article 51) or says "Our working rule".
Say: "Every figure shows its working and where the rule comes from, as
we read the law. Where the law is silent it says it is our working
rule. You can check it by hand." Ask: "How does your current system
work out gratuity: how many days a year, on a 30 or 365-day basis?"
Optional 1.6 if the owner has a system today (30 seconds): Setup, then
"Compare old payroll" (`#/setup/migration/parallel`): "Our run against
your current system. 12 people in the file: 6 match exactly, 6 differ,
6 of them with a likely cause", for example a leaver paid the whole
month because the old file has no leaving date. The "old system" file
is invented. Say: "In a pilot we run your October beside this one and
list every difference. You decide which is right."
Optional if time: leave. Switch to "JR Employee Jose Reyes", open
Operations, "Time off" (`#/time-off`), click "Request time off" (the
button is not called "Request leave"), pick 2 and 3 November in the
calendar, "Send request" (2 working days; 22 1/2 days left becomes
20 1/2; the request shows "Waiting for Arjun Menon"). Switch to "AM
Team manager Arjun Menon": two requests wait (Jose's and Rafiq
Hossain's); click "Book" on Jose's row.

## Story 2. Finance and Bookkeeping (6:00 to 9:00)

Signed in as Khalid Al Nuaimi, General manager. Pain this removes:
payroll typed into the books by hand, and a month that cannot be
trusted until someone checks it.

**Step 2.1 One sign-off posted the books (6:00 to 7:00).** Open
"Journals" (rail Reports, finance tabs; address `#/ledger/journals`).
They see: "Journals posted 20" (19 before the sign-off). At the top
PR-0001, "27 October 2026", "Pay run signed off", AED 938,680.94,
"Posted". Under it OB-0001 to OB-0019, the sample company's "Demo
opening" journals (sales invoices and receipts, supplier bills, goods
received not billed, the opening stock count, fixed assets). Under "What
posts next" the steps that wait (salary file marked as paid, statement
line matched, leaver settlement, expense claims). Open "Trial balance"
(`#/ledger/trial`): "Everything posted, to the demo's today", "Debits
equal credits, exactly", total AED 1,222,095.94 (AED 283,415.00 before
the sign-off) over 26 accounts, including 2110 Salaries payable AED
933,730.94 and 5010 Salaries AED 627,290.32. The payroll journal PR-0001
on its own is AED 938,680.94. Click any figure with a dotted line to
open its working.
Say: "The journal posted the moment the General manager signed off. No
retyping. The rest is the sample company's opening history." Do not
claim this is your full set of books, and say the opening journals are
demo history (gap 2).

**Step 2.2 Supplier bills (7:00 to 8:00).** Rail "Pay", tab "Supplier
bills" (`#/payables/bills`). They see six bills: two "Paid" (Gulf Peak
Technology Trading LLC GP-2026-0388 AED 3,360.00; Al Noor Auto Garage
LLC AN-77102 AED 1,890.00), two "Booked" (Tamkeen Training Institute
TT-2026-221 AED 4,725.00; Cloudline Software FZ-LLC CL-88107 AED
12,600.00), one "Declined" (Desert Rose Stationery Trading DR-5421 AED
997.50), one "Draft" (Gulf Peak GP-2026-0415 AED 2,205.00), and the line
"A draft is never booked by itself". Open the tab "Payments": batch
PB-0001, AED 5,250.00, "Account statement confirms", "Paid"; batch
PB-0002, AED 4,725.00, "Signed off". Open "Overview": "Statement lines
not explained: 1".
Say: "A different person signs every bill and every payment batch.
This records and checks. It moves no money." (The page says so.)

**Step 2.3 Bank reconciliation (8:00 to 9:00).** Switch to Fatima. Tab
"Bank reconciliation" (`#/pay-run/recon`). Click "Load and match".
They see "Matched 31 of 38" (the statement file is the October one, 38
lines), "6 exceptions", and the learned rule
"Debits that say ACCOUNT MAINTENANCE FEE are bank charges". Click
"Accept all 5 proposals": "1 exception" is left. Say: "Nothing posts
or pays without a sign-off. The statement file here is a demo file;
no bank feed is connected." Do NOT read "Payroll expected" or
"Unexplained difference" aloud unless asked (gap 4).

## Story 3. CRM and Sales (9:00 to 11:30)

Signed in as Fatima or Khalid. Pain this removes: quotes lost in
email, no view of what will close, renewals missed.

**Step 3.1 Overview (9:00 to 9:45).** Search bar, type "crm", click
"CRM overview" (Pay) (`#/crm`). They see "CRM and sales", "Template in
force: Bank products desk", "Open pipeline AED 579,000.00 (6 open
opportunities)", "Weighted forecast AED 380,550.00", Leads 2,
"Quotations waiting for your sign-off 1", "Renewals due 1",
"Follow-ups due 1". Say: "The sample sells bank products, so the
stages say loan and card. Your company gets your own stages."

**Step 3.2 Pipeline (9:45 to 10:30).** Click "Pipeline". The board
shows each stage with its chance of winning and weighted value. Click
the weighted forecast figure: it opens the working ("each open
opportunity counts at its stage's chance of winning"). Click
"Marsa Fresh Foods: working-capital facility": AED 250,000.00, 85%
chance, weighted AED 212,500.00, "Stage 5 of 7", "To enter Won you
need: Signed offer: Missing". Say: "A stage can ask for your own
checklist before a deal moves."

**Step 3.3 Quotation (10:30 to 11:00).** Click "Quotations", open Q-S01:
AED 63,000.00 including VAT at 5%, "Signed off by Rashid Al Falasi on
13 October 2026", "Download PDF". Do not read the price-reduction columns aloud, and note the
line "Sign off needed from the sales manager" sits beside the sign-off
record. Say: "The person who writes a
quotation cannot sign it off."

**Step 3.4 Templates (11:00 to 11:30).** Click "Setup" in the rail, then
"CRM templates" (`#/crm/templates`). They see four templates: General
sales, Trading and materials, Bank products desk (in force), Insurer
sales and renewals. Say: "A new kind of client is a new template, not
new code." Do not switch the template in the meeting (gap 7).
Optional, if the room wants to see conversion: it is a sign-off, send,
"Record: accepted", then "Convert to customer" which makes a customer
and an invoice draft (not walked in the live script).

## Story 4. Purchase and Inventory (11:30 to 14:00)

Signed in as Khalid. Pain this removes: buying without a trail, bills
paid that do not match what arrived, stock nobody can value.

**Step 4.1 The chain, already running (11:30 to 12:45).** Purchase is
filled before you start; there is nothing to prepare (Appendix A only
adds a fourth order). Search "purchase orders" and press Return or click
the row (`#/purchase/orders`). It reads "3 of 3 orders shown": PO-0003
Desert Rose Stationery Trading AED 5,139.75 "Waiting for sign-off";
PO-0002 Gulf Peak Technology Trading LLC AED 3,570.00 "Partly received,
not billed", "Sent"; PO-0001 Cloudline Software FZ-LLC AED 12,600.00
"All received, all billed". Open PO-0002 (`#/purchase/orders/po-s2`):
started from REQ-0001, signed off by the Department head (Arjun Menon,
7 October), 10 docking stations ordered, 6 received, 0 billed, "Download
PDF". Open "Receipts": GRN-0001 (Cloudline) and GRN-0002 (Gulf Peak,
"Four to follow"). Open "Bills to match": PI-0003 (Gulf Peak) "Does not
match" (billed AED 360.00 against AED 340.00 ordered, "Price above the
order"; only the General manager or a finance seat can hand it over
with a reason), PI-0002 "Matched" (ready to hand over), PI-0001 "Handed
over" to Payables as a draft. Open "Commitments"
(`#/purchase/commitments`): open commitment AED 3,400.00; PO-0002
ordered 3,400.00, received 2,040.00, billed 0.00.
Say: "Three-way match: order, goods received, bill. A bill priced above
the order does not go through."
If the owner wants to watch a requisition become an order: Appendix A
(about 8 minutes; the new records are REQ-0003, RFQ-0001, PO-0004). Do
not open REQ-0001: it is already "Ordered". The seeded REQ-0002 ("Archive
boxes and labels", AED 2,050.00) waits for Arjun Menon's sign-off.

**Step 4.2 Stock (12:45 to 14:00).** Search bar, "stock items": click
the second row, "Stock items (Reports)" (`#/stock/items`). They see 31
items in four groups (Office supplies 9, IT and electronics 8, Cleaning
and facilities 7, Safety and site 7), each with a code, name, group,
quantity on hand and value. The first five rows: A4 copy paper (PAP-A4)
22 boxes AED 1,966.00; printer toner (TON-K1) 4 each, marked "Low", AED
1,240.00; floor cleaner (CLN-FL) 52 litres AED 338.00; Cat6 cable
(CBL-C6) 370 metres AED 1,110.00; safety vests (VST-HV) 18 AED 432.00.
Open "Valuation" (`#/stock/valuation`): "Value of stock AED 12,120.00"
(stock at locations AED 11,928.00 plus stock in transit AED 192.00),
"weighted average cost", and "The two agree" with 1320 Inventory in the
books. Open "Movements": every in, out and adjustment, newest first,
"with the journal each one posted to the books" (older ones read
"History, before the books"). Optional: "Low stock" lists TON-K1 (4 on
hand, reorder level 5) and NTB-A5 with a suggested order and "Raise a
purchase requisition"; "Counts" shows COUNT-2 (closed) and COUNT-1
(open). Say: "Stock in is booked when goods arrive; the supplier bill is
matched to it later."

## Story 5. Hiring and Talent (14:00 to 16:30)

Signed in as Fatima. Pain this removes: candidates in email, no budget
check on a hire, offers with no trail.

**Step 5.1 Hiring budget (14:00 to 14:45).** Rail "People", then search
"hiring budget" and click the second row, "Hiring budget (People)"
(`#/people/hiring/budget`). They see First-year budget
AED 1,395,284.67; Committed AED 340,659.67; Offered AED 759,600.00;
Left AED 295,025.00, with the position list (5 positions: Teller, Relationship
manager, Credit analyst twice, Systems engineer). Say: "The General manager budgets positions; every
offer shows what is left."

**Step 5.2 Pipeline board (14:45 to 15:30).** Search "recruiting"
(`#/people/recruiting`): "2 Open positions, 10 Candidates in the
pipeline, 1 Interviews booked, 1 Offers to sign" (as HR; the General manager sees 0). Click "Pipeline
board": stages Applied, Screening, Interview, Offer with owner and
target days, "late" flags, and "Score 4.0 of 5 from 1 scorecard". Page
text: "nothing moves or rejects anyone by itself."

**Step 5.3 Offers and reports (15:30 to 16:30).** Click "Offers" (`#/people/moves/offers`, 5 in the list): Anika Rao,
Credit analyst, OL-2026-0005, AED 22,500.00, shown as "Draft" in the
list (the Recruiting page shows the same offer as "Waiting for sign-off"
under "Waiting for you"); others: Kavya Iyer Accepted, Daniel Okafor
"Sent, waiting for an answer", Faisal Chaudhry Accepted, Mona Elsayed
Declined. Click "Reports and analytics" (`#/people/recruiting/reports`):
"38 days average time to hire (2 hires)", "67% offers accepted",
stage conversion Applied 17, Screening 12, Interview 9, Offer 5,
Accepted 2, sources. Optional: "Read a CV" then "Use the sample:
relationship manager": fixed rules read the name, years and skills and
list each rule beside its result; "Rank candidates": the ranking orders
the list and decides nothing. Say: "A person decides every time."
Note: the Emiratisation block here says "the bank's target"; say "your
own target goes in this box" (gap 7).

## Story 6. Insights and Reports (16:30 to 19:00)

Signed in as Khalid, General manager.

**Step 6.1 Executive dashboard (16:30 to 17:30).** Search "HR dashboard"
(Reports) and click the tab "Executive", or use the address
`#/reports/dashboard-exec` (searching "executive dashboard" offers only
the HR dashboard). They see "Net pay, Oct AED
933,730.94, -AED 19,669.06 against Sep", "Gross pay, Oct AED 938,680.94",
"People paid 31", "Before sign-off ... nothing stops pay, 6 to check"
with each item in words (overtime above the daily limit, loan deduction
capped, visa and Emirates ID expiring, the leaver's settlement needing
notice pay, a sick day in probation), and gross pay month on month.
Say: "Same numbers as the pay run, no spreadsheet in between."

**Step 6.2 Variance and ask for a report (17:30 to 18:15).** Rail
"Reports", type in "Ask for a report": `variance for september`, "Show
report" (`#/reports/variance/2026-09`). The answer is September against
August: gross AED 41.67 lower, one cause, overtime, Jose Reyes. For the current month open "Variance" (`#/reports/variance`):
October against September gross AED 14,719.06 lower, by cause: leaver
(part month) -22,141.93, new joiner +5,787.10, unpaid leave -1,180.64,
back pay +1,000.00, salary raise +1,000.00, overtime +816.41. Say:
"Reports are found by matching your words to the list. Nothing is
written for you."

**Step 6.3 Audit trail (18:15 to 18:45).** Tab "Audit trail"
(`#/reports/audit`). Click "Check the chain": "Chain checked: all 60 entries fit" (61 after
story 1's sign-off; the count grows with what you do). Click "Edit one entry", then "Check the chain" again:
"Chain broken at entry 11: its fingerprint no longer matches". Say what
the page says: "Each action is
written as an entry linked to the one before it by a fingerprint. The
check detects a change; it does not prevent one. It runs in your
browser; it is not a legal proof."

**Step 6.4 Website and social insights (18:45 to 19:00).** Open
"Website insights" (already filled, see P3): visits 17.8K (the screen rounds it), unique visitors 13.9K,
applications 409,
"Search is your biggest source: 34% of visits". Say: "These are the
demo source's fictional figures. Real accounts are connected by the
company; nothing here follows a person." Do not click "Connect" (gap 8).

## Story 7. Close (19:00 to 20:00)

Press "Hide amounts" in the top bar: every figure masks. Press it again.
Then say: "That was one month in one place.
The next step is a pilot on your own structure. I will send you a
one-page outline." Describe the pilot (section 8 of
`04-pilot-offer-outline.md`) as a conversation, and send only the tidy
one-page outline later, never the internal file. Ask: "Who else needs to see
this, and what would you want proved in the pilot?" Write down the
answer.

## Headline figures card (keep on paper next to the laptop)

| Figure | Value | Where |
|---|---|---|
| Net pay, 31 people | AED 933,730.94 | Home, Pay run |
| Gross pay | AED 938,680.94 | Why this number |
| Deductions | AED 4,950.00 | Why this number |
| October against September (net) | -AED 19,669.06 (U+2212) | Home, Executive dashboard |
| Salary file before the fix | AED 908,430.94 (30 people) | Home |
| Held out before the fix | AED 25,300.00 (1 person) | Home |
| Salary file after the fix | AED 933,730.94 (31 people) | Pay run |
| Leaver settlement so far | AED 191,702.27 | Final settlements |
| Gratuity / unused leave | AED 173,928.08 / AED 17,774.19 | Settlement |
| Hiring budget / committed / offered / left | 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00 | Hiring budget |
| Open pipeline / weighted forecast | AED 579,000.00 / AED 380,550.00 | CRM overview |
| Value of stock | AED 12,120.00 | Stock valuation |

## 60-second recovery card

- Blank or half-drawn page: reload (the story is kept). Still blank:
  add `?reset=1` to the address (the story restarts).
- Wrong person: initials top right, then the person you need.
- Page "does not exist": you typed a wrong address; use the search bar.
- Search lands on "Reports" list: click the other row (gap 1).
- Dead network: the offline copy on the desktop.
- Amounts must be hidden for a visitor: "Hide amounts" in the top bar.
- Anything not shown today: "This is a demo, not all workflows will
  run."

## Appendix A. Purchase chain, live walk (optional, about 8 minutes)

Purchase is already filled (PO-0001 to PO-0003). Use this only if the
owner wants to watch one requisition become a matched bill, or you want
a fourth order of your own. Do it in the demo tab after P2 and before
story 1, or live in story 4. A reset of the story removes it. Use the
person menu (top right) for each switch. Every step below was run on the
stage-1 build. The records you make are numbered after the seeded ones:
requisition REQ-0003 (address `req-3`), request for quotes RFQ-0001
(`rfq-1`), order PO-0004 (`po-4`), goods received GRN-0003 and
GRN-0004, bills PI-0004 and PI-0005. Do not use `req-1`: REQ-0001 is the
seeded one and reads "Ordered", so it has nothing to sign off.

1. Switch to "HR manager Fatima Al Ketbi". Open
   `#/purchase/requisitions/new` (or "Raise a requisition" on the
   Requisitions list). Fill "What it is for": `Office chairs`; "Cost
   centre": CC-130: Operations; "Needed by": 2026-12-20; "Line 1: what
   is needed": `Desk chair`; "Quantity": `10`; "Estimated price per
   unit": `650`; "Expense account": 6110: Computer equipment expensed.
   Click "Save the draft": REQ-0003, "Draft", estimate AED 6,500.00.
   Click "Send for sign-off": "Waiting for sign-off", with "Step 1:
   Department head" and "Step 2: General manager", and "You raised this,
   so another person signs it off."
2. Switch to "AM Team manager Arjun Menon". Open
   `#/purchase/requisitions/req-3` and click "Sign off" (it is the Step 1
   Department head). Switch to "KN General manager Khalid Al Nuaimi",
   open the same address, click "Sign off". The page reads "Signed off".
3. Switch to HR, same address. Two links appear (they are links, not
   buttons): "Ask suppliers for quotes" and "Make the purchase order".
   Click "Ask suppliers for quotes". Tick "Desert Rose Stationery
   Trading" and "Gulf Peak Technology Trading LLC". Click "Save the
   request": RFQ-0001, "Open".
4. Record two quotes on that page. "Supplier" (the first drop-down):
   Desert Rose Stationery Trading, "Lead time in days" 7, "Valid until"
   2026-11-30, "Line 1, Desk chair: price per unit" 640, "Save the
   quote". Then Gulf Peak Technology Trading LLC, lead time 5, valid
   until 2026-11-30, price 600, "Save the quote". The comparison shows
   AED 6,400.00 and AED 6,000.00 "(best)", ranks 2 and 1, and
   "Recommended: Gulf Peak Technology Trading LLC". Click "Award the
   quote" (leave "Supplier to award" as it is: it takes the recommended
   quote, so no reason is needed): "Awarded to Gulf Peak Technology
   Trading LLC by Fatima Al Ketbi".
5. Click the link "Make the purchase order". The form is filled with the
   supplier, the cost centre, the line at AED 600.00 and the delivery
   date 20 December 2026. Type "Deliver to": `Head office, Abu Dhabi`.
   Click "Save draft": PO-0004, "Draft", net AED 6,000.00, VAT AED
   300.00, total with VAT AED 6,300.00, "Sent now, it would be signed off
   by: Department head, General manager". Click "Send for sign-off".
6. Arjun: `#/purchase/orders/po-4`, "Sign off". Khalid: same address,
   "Sign off": "Signed off", "Nothing received, not billed". HR: same
   address, "Mark as sent": "Sent".
7. HR: on the order click the link "Receive goods" (or open
   `#/purchase/receipts/new/po-4`). "Supplier's delivery note": `DN-501`;
   "Received now: Desk chair": `6`; "Record receipt" (GRN-0003, AED
   3,600.00). Repeat with `DN-502` and `4` (GRN-0004, AED 2,400.00).
8. HR: `#/purchase/bills/new/po-4` (or "Match a bill" on the order).
   "Supplier's bill number": `GP-9001`; "Billed now: Desk chair": `4`;
   "Price per unit: Desk chair": `650`; "Save the bill": PI-0004 "Does
   not match", flag "Price above the order", and "Hand over with an
   exception" is greyed for HR (only the General manager or a finance
   seat can use it, with a reason). Open the address again: `GP-9002`,
   billed now `6`, leave the price at 600, "Save the bill": PI-0005
   "Matched". Click "Hand over to Payables": "Handed over", "With
   Payables: draft".
9. Check: `#/purchase/commitments` shows PO-0004 ordered AED 6,000.00,
   received 6,000.00, billed 3,600.00, open 2,400.00, and an open
   commitment in total of AED 5,800.00 (PO-0004 2,400.00 plus PO-0002
   3,400.00). Return to Home as Fatima. Note that this walk adds
   entries to the audit trail (6.3 then reads one entry more).

## Not reproduced, and changed since the earlier script

Each line below was checked against the stage-1 build on 1 Dec 2026.

Not reproduced as the earlier script wrote it (the script above has
been corrected for each):

1. Home, step 1.2: the second bank detail is not reached by "Enter IBAN"
   on an item "Bank account number has a typo". Both are reached by
   "Enter bank details" on Home, twice.
2. Journals "posted 1" and trial balance AED 938,680.94: now "posted 20"
   and AED 1,222,095.94 (19 demo opening journals plus PR-0001). The
   figure AED 938,680.94 is PR-0001 only.
3. Bank reconciliation "Matched 30 of 37": now "Matched 31 of 38".
4. Stock items: now 31 items; the first five read 22 boxes AED 1,966.00,
   4 AED 1,240.00, 52 litres AED 338.00, 370 metres AED 1,110.00, 18 AED
   432.00. AED 5,100.00 for A4 paper is gone. Stock valuation AED
   12,120.00 is unchanged. Low stock and Counts are no longer empty.
5. Appendix A: "Sign off" on a requisition and "Ask suppliers for
   quotes" are present, but only on the new requisition (REQ-0003). The
   old script used `req-1`, which is now the seeded REQ-0001
   ("Ordered"). "Ask suppliers for quotes" and "Make the purchase order"
   are links, not buttons. Purchase is no longer empty (gap 3 in
   `05-demo-gaps.md` is out of date).
6. Step 4.1 as written (PO-0001 to Gulf Peak, 6 chairs, GRN-0001,
   GRN-0002 chairs, PI-0001 "Does not match") is not what the seeded
   screens show; see the rewritten step 4.1.
7. Supplier bills: there are six bills but four are named in the old
   text; the other two are one "Declined" and one "Draft".
8. Search: "executive dashboard" does not reach the Executive dashboard
   (it offers "HR dashboard"); "trial balance", "stock items", "stock
   valuation", "bank reconciliation", "supplier bills" and "hiring
   budget" do not open the right page from the first row.
9. Leave: the button is "Request time off", not "Request leave".
10. Offers: OL-2026-0005 reads "Draft" on the Offers list, not "Waiting
    for sign-off" (the Recruiting page shows "Waiting for sign-off").
11. Website insights: visits read "17.8K", not "17,823".
12. Audit trail: "Chain checked: all 60 entries fit" (61 once the pay run
    is signed off), not "all entries fit".

Checked and unchanged: Home figures (net 933,730.94; gross 938,680.94
less deductions 4,950.00; file 908,430.94 with 25,300.00 held, one
person; October against September minus 19,669.06; the three reasons);
HR waiting for a decision 4; salary file 63 lines and "No problems
found"; James Whitfield's settlement AED 191,702.27, gratuity AED
173,928.08, unused leave AED 17,774.19 and the gratuity working;
variance by cause; CRM overview and pipeline figures; Marsa Fresh Foods
facility; Q-S01; CRM templates; hiring budget figures; recruiting
reports; the Executive dashboard; audit "Chain broken at entry 11";
the "Compare old payroll" page (6 match, 6 differ).

Not run on this pass (could not be reproduced here, or not walked):
the opening film and its "Skip" (needs a graphics card; the sign-in page
itself opened without one); the offline copy on the desktop (P5, not
built or opened); downloads (salary file, PDFs, CSV) opened in another
program; the phone layout; Arabic; step 3.4's optional conversion of a
quotation to a customer; step 5.3's optional "Read a CV" and "Rank
candidates"; clicking the weighted forecast figure in step 3.2. The
repository's own end-to-end suites were not re-run for this change.

## What was and was not verified

Verified by serving the built web app of branch `claude/deal-kit-stage1`
and clicking through every story with a browser script, reading each
screen's text on 1 Dec 2026. Not verified: the items in the previous
section, and any statement about how the product behaves outside this
sample company.
