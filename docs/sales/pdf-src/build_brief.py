import html
def tbl(rows,head=('Capability','What the demonstration shows','Benefit to the bank (the mechanism)'),w=(17,50,33)):
    h=''.join(f'<th style="width:{x}%">{t}</th>' for t,x in zip(head,w))
    b=''.join('<tr><td class="f">'+r[0]+'</td>'+''.join(f'<td>{c}</td>' for c in r[1:])+'</tr>' for r in rows)
    return f'<table><tr>{h}</tr>{b}</table>'
def page(n,body):
    return f'<section class="page pg{n}"><div class="top"><span>MubinFlow: what it gives a bank</span><span>MubinFlow demonstration, 1 December 2026</span></div>{body}<div class="foot"><span>Figures shown are from the MubinFlow demonstration company (fictional data).</span><span>Page {n} of 5</span></div></section>'
P1='''<h1>What MubinFlow gives a bank</h1>
<p class="sub">One place to prepare, check and sign off pay, keep the workforce record and see the month, with the controls a bank's own risk team will ask about.</p>
<h2>The buyer's problem</h2>
<ul>
<li><b>Pay goes out on trust.</b> A missing or mistyped account number can be found only when the file reaches the bank, after the run is prepared.</li>
<li><b>Money routes depend on people, not rules.</b> If one person can prepare, change and release pay, the control is a habit, not a mechanism.</li>
<li><b>Records live in separate places.</b> Permits and Emirates IDs, hiring budgets, leave and shifts, staff requests and the payroll journal sit in different tools, so nobody can show the whole month on one page.</li>
</ul>
<h2>The outcome, in bank terms</h2>
<ul>
<li>A pay run <b>cannot reach sign-off</b> while one person cannot be paid; a different person signs it off; each step is written to a tamper-evident trail.</li>
<li>Every pay figure <b>opens to its working</b>, so an executive, an auditor or a leaver can check it by hand.</li>
<li>HR records, permits, shifts, hiring budgets, the service desk and the books <b>read from the same people and the same sign-offs</b>.</li>
</ul>
<h2>Proof, shown in the demonstration</h2>
<div class="fig">
<div><b>AED 933,730.94</b><span>Net pay, 31 people (Home)</span></div>
<div><b>AED 938,680.94</b><span>Gross pay; less AED 4,950.00 deductions</span></div>
<div><b>AED 908,430.94</b><span>In the file for 30 people; AED 25,300.00 held for 1</span></div>
<div><b>-AED 19,669.06</b><span>October against September, with the reasons</span></div>
<div><b>AED 191,702.27</b><span>Leaver settlement, with its working</span></div>
<div><b>4</b><span>Decisions waiting for HR on Home</span></div>
</div>
<div class="box"><b>How to read this document.</b> Every capability named here opens on screen in the MubinFlow demonstration; the middle column says which screen and what it reads. The right-hand column says what the capability does for the bank and how: it describes a mechanism, not a saving, and no percentage or price is claimed. MubinFlow prepares and checks the salary file; the bank uploads it.</div>
<h2>Coverage</h2>
<p>MubinFlow covers HR and payroll, leave and time, hiring, the service desk, finance and the books, purchasing, sales and reports on one set of people and one set of sign-offs. This document covers the parts a bank uses most; every one of them can be opened in the demonstration.</p>'''
P2='<h2>Payroll and the salary file</h2>'+tbl([
['One answer to "can this month be paid?"','Home reads net pay <b>AED 933,730.94</b> to 31 people; "Why this number": gross AED 938,680.94 less deductions AED 4,950.00. At the start AED 25,300.00 is held for one person with no account.','Finance sees what can be paid and what is held, with the working, before a file is prepared.'],
['Bank-account checks before payday','An IBAN is re-checked as it is entered; a mistyped one is refused in plain words. Sign-off stays closed until all 31 pass; "Checks before pay" lists each check.','A bad account is found before the run, not after upload. A run is never paid in part.'],
['A checked salary file','October file: 31 people, AED 933,730.94, 63 lines (31 salary, 31 allowance, 1 control), "No problems found in the file" and "Ready to upload".','The file reaches the bank already checked for layout and account numbers.'],
['Pay changes explained','October against September <b>-AED 19,669.06</b> (leaver -22,141.93, joiner +5,787.10, loan deduction -4,950.00). Variance report: gross AED 14,719.06 lower, by cause. 3 people over the usual 10% or new, each with a reason.','An executive explains a movement in pay in minutes, from the records.'],
['Leaver settlement with its working','James Whitfield: gratuity AED 173,928.08 + unused leave AED 17,774.19 = <b>AED 191,702.27</b>. The working opens: 7 years 220 days, day rate AED 950.00, 21 then 30 days a year, the limit; each rule shows its source. Notice pay and other dues are added by HR on the settlement.','A settlement can be checked by hand and explained to the leaver.'],
['Compare old payroll','Setup: 12 people, 6 match exactly, 6 differ, each with a likely cause (for example a leaver paid the whole month by the old file).','Rollout risk is seen before change-over; the bank decides which side is right.'],
])+'<h2>Payroll depth</h2>'+tbl([
['Gratuity liability by date','Reports, "Gratuity by date": the end-of-service liability for all people at 27 October 2026 is <b>AED 1,793,441.10</b>, with each person\'s start, end and change over any range. The page also shows this month\'s accrual charge (AED 23,943.92) and says plainly that it is not posted while the posting setting is off.','Finance reads the liability on any date, from the same rules as each settlement.'],
['Recurring and unit pay','Pay elements: quarterly, half-yearly, yearly or two-yearly earnings; pay per unit (site visits); air-ticket allowance; basic from an agreed gross. A next-run preview adds the lines to the same payslip.','Pay that is not monthly is set once, previewed, and not retyped each run.'],
['Mid-month changes and deduction basis','A salary change inside the month can be flagged or pro-rated by days, with both rates shown. Each deduction type can be taken from basic, gross or net, and the basis prints on the payslip line.','Changes inside a month and deductions are explained line by line.'],
['Selective payment','Pay part of a net now and hold the rest, with one or two sign-offs. A split is set by one person or, if the company chooses, by two; the payment file pays only the part now.','A part-payment follows a written sign-off rule and the rest stays held until it is released.'],
['Bulk settlements and attendance in pay','Bulk final settlements run a file of leavers by the same rules as one; a resettlement run pays balances on its own and never changes the month\'s pay run. Attendance in pay: short days and extra hours are flags until the company chooses to price them, with the cut-off day applied.','Many exits close consistently; attendance affects pay only by the bank\'s own policy.'],
])
P3='<h2>Controls and the audit trail</h2>'+tbl([
['Separation of duties','HR prepares October; the General manager signs off ("Sign-off recorded, Khalid Al Nuaimi, 27 October 2026 at 09:42"). HR cannot sign off its own run. "Who signs what" holds 15 request types, each routed to named roles in order.','One person cannot prepare and release pay alone; each route is written down.'],
['A second step on money routes','Setup, "Second step": HR and the General manager choose which actions ask for a code again, including pay run sign-off and bank detail change.','Signing in once is not enough to change bank details or release a run, when the bank turns the step on.'],
['Other payments and corrections','A bonus, commission, reimbursement or rectification is an "Other payment" with its own sign-off, payment record and books entries; "Corrections to this pay run" is signed off along the run\'s chain. Neither changes the month\'s totals.','Money paid outside the month is separate and traceable.'],
['Tamper-evident audit trail','Each entry is linked to the one before by a fingerprint. "Check the chain" reads "all entries fit" (61 entries once the October pay run is signed off); after one entry is edited it reads "Chain broken at entry 11".','An edit after the fact shows when the chain is checked. The check detects a change; it does not prevent one, and is not a legal proof.'],
['Access reviewed; auditor read-only','Access review: last signed off 30 Sep 2026 by the General manager, 12 users checked, 1 role narrowed. An auditor seat is read-only for a set time: it can read the audit trail and reports and cannot change a record, sign off or send a pay run, or see bank details.','Who can do what is reviewed and signed; an outside reader cannot change anything.'],
])+'<h2>HR records, documents and PRO</h2>'+tbl([
['Documents expiring','24 in the list: 4 expired, 8 within 30 days, 6 within 60, 6 within 90 (visas, labour cards, Emirates IDs, passports, insurance, licences). Expired first.','No permit or document lapses unseen.'],
['PRO cases and the PRO coordinator','8 cases, 2 waiting on HR, each with the PRO firm, date needed by and status (PRO-2026-0102, labour card renewal, needed by 1 November). Setup names the firm and what it handles. The PRO coordinator has a Home of their own: 18 documents needing action, 7 PRO cases, 3 government cases.','One place for HR and the outside PRO; accountability by role.'],
['Letters, certificates, back from leave','6 letters from authorities with owner and reply date, overdue first. Salary certificate, proof of employment and bank letter follow written routes. "Back from long leave" lists people on leave of 14 days or more and HR\'s record of the return.','Replies and returns have an owner and a date.'],
])
P4='<h2>Leave and time</h2>'+tbl([
['Leave in two steps','An employee asks for 2 days; annual balance 22½ becomes 20½ while it waits; it goes to the line manager, then HR; the calendar shows who else is off.','Balances are right at once and cover is visible before the decision.'],
['Shifts and rosters','Patterns library: fixed day, rotating (early, day, late over 3 weeks), split and night; an 8-week roster across Head office, Khalidiya and Al Ain; coverage, open shifts and swaps; Ramadan dates set once.','Branch rosters follow rules and coverage gaps show before the week starts.'],
['Comp-off and attendance','Comp-off ledger: days earned on a public holiday or rest day from the punches, with an expiry date; it changes no pay or leave balance. Attendance devices: 3 registered readers, 2 punches to match. Overtime above the 2-hour daily limit is flagged.','Earned days are tracked with an expiry; punch exceptions are matched by a person.'],
['Work-from-home agent','Each person decides for themselves; HR sees daily totals only, never the hour-by-hour detail. The agent records daily totals only. Never captured: screenshots, keystrokes, page contents, window titles, web addresses, camera or microphone.','Activity counts are available without watching people.'],
])+'<h2>Hiring and talent budgets</h2>'+tbl([
['Budget for each position','First-year budget <b>AED 1,395,284.67</b> over 5 positions: committed AED 340,659.67, offered AED 759,600.00, left <b>AED 295,025.00</b>. The General manager budgets; HR asks for changes; changes are signed off.','Every offer is made against a budget that shows what is left.'],
['Pipeline, CV reader and ranking','Stages with owners, target days, late flags and scorecards; 38 days average time to hire (2 hires), 67% of answered offers accepted. A CV reader writes each fixed rule beside its result; ranking weights add to 100 and each total opens to points by criterion; interview slots come from the panel\'s own schedules.','A person decides every move, and the ranking can be explained to a candidate or an auditor.'],
])+'<h2>Service desk (customers and staff)</h2>'+tbl([
['Queues and service limits','Queues: Customer service, Digital banking support, IT help, HR help. 11 open tickets, 3 not given to anyone, 2 close to the limit. Two clocks per ticket with a warning and automatic escalation; "Service limits met": first response 79% (11 of 14), resolution 86% (6 of 7).','Ownership and urgency are visible; management sees service limits by queue and priority.'],
])
P5='<h2>Insights, books and access</h2>'+tbl([
['Executive dashboard and reports','Net AED 933,730.94 (-AED 19,669.06 on September), gross AED 938,680.94, 31 paid, "nothing stops pay, 6 to check" in words, cost per head by department. "Ask for a report" matches your words to the library; reports download as PDF, CSV or Excel.','The executive reads the same numbers as the pay run.'],
['Payroll posts itself','At sign-off, journal PR-0001 (AED 938,680.94) posts to the ledger; trial balance debits equal credits (2110 Salaries payable AED 933,730.94). Six supplier bills and payment batches are each signed by a second person; October statement matched 31 of 38 lines.','No retyping of payroll into the books; the same separation of duties on supplier money.'],
['Privacy and access','One switch masks every figure on screen. The IT manager sees connections, API keys and the audit chain with no pay amounts. Data residency records the bank\'s own hosting choice, who recorded it and when. A security review page maps controls to their evidence and states it is an in-house review, not a certification.','Salaries stay with those who need them; the hosting decision is the bank\'s, in writing.'],
])+'''<h2>Also available, for upselling</h2>
<table><tr><th style="width:24%">Module</th><th style="width:56%">What the demonstration shows</th><th>Label</th></tr>
<tr><td class="f">CRM and sales</td><td>Open pipeline AED 579,000.00, weighted forecast AED 380,550.00; a quotation is signed off by a second person.</td><td>Shown in the demo</td></tr>
<tr><td class="f">Purchase and inventory</td><td>For the bank's own procurement: requisition, quotes, order, goods received, a bill matched against both; stock valued at AED 12,120.00.</td><td>Shown in the demo</td></tr></table>
<h2>The proposal: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference and its likely cause, so the decision rests on your own numbers. You choose one more area to try, such as finance or hiring, and at the end you decide whether to go further.
<ul style="margin-top:1.2mm"><li><b>You provide:</b> a named sponsor, one HR or payroll contact, your staff structure and sign-off routes, one past month of payroll output at a masking level you are comfortable with.</li>
<li><b>You receive:</b> the difference list with causes; your sign-off routes set up and working; the second area on your structure; a short written summary.</li>
<li><b>Records:</b> sample or masked records first; real records once your hosting choice is recorded in writing.</li></ul></div>
<p class="small">Commercial terms are discussed with the bank after it has seen the pilot.</p>'''
pages=[P1,P2,P3,P4,P5]
doc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>What MubinFlow gives a bank</title><link rel="stylesheet" href="style.css"><style>html{font-size:9.2pt} th{font-size:8.5pt} .pg1{font-size:11.6pt} .pg3,.pg4,.pg5{font-size:10.2pt} .pg1 h2{margin-top:4.5mm} .pg1 .fig b{font-size:15pt}</style></head><body>'+''.join(page(i+1,p) for i,p in enumerate(pages))+'</body></html>'
open('/home/user/HR-Payroll/docs/sales/pdf-src/brief.html','w').write(doc)
print('ok')
