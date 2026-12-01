def tbl(rows):
    head='<tr><th style="width:14%">Topic</th><th style="width:34%">MubinFlow: shown in the demonstration</th><th style="width:32%">Keka: as described on its public pages</th><th style="width:20%">Ask each vendor to show</th></tr>'
    b=''
    for r in rows:
        b+=f'<tr><td class="f">{r[0]}</td><td class="sh">{r[1]}</td><td class="kk">{r[2]}</td><td>{r[3]}</td></tr>'
    return '<table>'+head+b+'</table>'
def page(n,body):
    return f'<section class="page"><div class="top"><span>MubinFlow compared with Keka</span><span>MubinFlow demonstration, 1 December 2026</span></div>{body}<div class="foot"><span>Keka statements: Keka\'s public pages, read 1 December 2026 (page 5). MubinFlow figures: fictional demonstration company.</span><span>Page {n} of 5</span></div></section>'
P1="""<h1>MubinFlow compared with Keka</h1>
<p class="sub">Why a UAE bank can choose MubinFlow for HR and payroll: controls that are shown on screen, and a record that reaches the books.</p>
<h2>What a bank needs from an HR and payroll platform</h2>
<ul>
<li>A pay run that <b>cannot be released</b> while one person cannot be paid, and that no single person can prepare and release alone.</li>
<li>Every figure that can be <b>explained</b> to an executive, an auditor or a leaver, from the record.</li>
<li>HR records, permits, hiring budgets and the service desk in <b>one place</b>, tied to the books, with access limited by role.</li>
</ul>
<h2>The proof, in the demonstration</h2>
<div class="fig">
<div><b>AED 933,730.94</b><span>Net pay to 31 people. Sign-off stays closed while one account is missing or mistyped.</span></div>
<div><b>AED 25,300.00</b><span>Held out for one person with no account, named on Home, until the bank detail is fixed.</span></div>
<div><b>AED 938,680.94</b><span>Payroll journal PR-0001, posted to the ledger when the General manager signs off.</span></div>
<div><b>AED 191,702.27</b><span>A leaver's settlement, opened step by step with the source of each rule.</span></div>
<div><b>AED 295,025.00</b><span>Hiring budget left, after AED 340,659.67 committed and AED 759,600.00 offered.</span></div>
<div><b>8 PRO cases</b><span>Permit renewals with an outside firm and a PRO coordinator's own Home.</span></div>
</div>
<h2>Five reasons MubinFlow fits a bank</h2>
<table><tr><th style="width:4%">#</th><th style="width:30%">Reason</th><th>What you see in the MubinFlow demonstration</th></tr>
<tr><td>1</td><td class="f">Pay cannot be released with an unpayable account</td><td>Every IBAN is checked as it is entered; sign-off opens only when all 31 pass; "Checks before pay" lists each check.</td></tr>
<tr><td>2</td><td class="f">No single person moves money</td><td>HR prepares and the General manager signs off; bonuses, commissions and corrections each carry their own sign-off; the bank can ask for a code again on pay run sign-off and bank detail changes.</td></tr>
<tr><td>3</td><td class="f">Payroll and the books agree</td><td>Sign-off posts journal PR-0001; the trial balance shows debits equal to credits, including 2110 Salaries payable AED 933,730.94.</td></tr>
<tr><td>4</td><td class="f">Customers and staff on one service desk</td><td>Queues for Customer service, Digital banking support, IT help and HR help, each ticket with a first-response and a resolution clock.</td></tr>
<tr><td>5</td><td class="f">Permits handled as cases</td><td>PRO cases with the PRO firm, date needed by and status, and a PRO coordinator seat that shows expiries, cases and letters from authorities.</td></tr></table>
<p class="small">The pages that follow set each topic beside what Keka's own public pages say, with the page and date. Where Keka describes the same capability, the table says so and the last column names what to ask each vendor to show.</p>"""
P2="<h2>Payroll and controls</h2>"+tbl([
['Salary file and account checks','File for October: 31 people, AED 933,730.94, 63 lines, "No problems found in the file". An IBAN is checked as it is entered; a mistyped one is refused in plain words; sign-off stays closed until all 31 pass; the person held out is named (AED 25,300.00).','WPS SIF files with built-in validations [K2]; automated checks before payroll is finalised for missing statutory deductions, incorrect salary components and policy conflicts [K3].','A run with one bad account number: what stops it and who is told.'],
['Who releases pay','HR prepares October; the General manager signs off (HR cannot sign off its own run). "Who signs what" holds 15 request routes. The bank chooses which actions ask for a code again, including pay run sign-off and bank detail change.','A maker-checker approval chain with designated approvers for payroll lock, salary or bonus changes and payroll setting changes; the initiator can withdraw before an approver acts [K7].','Which actions need a second person, and whether a bank detail change is one of them.'],
['Money outside the month','An "Other payment" (bonus, commission, reimbursement, rectification) has its own sign-off, payment record and books entries; run corrections have their own sign-off. Neither changes the month\'s totals.','Off-cycle payroll for bonuses, commissions, reimbursements and termination payouts, so that they "don\'t interfere with your regular payroll schedule" [K8].','Who signs an out-of-cycle payment and where it appears in the books.'],
['Settlement with its working','Leaver AED 191,702.27 = gratuity AED 173,928.08 + unused leave AED 17,774.19. The working opens: service 7 years 220 days, day rate AED 950.00, 21 then 30 days a year, the limit; each rule shows its source.','Gratuity calculated automatically from tenure, salary structures, nationality and contract terms, and tracked through employment [K2].','A settlement opened step by step.'],
['Explaining a change in pay','October against September -AED 19,669.06 with three reasons (leaver -22,141.93, joiner +5,787.10, loan deduction -4,950.00); a variance report by cause.','Payroll analytics that show what moved cost each run: hires, exits, overtime, raises and deductions by department (a US payroll page) [K11].','October against September, by person and by cause.'],
['Audit trail','Every entry is linked to the one before by a fingerprint. "Check the chain" reads "all entries fit" (61 entries once the October pay run is signed off); after one entry is edited it reads "Chain broken at entry 11".','A complete audit trail and audit-ready payroll records [K3].','Edit an entry and run the check.'],
['Switching over','"Compare old payroll": 12 people, 6 match exactly, 6 differ, each difference with a likely cause.','Parallel payroll runs as part of guided set-up [K2].','Your own past month beside your current run.'],
])
P3="<h2>HR records, permits and time</h2>"+tbl([
['Documents and expiries','Documents expiring: 24 listed (4 expired, 8 within 30 days, 6 within 60, 6 within 90): visas, labour cards, Emirates IDs, passports, insurance, licences; expired first. Salary certificate, proof of employment and bank letter follow written sign-off routes.','Employee records and visa and Emirates ID documents in one place; tracking of Emirates ID, residence visa, work permit and labour card expiries [K1]; visa tracking, cancellation workflows and alerts [K10].','Expired documents first, and who owns each.'],
['PRO cases','8 cases, 2 waiting on HR, each with the PRO firm, date needed by and status (PRO-2026-0102, labour card renewal, needed by 1 November). Setup names the PRO firm and what it handles. The PRO coordinator has a Home of their own: 18 documents needing action, 7 PRO cases, 3 government cases.','Searches of keka.com and help.keka.com on 1 December 2026 for a PRO case workflow returned the visa-tracking pages above [K10], not a case workflow with an outside firm.','A renewal followed as a case, from HR to the PRO firm and back.'],
['Emirati share','14 of 30, 46.7% on the recruiting reports, against the target the bank sets.','Live Emiratization ratios reported against quota targets [K1].','The ratio and the target it is read against.'],
['Leave','A request for 2 days: annual balance 22½ becomes 20½ while it waits; it goes to the line manager, then HR; the calendar shows who else is off.','Leave, overtime and Ramadan hours applied automatically [K1].','A request from the employee to the booked leave.'],
['Hiring budget','First-year AED 1,395,284.67 over 5 positions: committed AED 340,659.67, offered AED 759,600.00, left AED 295,025.00. The General manager budgets; HR asks for changes; changes are signed off.','A cost attached to every planned role; hiring limits per team or manager; the next requisition, job, offer or employee addition is blocked when the limit is reached [K9].','Committed, offered and left for each position.'],
['Pipeline and reports','Stages with owners, target days, late flags and scorecards; 38 days average time to hire (2 hires), 67% of answered offers accepted; nothing moves or rejects anyone by itself.','A live funnel of applications, screenings, interviews, offers and drop-offs [K5].','Time in each stage, and who decides each move.'],
])
P4="<h2>Service, insight, books and access</h2>"+tbl([
['Service desk','Queues: Customer service, Digital banking support, IT help, HR help. 11 open tickets, 3 not given to anyone; two clocks per ticket with a warning near the limit and escalation; "Service limits met" by queue and priority.','Automatic classification and assignment; first-response and resolution SLAs per category; escalation before an SLA is breached; dashboards per department head. Scope: HR, IT, Finance and Admin queries [K6].','A customer-facing queue and its service limits.'],
['Executive view','Executive dashboard: net AED 933,730.94, gross AED 938,680.94, 31 paid, "nothing stops pay, 6 to check" in words; board report and owner brief; reports download as PDF, CSV or Excel.','An AI assistant that answers questions across payroll, attendance, hiring and performance and cites the record behind each number [K1].','The executive\'s view on the morning of pay day.'],
['Books from payroll','Sign-off posts PR-0001 (AED 938,680.94); trial balance debits equal credits; supplier bills and payment batches each signed by a second person; October statement matched 31 of 38 lines, 6 exceptions listed.','Integration with an accounting stack to keep payroll runs, tax liabilities and workforce costs aligned with the books [K2]; tools such as Xero are named [K1].','Where a pay run appears in the ledger, and when.'],
['Access and privacy','One switch masks every figure on screen. The IT manager sees connections, API keys and the audit chain with no pay amounts. Access review: last signed off 30 Sep 2026, 12 users checked, 1 role narrowed. A read-only auditor seat for a set time.','Secure role-based access controls, described for payroll software generally on the payroll page [K2].','What an administrator or an outside auditor can and cannot see.'],
['Data location','Data residency records the bank\'s own hosting choice (hosted in the UAE by the provider it chooses, or on its own server), who recorded it and when.','Local payroll data hosting [K2].','The hosting choice, in writing.'],
['Breadth','CRM and sales (open pipeline AED 579,000.00) and purchase and inventory (requisition to matched bill) are in the demonstration; Marketing is available at handover.','Performance management and project operations [K1]; integrations with tools such as Salesforce, Jira, Xero and Stripe [K1].','The modules the bank would use beyond HR.'],
])
P5="""<h2>The proposal: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference and its likely cause, so the decision rests on your own numbers. You choose one more area to try, such as finance or hiring, and at the end you decide whether to go further. The pilot uses sample or masked records; real records are introduced once your hosting choice is recorded in writing. Commercial terms are discussed after you have seen the pilot.</div>
<h2>Keka sources, read on 1 December 2026</h2>
<table><tr><th style="width:6%">Tag</th><th style="width:46%">Page</th><th>Last modified; how it was read</th></tr>
<tr><td>K1</td><td>keka.com/ae</td><td>17 Nov 2026; text from a copy cached on 29 Nov 2026</td></tr>
<tr><td>K2</td><td>keka.com/ae/payroll-software</td><td>10 Sep 2026; opened 1 Dec 2026</td></tr>
<tr><td>K3</td><td>keka.com/ae/payroll-compliance</td><td>10 Sep 2026; opened 1 Dec 2026</td></tr>
<tr><td>K5</td><td>keka.com/hiring-software</td><td>17 Nov 2026; opened 1 Dec 2026</td></tr>
<tr><td>K6</td><td>keka.com/helpdesk</td><td>17 Nov 2026; opened 1 Dec 2026</td></tr>
<tr><td>K7</td><td>help.keka.com: Approval Workflow (Maker-Checker) for Payroll Finalisation</td><td>Help-centre article; opened 1 Dec 2026</td></tr>
<tr><td>K8</td><td>help.keka.com: Introducing Off-Cycle Payroll</td><td>Help-centre article; opened 1 Dec 2026</td></tr>
<tr><td>K9</td><td>keka.com/workforce-planning</td><td>22 Oct 2026; opened 1 Dec 2026</td></tr>
<tr><td>K10</td><td>keka.com/blog: Grace period after visa cancellation in UAE</td><td>Search-result excerpt, 1 Dec 2026</td></tr>
<tr><td>K11</td><td>keka.com/us/payroll-analytics (a US page)</td><td>Search-result excerpt, 1 Dec 2026</td></tr></table>
<p class="small">Keka statements are Keka's own public statements, quoted or closely paraphrased; its product was not used and its pages can change. MubinFlow statements describe what the demonstration shows on its fictional company. No prices are compared and nothing here states that either product or any file has been accepted by an authority or a bank.</p>"""
pages=[P1,P2,P3,P4,P5]
doc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Keka</title><link rel="stylesheet" href="style.css"><style>html{font-size:10.3pt} th{font-size:9pt}</style></head><body>'+''.join(page(i+1,p) for i,p in enumerate(pages))+'</body></html>'
open('/home/user/HR-Payroll/docs/sales/pdf-src/compare.html','w').write(doc)
print('ok')
