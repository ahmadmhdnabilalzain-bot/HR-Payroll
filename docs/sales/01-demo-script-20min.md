# 20-minute demo script for a company owner or general manager

For the owner, presenting from a laptop. Six stories, one per module
group, in a fixed order. Every screen below was opened on branch
`claude/deal-kit` (built from `claude/integration-wave8`) and every
figure was read off the screen on 30 Nov 2026. If a figure on screen
differs from this page, trust the screen and say "this is the sample
company's figure".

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

Do the stories in this order. The finance books are empty until the
pay run is signed off in story 1 (Journals shows 0 and Trial balance
shows "Nothing here"). If the owner asks to start with Finance, do
story 1 steps 1 to 3 first, then go on.

## Before the meeting (10 minutes, not part of the 20)

All of this happens in ONE browser tab. The demo keeps its story in the
tab: a reload keeps it, closing the tab or `?reset=1` clears it.

| # | Do | Check |
|---|---|---|
| P1 | Open the demo link in a fresh private window on the laptop. Zoom to 110% or 125% for a big screen. | The top bar reads "MubinFlow demo: fictional data". |
| P2 | On "Sign in to Zarqan Demo Bank" click "Fatima Al Ketbi, HR manager". If an opening film plays, press "Skip". | Home reads "2 bank details are missing. Pay is held until they are fixed." |
| P3 | Insights data: add `#/insights/import` to the end of the address, press Return. Click "Use demo data for Website", then "Use demo data for Social media". | Open "Website insights": it says "Demo data: fictional figures, not from any real account." |
| P4 | Purchase needs no prep on the newest build: it is seeded. Open `#/purchase/orders`. (Only on an older build where it reads "Nothing has been raised yet", use Appendix A.) | The list shows PO-0001, PO-0002 and PO-0003. |
| P5 | Keep the offline copy of the demo on the desktop for a dead network. | It opens by double click. |
| P6 | Go back to Home as Fatima. Do not close the tab. | Net pay still reads AED 933,730.94. |

How to go to a page, anywhere: the left rail has Home, Inbox, People,
Operations, Pay, Reports, Setup. Pay and Reports open a tab strip
across the top (scroll it sideways); Finance, Sales, Purchase and Stock
pages sit in those strips. Faster: press the search bar (or Ctrl K,
Cmd K on a Mac), type the page name, and CLICK THE ROW that carries the
page name with its group word (Pay, People, Reports). Do not press
Return on the first row: for two-word names such as "trial balance" it
can land on the Reports list instead of the page (gap 1 in
`05-demo-gaps.md`). Backup: type the address ending shown as "Address"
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
to the finished-chain view. Never cut story 1.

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
details". Click "Fill from bank letter", then "Save and check". The
next item ("Bank account number has a typo") shows the same button
again: click "Enter bank details" (not "Enter IBAN"), then "Fill from
bank letter", then "Save and check".
They see: Home reads "October pay is ready for sign-off"; "31 ready";
"In the salary file AED 933,730.94"; "Held out: None".
Say: "The system will not let a month be signed off while one person
cannot be paid, or an account number has a typo the bank would return.
It catches it before payday."
If it goes wrong: "Undo" shows for a few seconds; worst case open the
person menu (top right) and choose "Reset the demo story", then redo
1.2 (30 seconds). Remember a reset also clears P3.

**Step 1.3 Sign off as a second person (3:00 to 4:00).** Click the
round initials at the top right, choose "KN General manager Khalid Al
Nuaimi". Home reads "October pay waits for your sign-off". Click "Sign
off October pay".
They see: "Sign-off recorded", "Khalid Al Nuaimi", "27 October 2026 at
09:42", and "October salary file is next".
Say: "One person prepares, a different person signs off. HR cannot sign
off their own run."

**Step 1.4 The salary file (4:00 to 4:40).** Click "Open the salary
file". They see "File October pay", "Salary file AED 933,730.94, 31
people, dated 27 October 2026", "Ready to upload to Zarqan Demo Bank.
Not confirmed by a bank test.", "63 lines: 31 salary, 31 allowance, 1
control", "Held out: Nobody", "No problems found in the file", and a
"Download salary file" button. Address: `#/pay-run/pay`.
Say: "We check the layout and every account before it leaves. Your bank
checks it again when you upload. We do not send money."

**Step 1.5 A leaver's settlement, explained (4:40 to 6:00).** Switch
back to Fatima. Press the search bar, type "settlements", click
the row "Final settlements" (Pay), or use the address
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
Optional if time: leave. Switch to "JR Employee Jose Reyes", "Request
leave", "Send request" (2 working days, 22 1/2 days left becomes 20 1/2),
switch to "AM Team manager Arjun Menon", "Book" on Jose's row.

## Story 2. Finance and Bookkeeping (6:00 to 9:00)

Signed in as Khalid Al Nuaimi, General manager. Pain this removes:
payroll typed into the books by hand, and a month that cannot be
trusted until someone checks it.

**Step 2.1 One sign-off posted the books (6:00 to 7:00).** Open
"Journals" (rail Reports, finance tabs; address `#/ledger/journals`).
They see: "Journals posted 1"; PR-0001, "27 October 2026", "Pay run
signed off", AED 938,680.94, "Posted"; and under "What posts next" the
steps that wait (salary file marked as paid, leaver settlement, expense
claims). Open "Trial balance" (`#/ledger/trial`): "Everything posted",
"Debits equal credits, exactly", total AED 938,680.94, six accounts
including 2110 Salaries payable AED 933,730.94 and 5010 Salaries AED
627,290.32. If Appendix A was done on an older build (goods received post
AED 6,000.00) the screen reads "Journals posted 3" and AED 944,680.94;
read what is on the screen and say "this is the sample company's
figure". Click any figure with a dotted line to open its working.
Say: "The journal posted the moment the General manager signed off. No
retyping." Do not claim this is your full set of books: in the demo
the ledger carries payroll only (gap 2).

**Step 2.2 Supplier bills (7:00 to 8:00).** Rail "Pay", tab "Supplier
bills" (`#/payables/bills`). They see six bills: two "Paid" (Gulf Peak
Technology Trading LLC GP-2026-0388 AED 3,360.00; Al Noor Auto Garage
LLC AN-77102 AED 1,890.00), two "Booked" (Tamkeen Training Institute
TT-2026-221 AED 4,725.00; Cloudline Software FZ-LLC CL-88107 AED
12,600.00), and the line "A draft is never booked by itself". Open the
tab "Payments": batch PB-0001, AED 5,250.00, "Account statement
confirms", "Paid". Open "Overview": "Statement lines not explained: 1".
Say: "A different person signs every bill and every payment batch.
This records and checks. It moves no money." (The page says so.)

**Step 2.3 Bank reconciliation (8:00 to 9:00).** Switch to Fatima. Tab
"Bank reconciliation" (`#/pay-run/recon`). Click "Load and match".
They see "Matched 31 of 38" (it reads 30 of 37 only before the pay run
is signed off), "6 exceptions", and the learned rule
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

**Step 3.3 Quotation (10:30 to 11:00).** Click the "Quotations" tab on the CRM page (address `#/crm/quotes`;
there is no `#/crm/quotations`), open Q-S01:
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

**Step 4.1 The chain, already running (11:30 to 12:45).** Tab "Purchase
requisitions" (`#/purchase/requisitions`): REQ-0001 "Docking stations
for the operations floor" AED 3,400.00, "Ordered"; REQ-0002 "Archive
boxes and labels" AED 2,050.00, "Waiting for sign-off". Open "Purchase
orders" (`#/purchase/orders`): PO-0001 Cloudline Software FZ-LLC AED
12,600.00 "All received, all billed" (the same AED 12,600.00 bill that
is booked in Supplier bills); PO-0002 Gulf Peak Technology Trading LLC
AED 3,570.00 "Partly received, not billed"; PO-0003 Desert Rose
Stationery Trading AED 5,139.75 "Waiting for sign-off". Open "Goods
received": GRN-0001 (1 Oct, delivery note CL-DN-5520) and GRN-0002 (20
Oct, delivery note GP-DN-2291). Open "Bills to match": PI-0001 "Handed
over"; PI-0002 (GP-2026-0431) "Matched"; PI-0003 (GP-2026-0436) "Does
not match": 2 docking stations billed at AED 360.00 against AED 340.00
ordered, "Price above the order". Open "Commitments"
(`#/purchase/commitments`): ordered AED 15,400.00, open commitment AED
3,400.00.
Live action (30 seconds): switch to "AM Team manager Arjun Menon", open
REQ-0002 (`#/purchase/requisitions/req-s2`) and click "Sign off": it
reads "Signed off". Say: "Nobody signs their own request; the route
depends on the amount."
Say: "Three-way match: order, goods received, bill. A bill priced above
the order does not go through."

**Step 4.2 Stock (12:45 to 14:00).** Search bar, "stock items" (Reports)
(`#/stock/items`): five items, each with a code, unit and cost: A4 copy
paper (PAP-A4) 60 boxes AED 5,100.00; printer toner (TON-K1) 12 AED
3,720.00; floor cleaner 120 litres AED 780.00; Cat6 cable 600 metres
AED 1,680.00; safety vests 35 AED 840.00. Open "Stock valuation"
(`#/stock/valuation`): "Value of stock AED 12,120.00", "weighted
average cost". Open "Stock movements": every in and out with the journal
it posted. Say: "Stock in is booked when goods arrive; the supplier bill
is matched to it later." Do not open "Low stock" or "Counts" (empty,
gap 9).

## Story 5. Hiring and Talent (14:00 to 16:30)

Signed in as Fatima. Pain this removes: candidates in email, no budget
check on a hire, offers with no trail.

**Step 5.1 Hiring budget (14:00 to 14:45).** Rail "People", then search
"hiring budget" (`#/people/hiring/budget`). They see First-year budget
AED 1,395,284.67; Committed AED 340,659.67; Offered AED 759,600.00;
Left AED 295,025.00, with the position list (Teller, Relationship
manager, ...). Say: "The General manager budgets positions; every
offer shows what is left."

**Step 5.2 Pipeline board (14:45 to 15:30).** Search "recruiting"
(`#/people/recruiting`): "2 Open positions, 10 Candidates in the
pipeline, 1 Interviews booked, 1 Offers to sign" (as HR; the General manager sees 0). Click "Pipeline
board": stages Applied, Screening, Interview, Offer with owner and
target days, "late" flags, and "Score 4.0 of 5 from 1 scorecard". Page
text: "nothing moves or rejects anyone by itself."

**Step 5.3 Offers and reports (15:30 to 16:30).** Click "Offers":
Anika Rao, Credit analyst, OL-2026-0005, AED 22,500.00, "Waiting for
sign-off". Click "Reports and analytics" (`#/people/recruiting/reports`):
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

**Step 6.1 Executive dashboard (16:30 to 17:30).** Search "executive
dashboard" (`#/reports/dashboard-exec`). They see "Net pay, Oct AED
933,730.94, -AED 19,669.06 against Sep", "Gross pay, Oct AED 938,680.94",
"People paid 31", "Before sign-off ... nothing stops pay, 6 to check"
with each item in words (overtime above the daily limit, loan deduction
capped, visa and Emirates ID expiring), and gross pay month on month.
Say: "Same numbers as the pay run, no spreadsheet in between."

**Step 6.2 Variance and ask for a report (17:30 to 18:15).** Rail
"Reports", type in "Ask for a report": `variance for september`, "Show
report". The answer lists the cause of the change in gross, who and
how much. For the current month open "Variance" (`#/reports/variance`):
October against September gross AED 14,719.06 lower, by cause: leaver
(part month) -22,141.93, new joiner +5,787.10, unpaid leave -1,180.64,
back pay +1,000.00, salary raise +1,000.00, overtime +816.41. Say:
"Reports are found by matching your words to the list. Nothing is
written for you."

**Step 6.3 Audit trail (18:15 to 18:45).** Tab "Audit trail"
(`#/reports/audit`). Click "Check the chain": "Chain checked: all
entries fit". Click "Edit one entry", then "Check the chain" again:
"Chain broken at entry 11: its fingerprint no longer matches". Say what
the page says: "Each action is
written as an entry linked to the one before it by a fingerprint. The
check detects a change; it does not prevent one. It runs in your
browser; it is not a legal proof."

**Step 6.4 Website and social insights (18:45 to 19:00).** Open
"Website insights" (loaded in P3): visits 17,823, applications 409,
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

## Appendix A. Purchase chain prep (ONLY for builds where Purchase is empty)

On the newest wave 8 Purchase is seeded and this appendix is not needed
(its requisition numbers would clash with the seed). Use it only on an
older build where `#/purchase` reads "Nothing has been raised yet".

Do this in the demo tab after P2 and before story 1. It builds one
order through to a matched bill, using the same entries the automated
check uses (it passes on this branch). Use the person menu (top
right) for each switch. If you reset the story, this is lost.

1. Team manager Arjun Menon is the department head; HR raises, he
   signs. Switch to "HR manager Fatima Al Ketbi". Open
   `#/purchase/requisitions/new`.
2. Fill "What it is for": `Office chairs`; "Cost centre": `CC-130`;
   "Needed by": 2026-12-20; "Line 1: what is needed": `Desk chair`;
   "Quantity": `10`; "Estimated price": `650`; "Expense account":
   `6110`. It shows AED 6,500.00. Click "Save the draft", then "Send
   for sign-off". It reads "Step 2: General manager" is needed.
3. Switch to "AM Team manager Arjun Menon". Open
   `#/purchase/requisitions/req-1` and click "Sign off". (The first
   requisition number is REQ-0001.) Switch to "KN General manager
   Khalid Al Nuaimi", open the same address, click "Sign off".
4. Switch to HR. On the requisition click "Ask suppliers for quotes".
   Tick "Desert Rose Stationery Trading" and "Gulf Peak Technology
   Trading LLC". Click "Save the request" (RFQ-0001).
5. Record two quotes. Supplier "Desert Rose Stationery Trading", lead
   time 7, valid until 2026-11-30, price per unit 640, "Save the
   quote". Then "Gulf Peak Technology Trading LLC", lead time 5, valid
   until 2026-11-30, price 600, "Save the quote". The comparison shows
   totals AED 6,400.00 and AED 6,000.00 and "(best)". Click "Award the
   quote".
6. Click "Make the purchase order". "Deliver to": `Head office, Abu
   Dhabi`. "Save draft" (PO-0001 v1, AED 6,300.00 with VAT), "Send for
   sign-off".
7. Arjun: `#/purchase/orders/po-1`, "Sign off". Khalid: same page,
   "Sign off". HR: same page, "Mark as sent".
8. HR: `#/purchase/receipts/new/po-1`. "Supplier's delivery note":
   `DN-501`; "Received now: Desk chair": `6`; "Record receipt".
   Repeat with `DN-502` and `4`.
9. HR: `#/purchase/bills/new/po-1`. "Supplier's bill number":
   `GP-9001`; "Billed now: Desk chair": `4`; "Price per unit: Desk
   chair": `650`; "Save the bill" (it does not match). Again with
   `GP-9002`, `6`, leaving the price: "Save the bill" (matched), then
   "Hand over to Payables".
10. Check: `#/purchase/commitments` shows PO-0001 with AED 6,000.00
    ordered. Return to Home as Fatima.

## What was and was not verified

Verified on this branch by opening each screen and reading its text, and
by running the automated checks for Purchase, Stock, CRM, Hiring,
Insights, Payables, Ledger, Books, Reconciliation and Sales (27 of 28
passed; the one failure, in a Hiring sign-off chain that this script
does not use, is gap 11). Not verified: the opening film (needs a
graphics card in the browser), the phone layout, Arabic text (the
product itself says it has not been reviewed by a native speaker), and
any download file opened in another program.
