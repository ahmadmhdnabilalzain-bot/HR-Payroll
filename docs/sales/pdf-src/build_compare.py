def tbl(rows):
    head='<tr><th style="width:15%">Topic</th><th style="width:33%">MubinFlow: open this screen</th><th style="width:34%">Keka: as described on its public pages and help centre</th><th style="width:18%">Ask each vendor to show</th></tr>'
    b=''.join(f'<tr><td class="f">{r[0]}</td><td class="sh">{r[1]}</td><td class="kk">{r[2]}</td><td>{r[3]}</td></tr>' for r in rows)
    return '<table>'+head+b+'</table>'
def page(n,body):
    return f'<section class="page"><div class="top"><span>MubinFlow compared with Keka</span><span>MubinFlow demonstration, 1 December 2026</span></div>{body}<div class="foot"><span>Keka: public pages and help centre, read 1 December 2026 (page 5). MubinFlow figures: fictional demonstration company.</span><span>Page {n} of 5</span></div></section>'
P1="""<h1>MubinFlow compared with Keka</h1>
<p class="sub">One platform for a UAE bank's people, pay, service desk and books, with the controls a bank's risk team tests, each shown on screen.</p>
<h2>What a bank needs from an HR and payroll platform</h2>
<ul>
<li>A pay run that <b>cannot be released</b> while one person cannot be paid, and that no single person releases alone.</li>
<li>Controls an auditor can <b>test</b>: separation of duties, a fresh code on money routes, a trail that shows tampering.</li>
<li>HR, permits, the service desk and the books on <b>one record</b>, with access limited by role.</li>
</ul>
<h2>Where the demonstration shows more</h2>
<table><tr><th style="width:4%">#</th><th style="width:25%">Difference</th><th style="width:36%">MubinFlow: what you see, with numbers</th><th>Keka: what its pages describe</th></tr>
<tr><td>1</td><td class="f">Breadth: books and purchasing inside the platform</td><td>111 product modules in the stage-1 build; 440 screens opened in testing. Trial balance AED 1,222,095.94 over 26 accounts; requisition to matched bill.</td><td>Six product areas listed: HR records, payroll, hiring, time and attendance, performance, project operations [K1]. Accounting is by integration [K2, K12].</td></tr>
<tr><td>2</td><td class="f">A tamper-evident audit chain you can test</td><td>"Check the chain" reads "all entries fit"; after one entry is edited it reads "Chain broken at entry 11".</td><td>Audit logs record what changed, who changed it and when [K13].</td></tr>
<tr><td>3</td><td class="f">A fresh code before a money action the bank chooses</td><td>"Second step": pay run sign-off and bank detail change can each ask for a code again.</td><td>Two-factor authentication at login [K14]; bank verification that resets when bank details change [K15].</td></tr>
<tr><td>4</td><td class="f">A read-only outside auditor seat</td><td>Auditor access for a set time: reads the audit trail and reports; cannot change a record or sign off.</td><td>Support-access logs for Keka's own staff [K16]; an outside auditor seat did not appear in searches.</td></tr>
<tr><td>5</td><td class="f">Permits as PRO cases with an outside firm</td><td>8 PRO cases, 2 waiting on HR; a PRO coordinator seat with its own Home (18 documents needing action).</td><td>Visa tracking, cancellation workflows and alerts [K10]; expiry tracking [K1].</td></tr>
<tr><td>6</td><td class="f">Customer and staff tickets on one desk</td><td>Queues: Customer service, Digital banking support, IT help, HR help; 11 open tickets; first response 79% (11 of 14) within limit.</td><td>HR, IT, Finance and Admin queries, with SLAs and escalation [K6].</td></tr></table>
"""
P1=P1.replace('K22','K22')
P2="<h2>Breadth, and a tamper-evident audit chain</h2>"+tbl([
['Finance and bookkeeping ties','Sign-off posts journal PR-0001 (AED 938,680.94). Trial balance <b>AED 1,222,095.94</b> over 26 accounts, debits equal credits; 2110 Salaries payable AED 933,730.94, 5010 Salaries AED 627,290.32. Six supplier bills (2 paid, 2 booked), payment batch PB-0001 AED 5,250.00 signed by a second person; October statement matched 31 of 38 lines, 6 exceptions with proposals.','Integration with an accounting stack to keep payroll runs, tax liabilities and workforce costs aligned with the books [K2]; journal vouchers generated each month for an accounting integration [K12]. Searches of keka.com and help.keka.com on 1 December 2026 for a general ledger, trial balance and chart of accounts returned integration pages, not a ledger inside Keka.','Where a pay run appears in the ledger, and the trial balance that results.'],
['Purchase and inventory','Requisition, quotes compared, order signed off by value, goods received in parts and a bill matched against both. PO-0002 AED 3,570.00 partly received; open commitment AED 3,400.00. Stock valued at AED 12,120.00, weighted average cost.','Searches of keka.com and help.keka.com for purchase orders, goods received and inventory returned only job postings hosted on Keka\'s careers pages, no product description.','A purchase order from requisition to matched bill.'],
['Breadth in one line','HR and payroll, time, hiring, service desk, finance ties, purchasing, sales, executive reports, access and audit: 111 product modules in the stage-1 build.','HR records, payroll, hiring, time and attendance, performance management and project operations [K1].','The module list the bank would use, on screen.'],
['Tamper-evident audit chain','Audit trail: every entry is linked to the one before by a fingerprint. "Check the chain" reads "all entries fit" (61 entries once the October pay run is signed off); after one entry is edited it reads "Chain broken at entry 11". The check detects a change; it does not prevent one.','Audit logs record what was changed, who made the change and when [K13]. A check that shows the log itself has been altered is not described in the excerpts read.','Edit an entry, then run the check.'],
])
P3="<h2>Controls and permits</h2>"+tbl([
['A fresh code on money routes','Setup, "Second step": HR and the General manager choose which actions ask for a code again, including pay run sign-off and bank detail change. "Who signs what" routes 15 request types to named roles.','Two-factor authentication when logging in [K14]; employee bank verification, which resets to Not Initiated when bank details change [K15]. A fresh code before an individual administrator action did not appear in searches of keka.com and help.keka.com.','Change a bank detail: what is asked, and of whom.'],
['A read-only outside auditor','Auditor access for a set time: it can read people\'s records, pay runs, reports and the audit trail, and cannot change a record, sign off or send a pay run, or see salary history or bank details. Access review: last signed off 30 Sep 2026, 12 users checked, 1 role narrowed.','A log of support operations performed by Keka\'s own staff [K16]. A read-only seat for a bank\'s outside auditor did not appear in searches.','What an outside auditor can and cannot see.'],
['Money outside the month','An "Other payment" has its own sign-off, payment record and books entries; "Corrections to this pay run" are signed off along the run\'s chain. Neither changes the month\'s totals.','Off-cycle payroll for bonuses, commissions, reimbursements and termination payouts [K8]; a maker-checker chain for payroll lock and salary or bonus changes [K7]. Both describe the capability; the difference to check is the entry in the books.','Where an out-of-cycle payment appears in the ledger.'],
['Permits as PRO cases','8 cases, 2 waiting on HR, each with the PRO firm, date needed by and status (PRO-2026-0102, labour card renewal, needed by 1 November). Setup names the firm and what it handles: residence visa, labour card, Emirates ID, passport, medical insurance, establishment card. The PRO coordinator has a Home of their own: 18 documents needing action, 7 PRO cases, 3 government cases. 24 documents are listed as expiring: 4 expired, 8 within 30 days.','Tracking of Emirates ID, residence visa, work permit and labour card expiries [K1]; visa tracking, cancellation workflows and alerts [K10]. Searches of keka.com and help.keka.com on 1 December 2026 for a PRO case workflow with an outside firm returned the visa-tracking pages, not a case workflow.','A renewal followed as a case from HR to the PRO firm and back.'],
])
P4="<h2>Service desk</h2>"+tbl([
['Customer and staff service desk','Queues: Customer service, Digital banking support, IT help, HR help. 11 open tickets, 3 not given to anyone, 2 close to the limit. Two clocks per ticket (first response, resolution) with a warning and automatic escalation; "Service limits met": first response 79% (11 of 14), resolution 86% (6 of 7).','Automatic classification and assignment, first-response and resolution SLAs per category, escalation before a breach, dashboards per department head; scope stated as HR, IT, Finance and Admin queries [K6]. A customer-facing queue is not mentioned.','A customer ticket and its service limit.'],
])+"""<h2>Where both describe the same capability</h2>
<p>These appear in the MubinFlow demonstration and on Keka's pages, so the comparison does not rest on them: WPS salary files [K2]; gratuity and final settlement [K2, K22]; a maker-checker chain for payroll lock and salary or bonus changes [K7]; off-cycle payroll [K8]; comp-off and rotational shifts [K17, K18]; loans and advances [K19]; partial salary hold [K20]; requisitions with headcount limits [K9]; helpdesk service limits [K6]; and a sales pipeline within project operations [K21].</p>"""
P4=P4+"""<h2>Six things to ask each vendor to show</h2>
<ol>
<li>Where a pay run appears in the ledger, and the trial balance that results.</li>
<li>A purchase order from requisition to a matched bill.</li>
<li>An audit entry edited, then the check that shows it.</li>
<li>A bank detail changed: what is asked, and of whom.</li>
<li>What an outside auditor can and cannot see.</li>
<li>A permit renewal followed as a case, and a customer ticket against its service limit.</li>
</ol>
<p>MubinFlow shows each of these in the demonstration, in the order above, on its fictional bank.</p>"""
P5="""<h2>The proposal: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference and its likely cause, so the decision rests on your own numbers. You choose one more area to try, such as finance or hiring, and at the end you decide whether to go further. The pilot uses sample or masked records; real records are introduced once your hosting choice is recorded in writing. Commercial terms are discussed after you have seen the pilot.</div>
<h2>Keka sources, read on 1 December 2026</h2>
<table class="src"><tr><th style="width:6%">Tag</th><th style="width:50%">Page</th><th>How read</th></tr>
<tr><td>K1</td><td>keka.com/ae (modified 17 Nov 2026)</td><td>Cached copy of 29 Nov 2026</td></tr>
<tr><td>K2</td><td>keka.com/ae/payroll-software (10 Sep 2026)</td><td>Opened</td></tr>
<tr><td>K6</td><td>keka.com/helpdesk (17 Nov 2026)</td><td>Opened</td></tr>
<tr><td>K7</td><td>help.keka.com: Approval Workflow (Maker-Checker) for Payroll Finalisation</td><td>Opened</td></tr>
<tr><td>K8</td><td>help.keka.com: Introducing Off-Cycle Payroll</td><td>Opened</td></tr>
<tr><td>K9</td><td>keka.com/workforce-planning (22 Oct 2026)</td><td>Opened</td></tr>
<tr><td>K10</td><td>keka.com/blog: Grace period after visa cancellation in UAE</td><td>Search excerpt</td></tr>
<tr><td>K12</td><td>help.keka.com: Accounting Integration (journal vouchers)</td><td>Search excerpt</td></tr>
<tr><td>K13</td><td>help.keka.com: Audit Logs: Track Key Changes Across Your Organisation</td><td>Search excerpt</td></tr>
<tr><td>K14</td><td>help.keka.com: 2 Factor Authentication on Keka</td><td>Search excerpt</td></tr>
<tr><td>K15</td><td>help.keka.com: Introducing Employee Bank Verification in Keka</td><td>Search excerpt</td></tr>
<tr><td>K16</td><td>help.keka.com: How to view logs of support operations on Keka</td><td>Search excerpt</td></tr>
<tr><td>K17</td><td>help.keka.com: Configuring a Comp-off</td><td>Search excerpt</td></tr>
<tr><td>K18</td><td>help.keka.com: How to create shifts and assign them (rotational shifts)</td><td>Search excerpt</td></tr>
<tr><td>K19</td><td>keka.com/employee-finances (loans and advances)</td><td>Search excerpt</td></tr>
<tr><td>K20</td><td>help.keka.com: Navigating the Partial Salary Hold Feature</td><td>Search excerpt</td></tr>
<tr><td>K21</td><td>keka.com/us/pricing (opportunities, sales pipeline reports)</td><td>Search excerpt, a US page</td></tr>
<tr><td>K22</td><td>help.keka.com: Processing a Full and Final (F&amp;F) Settlement</td><td>Search excerpt</td></tr></table>
<p class="small">Keka statements are Keka's own public statements, quoted or closely paraphrased; its product was not used and its pages can change. Where a row says a capability "did not appear in searches", the searches were run on keka.com and help.keka.com on 1 December 2026 and a vendor can be asked to show it. MubinFlow statements describe what the demonstration shows on its fictional company. No prices are compared.</p>"""
pages=[P1,P2,P3,P4,P5]
doc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Keka</title><link rel="stylesheet" href="style.css"><style>html{font-size:10.4pt} th{font-size:9.2pt} table.src td{padding:0.5mm 1.5mm;font-size:8.4pt}</style></head><body>'+''.join(page(i+1,p) for i,p in enumerate(pages))+'</body></html>'
open('/home/user/HR-Payroll/docs/sales/pdf-src/compare.html','w').write(doc)
print('ok')
