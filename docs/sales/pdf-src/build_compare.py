import html
E=html.escape
def tbl(rows):
    head='<tr><th style="width:15%">Topic</th><th style="width:41%">MubinFlow: shown in the stage-1 demo</th><th style="width:44%">Keka: as described on its public pages</th></tr>'
    b=''
    for r in rows:
        b+=f'<tr><td class="f">{r[0]}</td><td class="sh">{r[1]}</td><td class="kk">{r[2]}</td></tr>'
    return '<table>'+head+b+'</table>'
def page(n,body):
    return f'<section class="page"><div class="top"><span>MubinFlow compared with Keka</span><span>INTERNAL: for the salesman. Keka is named in this document only.</span></div>{body}<div class="foot"><span>Keka statements: public pages as read on 1 Dec 2026 (sources, page 5). MubinFlow statements: the stage-1 demo, 1 Dec 2026.</span><span>Page {n} of 5</span></div></section>'
P1="""<h1>MubinFlow compared with Keka</h1>
<p class="sub">For a UAE bank buying HR and payroll: what each product shows or says on the points a bank tests, and where the difference can be checked in the room.</p>
<div class="box"><b>How to read this.</b> The middle column is only what MubinFlow shows today in its demo, opened and read on 1 Dec 2026. The right-hand column is only what Keka's own public pages say, quoted or closely paraphrased, with the source tag [K1] to [K6] listed on page 5. We have not used Keka's product, its pages can change, and a page not describing something is not proof that the product lacks it. Neither side's compliance, certification or acceptance by any authority is claimed here, and no price is compared.</div>
<h2>Five differences a bank can check in the room</h2>
<table><tr><th style="width:4%">#</th><th style="width:25%">Point</th><th style="width:36%">MubinFlow: open this screen</th><th>Keka: what its pages say</th></tr>
<tr><td>1</td><td class="f">Who releases pay, and what stops a bad file</td><td>Home: sign-off stays closed while one of 31 accounts is missing or mistyped; a different person (the General manager) signs off; "Checks before pay" lists each check.</td><td>Checks run before payroll is "finalized" and payroll summaries are reviewed before that [K3]. The pages read do not describe a rule that a different person must sign off the run, or what happens to a person with no account.</td></tr>
<tr><td>2</td><td class="f">A settlement that shows its working</td><td>Final settlements, James Whitfield: AED 191,702.27 with service, day rate, 21 and 30 day steps, the limit, and the source of each rule.</td><td>Gratuity is calculated automatically from tenure, salary structure, nationality and contract terms, and liabilities are tracked [K2]. A step-by-step working screen is not described on the pages read.</td></tr>
<tr><td>3</td><td class="f">Permits as cases with an outside PRO firm</td><td>PRO cases (8, 2 waiting on HR), the PRO firm set up in Setup, and a PRO coordinator seat with its own Home.</td><td>Tracks Emirates ID, residence visa, work permit and labour card expiries [K1]. PRO cases with an outside firm are not described on the pages read.</td></tr>
<tr><td>4</td><td class="f">Hiring budget per position</td><td>Hiring budget: AED 1,395,284.67 first year, 340,659.67 committed, 759,600.00 offered, 295,025.00 left, over 5 positions.</td><td>Headcount planning to signed offer, and a live funnel by stage [K5]. A per-position budget with committed, offered and left is not described on the pages read.</td></tr>
<tr><td>5</td><td class="f">Payroll in the books</td><td>Sign-off posts journal PR-0001 (AED 938,680.94); trial balance with debits equal to credits.</td><td>Integrates with an accounting stack to keep payroll runs and costs aligned with the books [K2]; the pages name tools such as Xero [K1].</td></tr></table>
<h2>Where Keka's pages describe more, so the salesman is ready</h2>
<ul>
<li><b>Pension contributions.</b> Keka says it calculates GPSSA contributions with built-in statutory rules [K3]. MubinFlow shows pension for UAE nationals as not included until the fund's rate is confirmed.</li>
<li><b>Attendance hardware.</b> Keka says it syncs with 120+ biometric devices and supports geofenced check-ins, offline kiosks and several shift patterns [K1]. MubinFlow shows 3 registered example readers and makes no compatibility claim.</li>
<li><b>Multiple entities, integrations and AI.</b> Keka describes separate payroll per trade licence, 100+ integrations and an AI assistant [K1]. In the MubinFlow demo nothing is connected, and its report finder only matches your words to a list.</li>
<li><b>Stated security standards and hosting.</b> Keka's page names ISO 27001 and SOC 2 standards and local payroll data hosting [K2]. MubinFlow's security review is in-house and says it is not a certification; hosting is the bank's own written choice.</li>
<li><b>Other modules.</b> Keka lists performance management and project operations [K1].</li>
</ul>"""
P2="<h2>Payroll and the salary file</h2>"+tbl([
['UAE salary file','Salary file for October: 31 people, AED 933,730.94, 63 lines, "No problems found in the file", "Ready to upload ... Not confirmed by a bank test". The product does not send money; the bank checks the file again on upload.','"Bank-ready WPS SIF files" [K1]; salary information files "with built-in validations" [K2]; a separate payroll for each mainland and free-zone trade licence [K1].'],
['Bank-account checks','An IBAN entered is checked at once (check digits); a mistyped one is refused in plain words; sign-off stays closed until all 31 pass; a person with no account is held out (AED 25,300.00) and named.','Automated checks find "missing statutory deductions, incorrect salary components, or policy conflicts" before payroll is finalised [K3].'],
['Gratuity and settlements','Leaver AED 191,702.27 = gratuity AED 173,928.08 + unused leave AED 17,774.19, with working and rule sources; notice pay and other dues show "Not worked out" until HR adds them.','Gratuity calculated automatically from tenure, salary structures, nationality and contract terms; liabilities tracked through employment and applied in final settlements [K2].'],
['Explaining pay changes','October against September -AED 19,669.06 with reasons; a variance report by cause (gross AED 14,719.06 lower).','"Review payroll summaries, statutory deductions, and salary adjustments before payroll is finalized" [K3]. A cause-by-cause variance report is not described on the pages read.'],
['Rollout against the old system','Setup, "Compare old payroll": 12 people, 6 match, 6 differ, each with a likely cause.','"Parallel payroll runs" are part of guided set-up so the first payroll runs accurately [K2].'],
['Pension (GPSSA)','Pension for UAE nationals shown as not included until the fund\'s rate is confirmed.','Calculates GPSSA contributions using built-in statutory rules [K3].'],
])+"<h2>Controls and the audit trail</h2>"+tbl([
['Separation of duties','HR prepares; the General manager signs off (27 October 2026 at 09:42); HR cannot sign off its own run. "Who signs what": 15 request types with named roles in order.','Pages describe review of payroll before it is finalised [K3] and a history of decisions in the HR record [K4]. They do not describe that the person who finalises must differ from the person who prepares.'],
['A second step on money routes','"Second step": HR and the General manager choose which actions ask for a code again (pay run sign-off, bank detail change and others). The demo code is a labelled test code; the server checks the routes itself.','Not described on the pages read.'],
['Out-of-cycle money','Other payments and run corrections have their own sign-off and payment record, and never change the month\'s totals.','Not described on the pages read.'],
['Audit trail','60 entries linked by fingerprints; "Check the chain": all 60 fit; one edited entry: "Chain broken at entry 11". It detects a change; it does not prevent one.','Payroll is maintained with "a complete audit trail" and audit-ready records [K3]; the HR record keeps employee changes and document access in view [K4].'],
['Access and outside readers','Access review signed off 30 Sep 2026 (12 users, 1 role narrowed); a read-only auditor seat for a set time that cannot change records or see bank details.','"Secure role-based access controls" are described for payroll software generally on the payroll page [K2].'],
])
P3="<h2>HR records, documents and PRO</h2>"+tbl([
['Employee records and documents','Documents expiring: 24 listed (4 expired, 8 within 30 days, 6 within 60, 6 within 90): visas, labour cards, Emirates IDs, passports, insurance, licences. Salary certificate, proof of employment and bank letter follow written routes.','Employee records, org structures, and visa and Emirates ID documents in one place [K1]; the right document generated and filed at every stage, from offer to relieving letter [K4].'],
['Permit expiries','Same Documents expiring list, expired first, with a PRO coordinator Home: 18 documents needing action, 7 PRO cases, 3 government cases.','Tracks Emirates ID, residence visa, work permit and labour card expiries for expatriate staff [K1].'],
['PRO cases','8 cases, 2 waiting on HR, each with the PRO firm, date needed by and status (PRO-2026-0102, labour card renewal, needed by 1 November). Nothing is sent to any authority from the demo.','Not described on the pages read.'],
['Letters from authorities','6 letters with owner, reply due date and status, overdue first.','Not described on the pages read.'],
['Emiratisation','14 of 30, 46.7% on the recruiting reports, against a target the bank sets; not a legal finding; nothing is reported to any authority.','Reports "live Emiratization ratios to MOHRE against your quota targets" [K1].'],
])+"<h2>Leave and time</h2>"+tbl([
['Leave and balances','Request for 2 days: balance 22½ becomes 20½ while waiting; goes to the line manager, then HR; the calendar shows who else is off.','Applies "your leave, overtime, and Ramadan hours automatically" [K1].'],
['Attendance','3 registered example readers (face, fingerprint, card, kiosk), 2 punches to match; overtime above the 2-hour daily limit flagged, every minute still paid.','Syncs with 120+ biometric devices in real time; geofenced check-ins and offline kiosks; 24×7, 12-hour and demand-based rosters [K1].'],
])+"<h2>Hiring and talent budgets</h2>"+tbl([
['Budget and offers','Per position: first-year AED 1,395,284.67, committed 340,659.67, offered 759,600.00, left 295,025.00; the General manager budgets and signs off changes.','"From headcount planning to signed offer" [K5]; shows aging candidates and recruiter workloads [K5].'],
['Pipeline and reports','Stages with owners, target days and late flags; scorecards; 38 days average time to hire (2 hires), 67% offers accepted; nothing moves or rejects anyone by itself.','A live funnel of applications, screenings, interviews, offers and drop-offs [K5]; AI scoring of every profile and automatic interview scheduling [K5].'],
])
P4="<h2>Service desk</h2>"+tbl([
['Queues and limits','Queues: Customer service, Digital banking support, IT help, HR help; 11 open, 3 not given to anyone; two clocks per ticket; "Service limits met": first response 79% (11 of 14), resolution 86% (6 of 7).','A helpdesk that centralises HR, IT, Finance and Admin queries and routes tickets automatically [K6, search excerpt]. Customer-facing queues are not described in the excerpt read.'],
])+"<h2>Insights for executives</h2>"+tbl([
['Executive view','Executive dashboard: net AED 933,730.94, gross AED 938,680.94, 31 paid, "nothing stops pay, 6 to check" in words; board report and owner brief; reports download as PDF, CSV or Excel.','An AI assistant answers questions across payroll, attendance, hiring and performance and cites the record behind each number; it also flags payroll anomalies [K1].'],
])+"<h2>Finance and bookkeeping ties</h2>"+tbl([
['Books from payroll','Sign-off posts PR-0001; trial balance AED 1,222,095.94 (with 19 demo opening journals); supplier bills signed by a second person; October statement matched 31 of 38 lines.','Integrates with an accounting stack to keep payroll runs, tax liabilities and workforce costs aligned with the books [K2]; names tools such as Xero [K1].'],
['Connections','ERP connection reads "Not connected"; journal export is available; connectors are added per client. The bank channel is a labelled demo.','100+ integrations with tools such as Salesforce, Jira, Xero and Stripe [K1].'],
])+"<h2>Privacy, access and data location</h2>"+tbl([
['Hide amounts and roles','One switch masks every figure on screen; the IT manager sees no pay amounts and a pay page opens "This page is for HR".','Role-based access and encrypted payroll data storage are described on the payroll page for cloud payroll software generally [K2].'],
['Data location and security status','Data residency records the bank\'s own written choice (UAE provider or own server). The security review is in-house and is not a certification (13 built and tested, 3 deployment-set, 4 deployment only, 3 not built, 2 planned).','"Local payroll data hosting" and ISO 27001 and SOC 2 standards are stated on the payroll page [K2]. Ask each vendor for written evidence.'],
])+"<h2>Breadth, and available at handover</h2>"+tbl([
['Beyond HR','CRM and sales and purchase and inventory are shown in the demo (open pipeline AED 579,000.00; requisition to matched bill).','Performance management and project operations are listed [K1]; a sales pipeline or purchasing module is not described on the pages read.'],
['Available at handover','Marketing: not in the stage-1 demo; part of the product handed over.','Not described on the pages read.'],
])
P5="""<h2>Questions to put to both vendors</h2>
<ul>
<li>Where will payroll and HR data be held, and can that be stated in writing? (MubinFlow: the bank records its own choice in the product.)</li>
<li>What independent evidence of security exists today, and what does it cover? (MubinFlow: none is claimed; an in-house review is available.)</li>
<li>Can one person prepare, change a bank detail and release pay? Show it on screen.</li>
<li>Run one of our past months beside our current payroll and list every difference with its likely cause.</li>
<li>Generate our salary file and test it with our own bank before any go-live decision.</li>
<li>Which of our systems does each product connect to today, and which connections are only planned?</li>
</ul>
<h2>Sources: Keka's public pages as read on 1 Dec 2026</h2>
<table><tr><th style="width:7%">Tag</th><th style="width:43%">Page</th><th>Page date and how it was read</th></tr>
<tr><td>K1</td><td>keka.com/ae (Modern HR and payroll software for the UAE)</td><td>Page last modified 17 Nov 2026 (its metadata); text retrieved 1 Dec 2026 from a copy cached on 29 Nov 2026.</td></tr>
<tr><td>K2</td><td>keka.com/ae/payroll-software</td><td>Last modified 10 Sep 2026; retrieved live 1 Dec 2026; statements read by topic query.</td></tr>
<tr><td>K3</td><td>keka.com/ae/payroll-compliance</td><td>Last modified 10 Sep 2026; retrieved live 1 Dec 2026; read by topic query.</td></tr>
<tr><td>K4</td><td>keka.com/hris</td><td>Last modified 17 Nov 2026; retrieved live 1 Dec 2026; read by topic query.</td></tr>
<tr><td>K5</td><td>keka.com/hiring-software</td><td>Last modified 17 Nov 2026; retrieved live 1 Dec 2026; read by topic query.</td></tr>
<tr><td>K6</td><td>keka.com/helpdesk</td><td>Search-result excerpt only, 1 Dec 2026; the page itself was not opened.</td></tr></table>
<h2>What this comparison does not do</h2>
<ul>
<li>It does not test Keka. Where a row says "not described on the pages read", Keka may still offer it; ask the vendor and ask for it on screen.</li>
<li>It claims nothing about either vendor's compliance, certification or acceptance by any authority or bank, and it compares no prices.</li>
<li>Pages read were the UAE pages and the product pages they link to; Keka's help centre and documentation were not read for this version, so a capability described only there is absent from the right-hand column.</li>
<li>MubinFlow statements come from the stage-1 demo on invented data (Zarqan Demo Bank): the opening film, phone layout, Arabic, downloads opened outside the browser and the real server were not checked.</li>
</ul>
<div class="box"><b>The one next step.</b> Offer the pilot: the bank's own past month run beside its current payroll, on its structure, with sample or masked records, and one more area of its choice. Every difference is listed with its likely cause, so the bank decides from its own numbers. Commercial terms are agreed in conversation after the pilot; none appear here.</div>"""
pages=[P1,P2,P3,P4,P5]
doc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Keka</title><link rel="stylesheet" href="style.css"><style>html{font-size:8.9pt}</style></head><body>'+''.join(page(i+1,p) for i,p in enumerate(pages))+'</body></html>'
open('/home/user/HR-Payroll/docs/sales/pdf-src/compare.html','w').write(doc)
print('ok')
