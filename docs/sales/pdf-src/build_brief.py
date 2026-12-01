import html
E=html.escape
def tbl(head,rows,widths):
    h=''.join(f'<th style="width:{w}%">{E(t)}</th>' for t,w in zip(head,widths))
    b=''
    for r in rows:
        b+='<tr>'+f'<td class="f">{r[0]}</td>'+''.join(f'<td>{c}</td>' for c in r[1:])+'</tr>'
    return f'<table><tr>{h}</tr>{b}</table>'
H=['Capability','What the demo shows','Benefit to the bank (the mechanism)']
W=[19,48,33]
def page(n,body):
    return f'<section class="page"><div class="top"><span>MubinFlow: what it gives a bank</span><span>MubinFlow demonstration, 1 December 2026</span></div>{body}<div class="foot"><span>Figures shown are from the MubinFlow demonstration company (fictional data).</span><span>Page {n} of 5</span></div></section>'
P1='''<h1>What MubinFlow gives a bank</h1>
<p class="sub">One place to prepare, check and sign off pay, keep the workforce record and see the month, with the controls a bank's own risk team will ask about.</p>
<h2>The buyer's problem</h2>
<ul>
<li><b>Pay goes out on trust.</b> A missing or mistyped account number can be found only when the file reaches the bank, after the run is prepared.</li>
<li><b>Money routes depend on people, not rules.</b> If one person can prepare, change and release pay, the control is a habit, not a mechanism.</li>
<li><b>Records live in separate places.</b> Permits and Emirates IDs, hiring budgets, leave, staff requests and the payroll journal sit in different tools, so nobody can show the whole month on one page.</li>
</ul>
<h2>The outcome, in bank terms</h2>
<ul>
<li>A pay run <b>cannot reach sign-off</b> while one person cannot be paid; a different person signs it off; each step is written to a tamper-evident trail.</li>
<li>Every pay figure <b>opens to its working</b>, so an executive, an auditor or a leaver can check it by hand.</li>
<li>HR records, permits, hiring budgets, leave, the service desk and the books <b>read from the same people and the same sign-offs</b>.</li>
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
<h2>The demo path that shows it</h2>
<table><tr><th style="width:12%">Order</th><th style="width:30%">Story</th><th>What the bank sees</th></tr>
<tr><td>1</td><td class="f">HR and payroll</td><td>Home, the two bank-detail fixes, the second person's sign-off, the salary file, a leaver's settlement.</td></tr>
<tr><td>2</td><td class="f">Finance ties</td><td>The sign-off posts journal PR-0001; trial balance; supplier bills; statement reconciliation.</td></tr>
<tr><td>3</td><td class="f">Hiring, HR records, service desk</td><td>Hiring budget and pipeline; documents expiring and PRO cases; the service desk and its limits.</td></tr>
<tr><td>4</td><td class="f">Executive and security</td><td>Executive dashboard, variance, audit-trail check, hide amounts, then the pilot proposal.</td></tr></table>
'''
P2='''<h2>Payroll and the salary file</h2>'''+tbl(H,[
['One answer to "can this month be paid?"','Home reads net pay <b>AED 933,730.94</b> to 31 people. "Why this number": gross AED 938,680.94 less deductions AED 4,950.00. At the start the file is AED 908,430.94 (30 people) and AED 25,300.00 is held for one person with no account.','Finance sees what can be paid and what is held, with the working, before anyone prepares a file.'],
['Bank-account checks before payday','An IBAN entered on Home is re-checked at once and a mistyped one is refused in plain words. Sign-off stays closed until all 31 pass. "Checks before pay" lists each check (bank details for everyone paid: all 31 IBANs pass).','A missing or mistyped account is found before the run, not after upload. A run is never paid in part.'],
['A salary file checked before it leaves','October file: 31 people, AED 933,730.94, 63 lines (31 salary, 31 allowance, 1 control), "No problems found in the file" and "Ready to upload".','The file reaches the bank already checked for layout and account numbers.'],
['Pay changes explained','October against September: net <b>-AED 19,669.06</b> with the reasons (leaver -22,141.93, joiner +5,787.10, loan deduction -4,950.00). Variance report: gross AED 14,719.06 lower, by cause. "Checks before pay": 3 people over the usual 10% or new, each with a reason.','An executive can explain a movement in pay in minutes, from the records, with no spreadsheet between.'],
['Leaver settlement with its working','James Whitfield: gratuity AED 173,928.08 plus unused leave AED 17,774.19 = <b>AED 191,702.27</b> so far. The working opens: 7 years 220 days of service, a day\'s basic wage AED 950.00, 21 then 30 days a year, the two-year limit not reached. Each rule shows its source or "Our working rule". Notice pay and other dues are added by HR on the settlement.','A settlement can be checked by hand and explained to the leaver; nothing is guessed, and what is missing is said.'],
['Run your current month beside the old one','Setup, "Compare old payroll": 12 people, 6 match exactly, 6 differ, each with a likely cause (for example a leaver paid the whole month by the old file).','Rollout risk is seen before any change-over: every difference is listed and the bank decides which side is right.'],
],W)+'''<h2>Controls and the audit trail</h2>'''+tbl(H,[
['Separation of duties','HR prepares October; the General manager signs off ("Sign-off recorded, Khalid Al Nuaimi, 27 October 2026 at 09:42"). HR cannot sign off its own run. "Who signs what" holds 15 request types, each routed to named roles in order (a salary certificate goes to the HR manager, then the General manager).','One person cannot prepare and release pay alone; the route for each request is written down, not remembered.'],
['A second step on money routes','Setup, "Second step": HR and the General manager choose which actions ask for a code again, including pay run sign-off and bank detail change.','Signing in once is not enough to change bank details or release a run, when the bank turns the step on.'],
['Other payments and corrections','A bonus, commission, reimbursement or rectification is an "Other payment" with its own sign-off, its own payment record and its own entries in the books; it never changes the month\'s payroll totals. "Corrections to this pay run" has its own sign-off.','Money paid outside the month is separate and traceable, and cannot quietly alter the month\'s figures.'],
['Tamper-evident audit trail','Audit trail: each entry is linked to the one before by a fingerprint. "Check the chain" reads "all entries fit" (61 entries once the October pay run is signed off); after one entry is edited it reads "Chain broken at entry 11".','An edit after the fact shows when the chain is checked. The check detects a change; it does not prevent one, and it is not a legal proof.'],
['Access reviewed; auditor read-only','Access review: last signed off 30 Sep 2026 by the General manager, 12 users checked, 1 role narrowed. Auditor access is read-only for a set time: it can read the audit trail and reports and cannot change any record, sign off or send a pay run, or see salary history or bank details.','Who can do what is reviewed and signed, and an outside reader holds no way to change anything.'],
],W)
P3='''<h2>HR records, documents and PRO</h2>'''+tbl(H,[
['Documents expiring','24 in the list: 4 expired, 8 within 30 days, 6 within 60, 6 within 90 (visas, labour cards, Emirates IDs, passports, medical insurance, licences, vehicles). Expired first.','No permit or document lapses unseen; HR sees what is most urgent first.'],
['PRO cases','8 cases, 2 waiting on HR, each with the PRO firm, the date needed by and its status (for example PRO-2026-0102, labour card renewal, needed by 1 November, waiting on HR). Setup names the outside PRO firm and what it handles: residence visa, labour card, Emirates ID, passport, medical insurance, establishment card.','One place for HR and the outside PRO; every case has an owner and a date.'],
['A PRO coordinator seat','The PRO coordinator signs in to a Home of their own: expiring documents needing action 18, PRO cases needing action 7, government cases 3, medical insurance. The seat opens visas, cards and government papers.','Accountability by role: the person who chases permits has the permit work in front of them.'],
['Letters from authorities','6 letters listed with owner, reply due date and status, overdue first (for example a routine inspection notice, overdue by 3 days).','A reply has an owner and a date and is not lost in an inbox.'],
['Certificates and letters','Salary certificate, proof of employment and bank letter each have a written sign-off route and a "ready in" time (2 working days for the salary certificate).','Staff requests follow a known route and time.'],
],W)+'''<h2>Leave and time</h2>'''+tbl(H,[
['Leave in two steps','An employee asks for 2 days; annual balance 22½ becomes 20½ while it waits. It goes to the line manager, then HR. The calendar shows how many of the team are already off.','Balances are right at once and cover is visible before the request is decided.'],
['Attendance and overtime','Attendance devices: 3 registered readers with a list of punches to match (2). The Executive dashboard flags overtime above the 2-hour daily limit ("Every minute is still paid").','Punch exceptions are matched by a person and overtime is checked before pay.'],
],W)+'''<h2>Hiring and talent budgets</h2>'''+tbl(H,[
['Budget for each position','First-year budget <b>AED 1,395,284.67</b>; committed AED 340,659.67; offered AED 759,600.00; left <b>AED 295,025.00</b>, over 5 positions. The General manager budgets; HR asks for changes; changes are signed off.','Every offer is made against a budget that shows what is left.'],
['A pipeline with owners','Pipeline board: Applied, Screening, Interview, Offer; each stage has an owner and a target in days, "late" flags and scorecards. The page says nothing moves or rejects anyone by itself.','Time in each stage is visible and a person decides every move.'],
['Offers and hiring reports','5 offer letters with their status. Reports: 38 days average time to hire (2 hires), 67% of answered offers accepted, stage conversion and sources. The Emiratisation block reads 14 of 30, 46.7%, against a target the bank sets itself; it is not a legal finding.','Executives see hiring speed and mix without asking for a report.'],
],W)
P4='''<h2>Service desk (customers and staff)</h2>'''+tbl(H,[
['Queues with owners','Queues: Customer service, Digital banking support, IT help, HR help. 11 open tickets, 3 not given to anyone, 2 close to the service limit, 2 past it. A demo clock moves time on to show limits warning and breaking.','Ownership and urgency are visible; an unowned ticket is counted, not buried.'],
['Service limits','Each ticket runs two clocks, first response and resolution, with a warning near the limit and automatic escalation. "Service limits met": first response 79% (11 of 14), resolution 86% (6 of 7), by queue and priority.','Management sees where limits are missed, by queue and by priority.'],
],W)+'''<h2>Insights for executives</h2>'''+tbl(H,[
['Executive dashboard','Net pay AED 933,730.94 (-AED 19,669.06 on September), gross AED 938,680.94, people paid 31, "Before sign-off: nothing stops pay, 6 to check" with each item in words, and cost per head by department.','The executive reads the same numbers as the pay run.'],
['Reports on request','"Ask for a report" matches your words to the report list ("variance for september"); nothing is written for you. Reports download as PDF, CSV or Excel. A board report and an owner brief page are in the library.','Questions are answered from live records, with the working one click away.'],
],W)+'''<h2>Finance and bookkeeping ties from payroll</h2>'''+tbl(H,[
['Payroll posts itself','When the General manager signs off, journal PR-0001 (AED 938,680.94) posts to the ledger. Trial balance: debits equal credits; 2110 Salaries payable AED 933,730.94; 5010 Salaries AED 627,290.32.','No retyping of payroll into the books.'],
['Supplier bills and payments','Six bills (2 paid, 2 booked, 1 declined, 1 draft). A different person signs each bill and each payment batch (PB-0001, AED 5,250.00, "Account statement confirms").','The same separation of duties applies to supplier money.'],
['Statement reconciliation','October statement: matched 31 of 38 lines, 6 exceptions; "Accept all 5 proposals" leaves 1. Nothing posts or pays without sign-off.','Exceptions are listed with a proposal each and can be traced.'],
],W)+'''<h2>Privacy and access</h2>'''+tbl(H,[
['Hide amounts','One switch in the top bar masks every figure on screen ("Amount hidden").','Safe to present or share a screen in a room.'],
['Access by role','Each person sees what the job allows. The IT manager sees connections, API keys, data import and the audit chain, with no pay amounts; a pay page opens "This page is for HR".','IT administers the system without seeing salaries.'],
['Data location is the bank\'s statement','Data residency records the company\'s own hosting choice (hosted in the UAE by the provider it chooses, or on its own server), who recorded it and when. It does not move or check data.','The hosting decision is the bank\'s, in writing, not our assertion.'],
['A security review page','Security review maps the controls banks usually ask about to the evidence behind each one, and states plainly that it is an in-house review, not a certification.','The bank\'s security team can test each control against the evidence listed.'],
],W)
P5='''<h2>Also available, for upselling</h2>
<table><tr><th style="width:24%">Module</th><th style="width:46%">What the demo shows</th><th>Label</th></tr>
<tr><td class="f">CRM and sales</td><td>Open pipeline AED 579,000.00 and weighted forecast AED 380,550.00; a quotation is signed off by a second person before it is sent.</td><td>Shown in the demo</td></tr>
<tr><td class="f">Purchase and inventory</td><td>For the bank's own procurement: requisition, quotes, order, goods received and a bill matched against both; a bill priced above the order is flagged and needs a named person and a reason to hand over. Stock valued at AED 12,120.00.</td><td>Shown in the demo</td></tr>
<tr><td class="f">Marketing</td><td>For the bank's own campaigns; not part of the demonstration.</td><td>Available at handover</td></tr></table>
<h2>The proposal: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference between the two runs and its likely cause, so the decision rests on your own numbers. You also choose one more area to try, such as finance or hiring, and at the end you decide whether to go further.
<ul style="margin-top:1.5mm"><li><b>What you provide:</b> a named sponsor, one HR or payroll contact, your staff structure and sign-off routes, one past month of payroll output from your current system at the masking level you are comfortable with.</li>
<li><b>What you receive:</b> the difference list with causes; your sign-off routes set up and shown working; the second area run on your structure; a short written summary for your decision.</li>
<li><b>Records:</b> the pilot uses sample or masked records. Real staff and pay records are introduced once your hosting choice is recorded in writing.</li></ul></div>
<h2>What a bank can ask MubinFlow to show</h2>
<ul>
<li>A pay run with one missing account number: sign-off stays closed and the person held out is named.</li>
<li>Pay prepared by one person and signed off by another, with the entry in the audit trail and the chain check.</li>
<li>A leaver's settlement opened step by step, with the source of each rule.</li>
<li>A permit renewal handled as a PRO case, with the PRO coordinator's own Home.</li>
<li>The executive dashboard and the journal that payroll posts to the books.</li>
</ul>
<h2>In summary</h2><ul><li>Pay that cannot be released with an unpayable account, and that no single person releases alone.</li><li>Every figure opens to its working, and every action leaves an entry that can be checked.</li><li>HR, permits, hiring budgets, the service desk and the books read from the same record.</li><li>A pilot on your own structure, run beside your current system, decided on your own numbers.</li></ul><p class="small">Commercial terms are discussed with the bank after it has seen the pilot. Figures are from the MubinFlow demonstration company and are fictional.</p>'''
pages=[P1,P2,P3,P4,P5]
doc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>What MubinFlow gives a bank</title><link rel="stylesheet" href="style.css"></head><body>'+''.join(page(i+1,p) for i,p in enumerate(pages))+'</body></html>'
open('/home/user/HR-Payroll/docs/sales/pdf-src/brief.html','w').write(doc)
print('ok',len(doc))
