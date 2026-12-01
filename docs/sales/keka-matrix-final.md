# Keka column: sources per row (salesman only)

Read 1 December 2026. `described` = a Keka page or help-centre article describes it; `partial` = described in part (note says how); `not_found` = the Keka help centre (2,429 articles, read through its public help-centre interface) and the keka.com page list were searched and nothing matching was found. The keka.com product pages are behind an automated-access block: rows ticked from a product page rest on the page existing in keka.com’s public page list or on the pricing pages, and should be re-checked by hand before the PDF is sent. Generated from `pdf-src/features.json` by `pdf-src/build_vs.py`.

| Row | Capability | MubinFlow | Keka | Sources / note / search recorded |
|---|---|---|---|---|
| hr01 | Employee record with dated history | live | described | [Managing your profile](https://help.keka.com/hc/en-us/articles/39946863086993) |
| hr02 | Organisation chart | live | described | [Using the employee directory and organization tree](https://help.keka.com/hc/en-us/articles/39946766647313) |
| hr03 | Positions and seats | live | partial | [Introducing Headcount Planning](https://help.keka.com/hc/en-us/articles/39946779468945) (Keka Hire tracks positions under a job; no seat-level structure found) |
| hr04 | Company grades and levels | live | described | [Adding and editing Pay Grades](https://help.keka.com/hc/en-us/articles/39946770299537) |
| hr05 | Cost centres | live | described | [Adding and modifying cost centres](https://help.keka.com/hc/en-us/articles/39946692843665) |
| hr06 | Employee categories and contract types | live | described | [Managing Contract Workers](https://help.keka.com/hc/en-us/articles/39946752841361) |
| hr07 | Part-time workers | live | described | [Introducing Monthly & Hourly Remuneration in Keka](https://help.keka.com/hc/en-us/articles/39946700255761) |
| hr08 | Employee self-service | live | described | [keka.com/employee-self-service-portal](https://www.keka.com/employee-self-service-portal) |
| hr09 | Staff requests with routed sign-off | live | described | [Configuring and Setting Up Payroll Approval Workflow](https://help.keka.com/hc/en-us/articles/39946720810641); [Creating & Managing Expense & Travel Categories](https://help.keka.com/hc/en-us/articles/39946746949393) |
| hr10 | Profile changes with sign-off | live | described | [How can a Reporting Manager or Team Leader Manage Profile Changes - Video](https://help.keka.com/hc/en-us/articles/39946699728657) |
| hr11 | Joiner checklists | live | described | [Initiating Onboarding for Employees](https://help.keka.com/hc/en-us/articles/39946653303441) |
| hr12 | Leaver checklists | live | described | [Configuring Exit Tasks in Keka](https://help.keka.com/hc/en-us/articles/39946822053265) |
| hr13 | Probation tracking | live | described | [How to add a Probation Policy and how to assign it to an employee?](https://help.keka.com/hc/en-us/articles/39946685688337) |
| hr14 | Resignation and exit letter | live | described | [Managing resignation / termination settings and exit reasons](https://help.keka.com/hc/en-us/articles/39946721627281) |
| hr15 | Exit interviews and surveys | live | described | [Configuring Exit Survey](https://help.keka.com/hc/en-us/articles/39946757419665) |
| hr16 | Internal transfers | live | described | [Schedule Employee Job Changes Using Future Effective Dates](https://help.keka.com/hc/en-us/articles/50139612579089) |
| hr17 | Warnings and disciplinary record | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: disciplinary action|warning letter|show.?cause|misconduct |
| hr18 | Suspension with a pay policy | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: suspend(ed)? (the )?employee|suspension |
| hr19 | Emiratisation tracking | live | partial | [Keka blog: Emiratization in the UAE](https://www.keka.com/blog/emiratization-in-uae) (Only a Keka blog on Emiratisation; no product document found) |
| hr20 | Company news and people directory | live | described | [Using Announcements to Engage Your Employees](https://help.keka.com/hc/en-us/articles/39946767085329) |
| py01 | Pay run in checked steps | live | described | [Running payroll on Keka](https://help.keka.com/hc/en-us/articles/39946563404561) |
| py02 | Checks before pay | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: pre.?payroll (check|valid)|payroll (checks|validation) before |
| py03 | Pay held when an account is missing | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: hold.{0,30}(missing|invalid).{0,20}(bank|account)|no bank account |
| py04 | Sign-off by a second person | live | described | [Approval Workflow (Maker‑Checker) for Payroll Finalisation](https://help.keka.com/hc/en-us/articles/41388353533073) |
| py05 | Salary file for the bank (WPS) | live | described | [PAYROLL: WPS formats for RAK Bank, Commercial Bank of Qatar, ANB, ENBD & HSBC Bank](https://help.keka.com/hc/en-us/articles/44621463330065) |
| py06 | Bank account verification | live | described | [Introducing Employee Bank Verification in Keka](https://help.keka.com/hc/en-us/articles/39946667920017) |
| py07 | Payslips with their working | live | described | [Managing employees' payslips](https://help.keka.com/hc/en-us/articles/39946667484177) |
| py08 | Off-cycle and other payments | live | described | [Introducing Off-Cycle Payroll](https://help.keka.com/hc/en-us/articles/39946668015889) |
| py09 | Pay corrections and salary revisions | live | described | [Managing Pay Revisions in Keka](https://help.keka.com/hc/en-us/articles/39946714944657) |
| py10 | Loans and advances | live | described | [Applying for a loan on Keka](https://help.keka.com/hc/en-us/articles/39946788009873) |
| py11 | Part payment of a salary | live | described | [Navigating the Partial Salary Hold Feature](https://help.keka.com/hc/en-us/articles/39946830930705) |
| py12 | Mid-month salary change | live | described | [What is Mid-Cycle Compensation Revision?](https://help.keka.com/hc/en-us/articles/51151098650001) |
| py13 | Deduction basis | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: deduction.{0,30}(based on (basic|gross|net)|basis) |
| py14 | Recurring and per-unit pay elements | live | described | [Running payroll on Keka](https://help.keka.com/hc/en-us/articles/39946563404561); [Piece/Unit Based Remuneration](https://help.keka.com/hc/en-us/articles/39946798548625) |
| py15 | Final settlement with the working | live | described | [Processing a Full and Final (F&F) Settlement](https://help.keka.com/hc/en-us/articles/39946770277009) |
| py16 | Bulk final settlements | live | partial | [Keka help centre: bulk exit settlement](https://help.keka.com/hc/en-us/articles/39946765523473) (Keka bulk settlement excludes gratuity, loans and arrears) |
| py17 | Gratuity liability report | live | described | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) |
| py18 | Leave salary in advance | live | described | [Enhancing Employee Benefits with Annual Leave Advance in GCC countries](https://help.keka.com/hc/en-us/articles/39946773377425) |
| py19 | Air ticket entitlement and claims | live | described | [Configure Air Ticket Benefits for Employees in the GCC on Keka](https://help.keka.com/hc/en-us/articles/39946713552913) |
| py20 | Expense claims and policy | live | described | [Overview of Managing Expense and Travel Policies](https://help.keka.com/hc/en-us/articles/39946778019217) |
| py21 | Month-on-month payroll comparison | live | partial | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) (Keka compares finalised months; no variance by cause found) |
| py22 | Compare old payroll with the new | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: parallel run|run.{0,20}(old|previous) (system|payroll).{0,20}(compare|alongside) |
| py23 | Pay what-if and structure sandbox | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: what.?if|payroll simulation|simulate |
| tm01 | Leave requests and balances | live | described | [Tracking and managing your team's leave](https://help.keka.com/hc/en-us/articles/39946766627857) |
| tm02 | Leave grants and accrual rules | live | described | [How Accrual is calculated based on the assignment date of the new leave plan?](https://help.keka.com/hc/en-us/articles/39946700522385) |
| tm03 | Part-day and hourly leave | live | described | [How can I cancel or change the date of a Partial Day request?](https://help.keka.com/hc/en-us/articles/52475488818833) |
| tm04 | Record leave for someone | live | described | [How to apply for leave on behalf of an employee?](https://help.keka.com/hc/en-us/articles/39946600671377) |
| tm05 | Leave encashment | live | described | [Managing leave encashment policies](https://help.keka.com/hc/en-us/articles/39946693198353) |
| tm06 | Leave liability | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: leave (liability|provision) |
| tm07 | Back from long leave | live | described | [Manage Duty Resumption for Employees Returning from Extended Leave (GCC)](https://help.keka.com/hc/en-us/articles/51706697784721) |
| tm08 | Attendance by web, phone or kiosk | live | described | [CORE HR: Keka Kiosk: A dedicated attendance app for blue-collar teams](https://help.keka.com/hc/en-us/articles/39946777733521) |
| tm09 | Attendance devices | live | described | [What should I check if biometric attendance logs are not syncing to Keka?](https://help.keka.com/hc/en-us/articles/52570150980113) |
| tm10 | Punches to match and corrections | live | described | [How to check the report for Attendance Regularization?](https://help.keka.com/hc/en-us/articles/39946690828689) |
| tm11 | Overtime policy and decisions | live | described | [Configure Custom Overtime Events and Holiday-Specific Overtime Rates](https://help.keka.com/hc/en-us/articles/51210798972817) |
| tm12 | Shifts, rotation and patterns | live | described | [keka.com/shift-management-software](https://www.keka.com/shift-management-software) |
| tm13 | Rosters with coverage | live | described | [RBAC for Leave & Attendance: Manage Configurations Within Your Scope](https://help.keka.com/hc/en-us/articles/51706879086481) |
| tm14 | Minimum on shift | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: minimum (staff|employees|headcount).{0,40}(leave|shift)|min(imum)? strength |
| tm15 | Comp-off | live | described | [Configuring a Comp-off](https://help.keka.com/hc/en-us/articles/39946758577169) |
| tm16 | Attendance in pay | live | described | [Setting up a Penalization Policy](https://help.keka.com/hc/en-us/articles/39946747232529) |
| tm17 | Work from home | live | described | [How to take action for Work From Home (WFH) requests as an admin?](https://help.keka.com/hc/en-us/articles/39946692333201) |
| tm18 | Work-from-home activity agent | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: activity (tracking|monitor)|screenshot capture|time tracker app|desktop agent |
| tm19 | Branch pay and branch reports | live | described | [Setting up and managing shift allowance policies](https://help.keka.com/hc/en-us/articles/39946741606929) |
| tm20 | Absence patterns | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: bradford |
| hi01 | Hiring request with budget | live | described | [Raising new hiring requisitions](https://help.keka.com/hc/en-us/articles/39946764952849) |
| hi02 | Hiring budget by position | live | partial | [Introducing Headcount Planning](https://help.keka.com/hc/en-us/articles/39946779468945); [keka.com/workforce-planning](https://www.keka.com/workforce-planning) (Keka estimates budgets by department and role; per-requisition budget not confirmed) |
| hi03 | Requisition sign-off chain | live | described | [Adding and managing Requisition Approval Workflow](https://help.keka.com/hc/en-us/articles/39946751824145) |
| hi04 | Job postings and careers page | live | described | [Managing your Career site](https://help.keka.com/hc/en-us/articles/39946611528081) |
| hi05 | Candidate pipeline board | live | described | [How to Move a Candidate to a different stage in Keka Hire?](https://help.keka.com/hc/en-us/articles/39946811710737) |
| hi06 | Interview scheduling from panel calendars | live | described | [How to Add an Agenda While Scheduling an Interview for a Candidate?](https://help.keka.com/hc/en-us/articles/52907055218321) |
| hi07 | Scorecards and question sets | live | described | [Managing Scorecards & Rating Scales](https://help.keka.com/hc/en-us/articles/39946594910097) |
| hi08 | CV reader and ranking by stated rules | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: rank(ing)? candidates|candidate ranking|stated rules |
| hi09 | Offers with sign-off | live | described | [Offer Letter Template Simplification Clause Library](https://help.keka.com/hc/en-us/articles/50733572328081) |
| hi10 | Referrals and agencies | live | described | [Managing employee referrals for a role](https://help.keka.com/hc/en-us/articles/39946666835857) |
| hi11 | Talent pool and alumni match | live | described | [Managing Talent Pool](https://help.keka.com/hc/en-us/articles/39946619565329) |
| hi12 | Background check cases | live | described | [Background verification for Preboarding Candidates](https://help.keka.com/hc/en-us/articles/39946751240849) |
| hi13 | Cost per hire and Emiratisation on a hire | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: cost.per.hire|cost of hire |
| hi14 | Recruiting reports | live | described | [Understanding hiring analytics with Keka Hire](https://help.keka.com/hc/en-us/articles/39946592363665) |
| hi15 | Candidate data retention | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: candidate data (retention|deletion)|gdpr |
| le01 | Course catalogue and learning paths | live | described | [Creating a new course on Keka Learn - Video](https://help.keka.com/hc/en-us/articles/39946779187473) |
| le02 | Assigned learning and certificates | live | described | [Certificate customization in Keka Learn](https://help.keka.com/hc/en-us/articles/39946827197585) |
| le03 | Expiring mandatory training | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: (training|course).{0,30}(expir|recurr)|mandatory training |
| le04 | Learning report | live | described | [Track Learning Progress in Keka Learn](https://help.keka.com/hc/en-us/articles/39946689927313) |
| le05 | Anonymous engagement surveys | live | described | [Configure the Anonymity Threshold for Anonymous Surveys](https://help.keka.com/hc/en-us/articles/52824968346001) |
| le06 | Survey builder | live | described | [What is the difference between Pulse and Surveys in Keka?](https://help.keka.com/hc/en-us/articles/52433445393169) |
| le07 | Recognition wall | live | described | [How to Give Praise to an Employee in Keka ?](https://help.keka.com/hc/en-us/articles/39838176470289) |
| le08 | Weekly pulse | live | described | [ENGAGE: Flexible Pulse Surveys for Small Teams](https://help.keka.com/hc/en-us/articles/39946800652817) |
| pf01 | Appraisal cycles | live | described | [How to clone a Review Cycle](https://help.keka.com/hc/en-us/articles/51585620739857) |
| pf02 | Goals and KPIs per person and department | live | described | [Explore and Track Goals Using the Goals List View](https://help.keka.com/hc/en-us/articles/53320961671441) |
| pf03 | Calibration and sign-off | live | described | [Use Calibration in Keka for Fair Reviews: Bell Curve, 9-Box Grid & New Comparison Tools](https://help.keka.com/hc/en-us/articles/39946630148625) |
| pf04 | Nine-box talent grid | live | described | [Use Calibration in Keka for Fair Reviews: Bell Curve, 9-Box Grid & New Comparison Tools](https://help.keka.com/hc/en-us/articles/39946630148625) |
| pf05 | 360-degree feedback | live | described | [How do I set up a 360-degree review in Keka?](https://help.keka.com/hc/en-us/articles/52873695590545) |
| pf06 | Objectives and key results | live | described | [PERFORM: OKR template enhancements: Bulk import and goal assignment](https://help.keka.com/hc/en-us/articles/39946809108625) |
| pf07 | Alignment tree | live | described | [Flexible Goal Alignment: Create and Manage Goal Hierarchies](https://help.keka.com/hc/en-us/articles/53071161464465) |
| pf08 | One-to-one meeting brief | live | described | [Using 1:1 Meetings in Keka to Drive Employee Performance](https://help.keka.com/hc/en-us/articles/39946693046673) |
| pf09 | Succession planning | handover | partial | [Use Calibration in Keka for Fair Reviews: Bell Curve, 9-Box Grid & New Comparison Tools](https://help.keka.com/hc/en-us/articles/39946630148625) (9-box and career paths described; no succession module found) |
| pf10 | Talent pools | handover | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: (high.potential|hipo|talent pool).{0,40}(employee|succession) |
| pf11 | Skills inventory | live | described | [Manage Skills Repository](https://help.keka.com/hc/en-us/articles/51140981031953) |
| pf12 | Career lattice | live | described | [Oversee Team Strengths & Assign Career Paths](https://help.keka.com/hc/en-us/articles/39946791089809) |
| pf13 | Compensation planning | live | described | [Compensation Planning](https://help.keka.com/hc/en-us/articles/39946882192657) |
| pf14 | Pay proposals | live | described | [How to Automate Salary Revisions and Promotions After Performance Reviews?](https://help.keka.com/hc/en-us/articles/39946804404497) |
| pf15 | Pay benchmarks and compa-ratio | live | described | [Comparing Employee Competitiveness](https://help.keka.com/hc/en-us/articles/39946630066193) |
| pr01 | Document expiry tracking | live | described | [Expiry settings for Org documents](https://help.keka.com/hc/en-us/articles/39946816337553) |
| pr02 | PRO cases with an outside firm | live | partial | [Keka blog: grace period after visa cancellation](https://www.keka.com/blog/grace-period-after-visa-cancellation) (Keka marketing says a PRO is notified on renewal; no case workflow with an outside firm found) |
| pr03 | Visa cases | live | partial | [Keka blog: grace period after visa cancellation](https://www.keka.com/blog/grace-period-after-visa-cancellation) (Keka blog describes visa tracking and cancellation workflows) |
| pr04 | Government letters register | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: government (letter|correspondence)|authority letter|ministry letter |
| pr05 | Missing mandatory documents | live | described | [How to send reminders to employees who have not submitted any Employee Document?](https://help.keka.com/hc/en-us/articles/39946523959569) |
| pr06 | Letters and certificates from templates | live | described | [Enabling Employee Self-Service Document Generation](https://help.keka.com/hc/en-us/articles/43668542299921) |
| pr07 | Letters that can be verified | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: verif(y|iable).{0,20}(letter|certificate)|qr code.{0,20}letter |
| pr08 | Electronic signing | live | described | [Pre Boarding FAQ's](https://help.keka.com/hc/en-us/articles/39946753229457) |
| sd01 | Service desk for staff | live | described | [Understanding Keka's Helpdesk](https://help.keka.com/hc/en-us/articles/39946632743697) |
| sd09 | Service desk for customers | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: customer (ticket|support queue|complaint) |
| sd02 | Service limits with two clocks | live | described | [keka.com/helpdesk](https://www.keka.com/helpdesk) |
| sd03 | Warning and automatic escalation | live | described | [How to Create, Track, and Escalate Support Tickets in Keka](https://help.keka.com/hc/en-us/articles/40380481463441) |
| sd04 | Service desk reports | live | described | [Accessing Helpdesk Reports](https://help.keka.com/hc/en-us/articles/39946611826321) |
| sd05 | Customer satisfaction rating | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: (csat|satisfaction).{0,30}(ticket|helpdesk|resolved) |
| sd06 | Help articles | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: knowledge base.{0,30}(helpdesk|employee)|help article.{0,20}employee |
| sd07 | Site visits | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: site visit |
| sd08 | Asset tracking and IT requests | live | described | [How can we collect asset damage charges?](https://help.keka.com/hc/en-us/articles/39946779972369) |
| fn01 | Chart of accounts | live | partial | see note (Expense GL codes described; no chart of accounts) |
| fn02 | Payroll journal to the books | live | described | [Accounting Integration with Zoho Books](https://help.keka.com/hc/en-us/articles/39946770475153) |
| fn03 | Trial balance | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: trial balance |
| fn04 | Periods and month-end close | live | partial | see note (Month-end close only partly described) |
| fn05 | Recurring journals | handover | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: recurring journal |
| fn06 | VAT return preparation | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: \bvat (return|201) |
| fn07 | Corporate tax workings | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: corporate tax (return|working) |
| fn08 | Fixed assets and depreciation | live | partial | [How can we collect asset damage charges?](https://help.keka.com/hc/en-us/articles/39946779972369) (Keka tracks assets given to employees; no depreciation) |
| fn09 | Bank reconciliation | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: bank reconciliation |
| fn10 | Supplier bills with sign-off | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: (supplier|vendor) bill|accounts payable |
| fn11 | Supplier payment batches | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: (supplier|vendor) payment |
| fn12 | Supplier statement check | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: supplier statement |
| fn13 | Budgets against actual | live | partial | see note (Keka PSA shows project budget variance; no company budget against actual found) |
| fn14 | E-invoicing readiness | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: e.?invoic |
| fn15 | Customer invoicing | live | described | [Creating and editing invoices on Keka PSA - Video](https://help.keka.com/hc/en-us/articles/39946743047441) |
| fn16 | Accountant workspace | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: accountant (workspace|access)|external accountant |
| pu01 | Purchase requisitions | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: purchase requisition |
| pu02 | Supplier quotes compared | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: \brfq\b|supplier quote |
| pu03 | Purchase orders by value | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: purchase order |
| pu04 | Goods received in parts | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: goods (received|receipt)|\bgrn\b |
| pu05 | Three-way match | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: three.?way match |
| pu06 | Commitments and open orders | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: open commitments|commitments and open |
| pu07 | Supplier performance | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: supplier performance |
| pu08 | Stock items and valuation | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: stock (valuation|count|transfer)|inventory (valuation|count) |
| pu09 | Stock locations, transfers and counts | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: stock (location|transfer)|warehouse |
| cr01 | Leads, companies and contacts | live | partial | [keka.com/opportunity-management-software](https://www.keka.com/opportunity-management-software) (Keka PSA holds opportunities; leads only partly described) |
| cr02 | Sales pipeline board | live | described | [keka.com/opportunity-management-software](https://www.keka.com/opportunity-management-software) |
| cr03 | Quotations with sign-off | live | partial | [keka.com/opportunity-management-software](https://www.keka.com/opportunity-management-software) (No customer quotation document found) |
| cr04 | Follow-ups and renewals | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: quotation follow|renewal reminder |
| cr05 | Sales reports and forecast | live | partial | [keka.com/opportunity-management-software](https://www.keka.com/opportunity-management-software) (Pipeline reports described; forecast only partly) |
| cr06 | Industry templates | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: crm template |
| ct01 | Contract register | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: contract register |
| ct02 | Templates and clauses | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: clause library|contract clause |
| ct03 | Obligations and renewal reminders | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: contract obligation |
| ct04 | Contract sign-off | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: contract.{0,20}sign.?off |
| fl01 | Company cars and fleet reminders | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: fleet|company car|vehicle |
| fl02 | Traffic fines | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: traffic fine |
| rp01 | Report library | live | described | [Using Payroll Reports on Keka](https://help.keka.com/hc/en-us/articles/39946740064913) |
| rp02 | Ask a question in plain words | live | described | [Keka MCP Connector](https://help.keka.com/hc/en-us/articles/52711896556433) |
| rp03 | Report builder and scheduled reports | live | described | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) |
| rp04 | Executive and HR dashboards | live | described | [Org Dashboard Overview](https://help.keka.com/hc/en-us/articles/39946713096465) |
| rp05 | Headcount and turnover | live | described | [Tracking attrition in the organization](https://help.keka.com/hc/en-us/articles/39946683282577) |
| rp06 | Workforce planning | live | described | [keka.com/workforce-planning](https://www.keka.com/workforce-planning) |
| rp07 | Anomaly and payroll checks | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: anomaly|payroll anomal|fraud check |
| rp08 | Labour-law what-if | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: labou?r law what.?if |
| rp10 | Open API for other systems | live | described | [Frequently Asked Questions – Keka API Usage and Integration](https://help.keka.com/hc/en-us/articles/39946809363985) |
| ca01 | Two-factor sign-in | live | described | [How to log in to Keka using two factor authentication?](https://help.keka.com/hc/en-us/articles/39946618199313) |
| ca02 | Who signs what | live | described | [Configuring and Setting Up Payroll Approval Workflow](https://help.keka.com/hc/en-us/articles/39946720810641) |
| ca03 | Second step before sensitive actions | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: re.?authenticat|step.?up (auth|approval)|fresh (code|otp) |
| ca04 | Tamper-evident audit chain | live | not_found | not found in Keka’s public pages or help centre (Keka audit logs record changes; a check that shows the log itself was altered was not found) Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: tamper|hash.?chain|immutable log |
| ca11 | Audit log of changes | live | described | [Audit Logs: Track Key Changes Across Your Organisation](https://help.keka.com/hc/en-us/articles/39946846551185) |
| ca12 | Custom roles and permissions | live | described | [Overview- Roles & Permissions](https://help.keka.com/hc/en-us/articles/39946719445393) |
| ca05 | Access review | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: access review|user access review|access certification |
| ca06 | Read-only auditor seat that ends on a date | live | partial | [Overview- Roles & Permissions](https://help.keka.com/hc/en-us/articles/39946719445393) (Keka custom roles can be read-only (Audit Manager role); no auditor seat that ends on a date) |
| ca07 | Inspection pack | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: inspection pack |
| ca08 | Hide amounts on screen | live | partial | [Setting Up Payment Information for an Employee in Keka](https://help.keka.com/hc/en-us/articles/39946724356369) (Keka hides salary on a profile with an eye icon) |
| ca09 | Data residency record | live | partial | [Keka MCP connector article (hosting regions)](https://help.keka.com/hc/en-us/articles/52711896556433) (Keka offers hosting regions including the UAE; no hosting record in the product) |
| ca10 | Data requests and retention | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: data (subject )?request|retention (run|policy)|right to erasure |
| pl01 | Arabic and English interface | live | partial | [Keka help centre: mobile language selection](https://help.keka.com/hc/en-us/search?query=language) (Keka mobile app offers languages; Arabic interface only partly described) |
| pl02 | Group view across entities | handover | partial | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) (Multiple legal entities and pay groups are an add-on; no single group view) |
| pl03 | Journal export for any accounting system | live | described | [Accounting Integration with Zoho Books](https://help.keka.com/hc/en-us/articles/39946770475153) |
| pl04 | Data import with rollback | live | described | [Importing salary and salary structure revisions in bulk](https://help.keka.com/hc/en-us/articles/39946726268305) |
| pl05 | Calendar sync | live | described | [PERFORM: Calendar blocking for Zoom 1:1s](https://help.keka.com/hc/en-us/articles/39946798699409) |
| pl07 | Mobile app for staff | handover | described | [View Upcoming Shifts on the Keka Mobile App](https://help.keka.com/hc/en-us/articles/51167859284881) |
| n01 | Employee timeline | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n02 | Employee life cycle tracker | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n03 | Standard access roles | live | described | [Overview- Roles & Permissions](https://help.keka.com/hc/en-us/articles/39946719445393) |
| n04 | Notification centre | live | described | [Using the dashboard Widgets, Posts, and Interaction Made Simple](https://help.keka.com/hc/en-us/articles/39946758284689) |
| n05 | Inbox for tasks and requests | live | described | [Using the dashboard Widgets, Posts, and Interaction Made Simple](https://help.keka.com/hc/en-us/articles/39946758284689) |
| n06 | Benefits and perks tracking | planned | described | [Creating and Managing Benefits in Keka](https://help.keka.com/hc/en-us/articles/39946714551569) |
| n07 | Core values | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n08 | Pre-boarding before day one | planned | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n09 | Social wall and announcements | live | described | [Using Announcements to Engage Your Employees](https://help.keka.com/hc/en-us/articles/39946767085329) |
| n10 | Polls | planned | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n11 | Continuous feedback | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n12 | Rewards and recognition points | planned | described | [Integrate Xoxoday with Keka to Power Employee Rewards](https://help.keka.com/hc/en-us/articles/39946805531793) |
| n13 | Gamified attendance | planned | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n14 | Selfie clock-in | live | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n15 | Geo-fenced clock-in | handover | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n16 | Continuous location punching | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n17 | UAE statutory leave types | live | described | [End of Service Gratuity in GCC Countries](https://help.keka.com/hc/en-us/articles/39946742534033) |
| n18 | Advanced shift scheduling | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n19 | Live biometric reader sync | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n20 | Automatic distance calculation | planned | described | [Configuring Distance Calculation for Fuel Reimbursement in Keka](https://help.keka.com/hc/en-us/articles/39946807735441) |
| n21 | Pension contributions in the pay run | planned | described | [Understanding Social Insurance Contributions for GCC Countries](https://help.keka.com/hc/en-us/articles/39946695342353) |
| n22 | DIFC savings scheme (DEWS) | handover | described | [Managing DEWS Contributions in Keka (DIFC Free Zone)](https://help.keka.com/hc/en-us/articles/39946838915345) |
| n23 | Pay groups and multiple legal entities | live | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n24 | IBAN check as it is typed | live | partial | [PAYROLL: WPS formats for RAK Bank, Commercial Bank of Qatar, ANB, ENBD & HSBC Bank](https://help.keka.com/hc/en-us/articles/44621463330065) |
| n25 | Salary file check before upload | live | partial | [PAYROLL: WPS formats for RAK Bank, Commercial Bank of Qatar, ANB, ENBD & HSBC Bank](https://help.keka.com/hc/en-us/articles/44621463330065) |
| n26 | Payroll cash-flow forecast | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: cash.?flow forecast |
| n27 | Sales commission runs | live | partial | [Managing Earnings and Deductions in Keka](https://help.keka.com/hc/en-us/articles/39946786502801) (Keka pays commissions as an earning; no separate signed-off commission run found) |
| n28 | Recurring charges check | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: recurring charges |
| n29 | Bonus pool drafts | handover | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: bonus pool |
| n30 | Remittance split | handover | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: remittance |
| n31 | Direct bank payment | planned | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: direct bank (payment|api)|bank api |
| n32 | Dependants and their visas | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: dependants? |
| n33 | ILOE unemployment insurance records | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: iloe|unemployment insurance |
| n34 | Health insurance records | live | partial | [Creating and Managing Benefits in Keka](https://help.keka.com/hc/en-us/articles/39946714551569) (Keka describes benefits (US-style); no UAE health-insurance register found) |
| n35 | Safety incidents | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: safety incident|incident report |
| n36 | Nafis programme data for Emirati staff | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: nafis|tawteen|emirati |
| n37 | Company licence and establishment card expiry | live | described | [Expiry settings for Org documents](https://help.keka.com/hc/en-us/articles/39946816337553) |
| n38 | Confidential concerns | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: confidential (concern|report)|whistle |
| n39 | Internal job board | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n40 | Live job boards (LinkedIn, Bayt, GulfTalent, Indeed) | planned | described | [Keka Hire integration with Indeed](https://help.keka.com/hc/en-us/articles/39946792320401) |
| n41 | Custom hiring stages | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n42 | Candidate portal | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n43 | Video interviews | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n44 | Candidate tags | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n45 | Job descriptions with the bank's rules | live | partial | [Creating and Managing Job Description Templates](https://help.keka.com/hc/en-us/articles/39946620025361) (Keka Hire has job description templates; no rule check against the bank's hiring rules found) |
| n46 | Performance improvement plans | planned | described | [Navigating the Performance Improvement Plan (PIP) Module in Keka HR](https://help.keka.com/hc/en-us/articles/39946630129297) |
| n47 | Development plans | handover | described | [Calibrate Employee Ratings with Filters and Bell Curve Comparison](https://help.keka.com/hc/en-us/articles/42763026772497) |
| n48 | Competency framework | planned | described | [Managing competencies for your employees](https://help.keka.com/hc/en-us/articles/39946787367313) |
| n49 | Promotions with sign-off | live | described | [How to Automate Salary Revisions and Promotions After Performance Reviews?](https://help.keka.com/hc/en-us/articles/39946804404497) |
| n50 | Performance insights | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n51 | Skill analytics | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n52 | Pay equity by group | live | partial | [Comparing Employee Competitiveness](https://help.keka.com/hc/en-us/articles/39946630066193) |
| n53 | Role review prompts | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: role (creep|review) |
| n54 | Bus-factor check | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: bus.?factor|single point of |
| n55 | Leaver knowledge capture | live | partial | see note (Keka lists exit tasks and delegation of pending items on exit; no knowledge-capture record found) |
| n56 | New-hire progress | live | partial | see note (Keka lists onboarding tasks and pre-boarding; no new-joiner progress view against a plan found) |
| n57 | Workflow automation | live | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n58 | Assistant over the company's own records | live | described | [Keka MCP Connector](https://help.keka.com/hc/en-us/articles/52711896556433) |
| n59 | Scheduled reports by e-mail | live | described | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) |
| n60 | Reports by SFTP | planned | described | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) |
| n61 | Labour-law change watch | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: labou?r law (change|update|watch) |
| n62 | Emiratisation optimiser | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: emiratis |
| n63 | Reorganisation sandbox | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: reorgani[sz]ation (sandbox|simulat)|org.{0,10}simulat |
| n64 | Workforce report for ESG | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: \besg\b |
| n65 | Sign-off speed | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: sign.?off (speed|latency)|approval turnaround |
| n66 | Step-up sign-off | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: step.?up |
| n67 | Decision log | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: decision log |
| n68 | Payroll forecast | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: payroll forecast |
| n69 | Single sign-on | handover | described | [Set Up Microsoft Active Directory SSO (OIDC) with Keka](https://help.keka.com/hc/en-us/articles/41086865947025) |
| n70 | Sign in with a mobile code | planned | described | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) |
| n71 | IP address allow-list | planned | described | [Keka help centre: IP restrictions (research matrix B)](https://help.keka.com/hc/en-us/search?query=IP+restriction) |
| n72 | Audit log export | live | described | [Audit Logs: Track Key Changes Across Your Organisation](https://help.keka.com/hc/en-us/articles/39946846551185) |
| n73 | AI use with rules, masking and audit | live | described | [Keka MCP Connector](https://help.keka.com/hc/en-us/articles/52711896556433) |
| n74 | Support access granted by the bank | planned | described | [Keka MCP Connector](https://help.keka.com/hc/en-us/articles/52711896556433) |
| n75 | Webhooks | handover | described | [Frequently Asked Questions – Keka API Usage and Integration](https://help.keka.com/hc/en-us/articles/39946809363985) |
| n76 | Right-to-left layout | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: right.to.left|\brtl\b |
| n77 | Notices by e-mail and chat | handover | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n78 | Named connectors | live | described | [Accounting Integration with Zoho Books](https://help.keka.com/hc/en-us/articles/39946770475153) |
| n79 | Accounting connectors (QuickBooks, Zoho, Xero, NetSuite, SAP, Dynamics) | planned | described | [NetSuite integration with keka](https://help.keka.com/hc/en-us/articles/51331011731217) |
| n80 | Microsoft 365 and Google directory sync | planned | described | [Set Up Microsoft Active Directory SSO (OIDC) with Keka](https://help.keka.com/hc/en-us/articles/41086865947025) |
| n81 | Background verification provider link | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n82 | Digital signature providers | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n83 | UAE Pass sign-in | planned | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: uae pass |
| n84 | WhatsApp and SMS notices | planned | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: whatsapp|\bsms\b |
| n85 | Slack and Microsoft Teams notices | planned | described | [How to integrate slack notification ?](https://help.keka.com/hc/en-us/articles/39946738383249) |
| n86 | Bank statement import | live | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: bank statement import|import bank statement |
| n87 | E-invoicing provider exchange | planned | not_found | not found in Keka’s public pages or help centre Search: help-centre corpus (2,429 articles) and keka.com page list, 1 Dec 2026, regex: e.?invoic|peppol |
| n88 | Project billing and timesheets | live | described | [Keka PSA: timesheets and billing](https://help.keka.com/hc/en-us/articles/39946813428369) |
| n89 | Project management | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n90 | Revenue forecasting | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n91 | Salesforce and Jira connectors | planned | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
| n92 | Travel desk | live | described | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) |
