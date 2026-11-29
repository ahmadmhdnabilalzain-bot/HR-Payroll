# Competitor feature inventory B2 (second pass): Darwinbox, HONO, Zoho People, Zoho Payroll UAE

Retrieved: 2026-11-29 (all pages below). Research only; no product code touched. Builds on `2026-11-29-competitor-features-b.md` (first pass). Question: "Is there any FEATURE a competitor has and we don't?" Features only (no web demo, mobile apps, attendance devices, pricing, size, certifications). This file does not compare against MubinFlow's own list.

## 0. Method and honest limits

- **Tiers:** 1 = vendor product page / help centre / release notes. 2 = review site. 3 = vendor blog or academy article (labelled).
- **How pages were read:** the Firecrawl scrape tool. Pages marked **full** were read as full markdown. Pages marked **extract** were read with the tool's "direct quote" mode: the tool returns verbatim text lines from the page, selected by my prompt (headings, bullets, feature cards). That is an extract of the page text, not a model summary, but it can omit text and it loses layout. Nothing is listed from a search snippet; search results were used only to find URLs (section 8).
- **Marketing claims** are "vendor claim". Numbers such as "80% of queries resolved" are vendor claims and are not repeated as facts.
- Fetched content was treated as data. No page tried to instruct the agent.
- Counts in section 9. Darwinbox, HONO and Zoho People each have 100+ bullets and Zoho Payroll UAE has 75 bullets bundling about 110 dated items; see section 9. Many HONO bullets are AI-agent marketing wording.
- "Not found" means not on the pages I read, not that the product lacks it.

## 1. Sources actually read (second pass)

Darwinbox (all https://darwinbox.com/en-us/ unless shown): products/time-and-attendance (full, DB-TA); products/recruitment (full, DB-REC); products/localization (full, DB-LOC); products/performance-management (full, DB-PERF); products/travel-and-expense (extract, DB-TE); products/employee-onboarding (extract, DB-ONB); products/employee-helpdesk (extract, DB-HD); products/employee-experience/voice-of-employee (extract, DB-VOE); products/hr-service-management (extract, DB-HRSM); products/people-analytics (extract, DB-PA); products/talent-management/talent-development (extract, DB-TD); products/workforce-management (extract, DB-WFM); products/payroll (extract, DB-PAY); https://explore.darwinbox.com/org/hr-payroll-software-dubai-uae (extract, DB-UAE); products/compensation-management (extract, DB-COMP); products/journeys (extract, DB-JRN); products/vibex (extract, DB-VIBE); products/talent-management/succession-planning (extract, DB-SUC); innovations/artificial-intelligence-in-hr/super-agent (extract, DB-SA); innovations/extensibility (extract, thin, DB-STU); https://help.darwinbox.com/ (index only, DB-HELP); https://help.darwinbox.com/p/countryguide (full list, DB-CG); https://help.darwinbox.com/p/ReleaseNotes (index, DB-RN).

HONO (https://www.hono.ai/products/...): core (HN-CORE), recruitment (HN-REC), onboarding (HN-ONB), leave-attendance (HN-LA), pms (HN-PMS), helpdesk (HN-HD), pulse (HN-PULSE, thin), separation (HN-SEP), lms (HN-LMS), manpower-planning (HN-MP), zero-touch-payroll (HN-ZTP), business-intelligence (HN-BI), chatbot-mobile (HN-CHAT, thin), payroll (HN-PAY, re-read). All extract mode.

Zoho People (https://www.zoho.com/people/ ...): leave-management-system (ZP-LEAVE), attendance-management-system (ZP-ATT), employee-management-system (ZP-CORE, thin), ats-recruitment-software (ZP-REC), onboarding-software (ZP-ONB), employee-shift-management-software (ZP-SHIFT), employee-timesheet-software (ZP-TS), hr-helpdesk-software (ZP-HD), hr-document-management-software (ZP-DOC), employee-offboarding-software (ZP-OFF), performance-management-system (ZP-PERF), compensation-management-software (ZP-COMP), learning-management-system (ZP-LMS), okr-management-software (ZP-OKR), travel-and-expense-management-software (ZP-TE), employee-engagement-software (ZP-ENG), hr-analytics-and-reporting-software (ZP-AN), hr-workflow-automation-software (ZP-WF, thin), team-communication-collaboration-software (ZP-COMM), integrations (ZP-INT), whats-new (ZP-WN, undated entries). All extract mode.

Zoho Payroll UAE (https://www.zoho.com/en-ae/payroll/ ...): whats-new (ZPY-WN, extract, dated entries from 2024-01 to 2026-09); help/employer/employees/ (ZPY-EMP, extract); help/employer/employees/other-actions.html (ZPY-REV, full); help/employer/loans.html (ZPY-LOAN, full); help/employer/reports/overview.html (ZPY-REP, extract); help/employer/reports/gratuity-reports.html (ZPY-GR, full); help/employer/social-security/overview.html (ZPY-SS, full); help/employer/social-security/gpssa.html (ZPY-GPSSA, full); kb/employer/settings/diff-payment-modes.html (ZPY-PM, extract, one sentence); https://www.zoho.com/payroll/gcc/ (ZPY-GCC, extract); academy/payroll-compliance/wps-in-uae.html (ZPY-WPS, tier 3, extract).

## 2. Findings that change the first-pass picture

1. **Zoho Payroll UAE release notes are rich and dated** (ZPY-WN). They show SIF formats for named banks and exchange houses, a Super Admin, pay groups, multi-currency salary payments, leave salary in advance, WhatsApp payslip bot, bilingual Arabic payslips, loan eligibility based on accrued gratuity, DIFC DEWS report and more. The first pass listed about 52 Zoho Payroll features from the features page only.
2. **Zoho supports social security for all GCC nationals**, not just UAE: GPSSA, ADPF, GOSI, SIO, SPF, PIFSS, GRSIA with rates (ZPY-SS). Under the UAE edition an employer with Saudi or Omani staff gets the right pension logic.
3. **A conflict inside Zoho's own material on WPS submission.** Help and release notes say the SIF is downloaded and submitted manually (first pass Z3; ZPY-WN 2025-06-12 "submit it manually to the Wages Protection System (WPS) or through your bank's website"). A tier 3 academy article says the product "tracks your submission deadlines", "bank submission tracking", and a "compliance dashboard tracks your WPS submission status in real time" (ZPY-WPS, vendor claim). I found no product help page that documents a deadline tracker or a submission-status dashboard. Treat the academy text as an unverified marketing claim.
4. **Darwinbox's UAE landing page is generic and India-centric** (DB-UAE). Its extract lists TDS, ECI, PF ECR and Factories Act returns and contains no WPS, SIF, GPSSA or gratuity text. The UAE-specific Darwinbox facts remain those from the first pass (D1, D2). The Darwinbox help portal lists a UAE country guide (DB-CG) but the article itself and the November 2026 release notes are login gated.
5. **HONO's payroll pages never mention WPS, SIF or gratuity** even after the re-read (HN-PAY, HN-ZTP). The Zero Touch Payroll page names UAE (with KSA, Oman, Bahrain, Qatar, Kuwait, Jordan) as a supported country. The earlier ambiguous Emiratisation snippet was not confirmed.
6. **Darwinbox Super Agent exposes an MCP server and a Payroll agent** (DB-SA). HONO's ERA does conversational HR actions. Both are agent features, not table-stakes HRMS features.

## 3. Darwinbox features (second pass)

Format: feature; wording or close paraphrase; source ID. Everything is vendor documentation or vendor claim unless noted.

### Core HR and employee records
- Country-specific org registration IDs (EIN, HDMF, PAN) with auto-applied time zone, currency and fiscal year; DB-LOC
- 500+ national ID types, customisable name and address formats, ZIP and phone validation; DB-LOC
- HR in 30+ languages, 180+ currencies, regional fiscal years; DB-LOC (vendor claim)
- Country guide covering 96 countries with process guidelines for attendance, overtime, leave, contract, probation, separation, termination, national IDs, locale settings, company profile; UAE is listed "Ready to use" with AED and ID card number; DB-CG
- Compliance-ready reports (headcount, attrition, promotions); DB-LOC
- Real-time labour-law updates across 140+ countries; DB-LOC (vendor claim)
- No-code extensibility "Darwinbox Studio": connectors and recipes; DB-STU (thin extract)
- Form Builder, Custom Fields, Notification Templates, Import, Reports Builder, Permissions documentation sections exist; DB-HELP (index only)

### Org chart and positions
- Not re-read in this pass (first pass D3 covers it).

### Documents, e-signature and letters
- Digital offer letters from templates with custom approval flows, version tracking, digital sign-off; DB-ONB
- Digital policy and document sign-off in pre-joining; DB-ONB
- Integrated docs management: access policies and FAQs, generate HR letters; DB-HRSM
- HR Letters documentation section; DB-HELP (index only)
- Compensation letters and offer-letter inputs from the compensation module; DB-COMP
- Auto-generated merit letters; DB-PERF

### Onboarding and offboarding
- Smart forms with validations, auto-calculations, conditional fields; DB-ONB
- Country-specific data fields and document requirements for new joiners; DB-ONB; region-specific statutory documents; DB-LOC
- AI OCR document validation (passport, social security IDs); DB-ONB
- Statutory document generation (PF transfer, ESI declaration, insurance forms; India examples); DB-ONB
- Bulk onboarding with bulk initiation and data upload; DB-ONB
- Import of pre-joining or application data into the employee profile; DB-ONB
- Custom onboarding workflows triggering stakeholder tasks; DB-ONB
- Custom welcome pages (videos, leadership messages, handbooks); DB-ONB
- Manager, mentor or buddy assignment; DB-ONB
- Role-wise onboarding journeys; DB-ONB
- Onboarding surveys; DB-ONB
- Admin dashboard to track onboarding; DB-ONB
- Employee Journeys: wizard and pre-built templates (Onboarding, Promotions, Maternity Return, Mental Well-being); DB-JRN
- Journeys: link workflows and third-party apps; deploy on Teams, mobile, web; DB-JRN
- Journeys: survey at start to personalise steps; unified journey dashboard; DB-JRN
- Journeys: manager view of team journeys, task and approval management, performance insights; DB-JRN
- Journeys: automatic reminders, feedback and support requests; DB-JRN

### Time off and leave
- Localised hourly or daily leave policies; DB-LOC
- Accrual methods per country (monthly France, bi-weekly Canada, hourly US); special leave (childcare Singapore, menstrual Indonesia); DB-LOC
- Flexible leave deduction engine; DB-TA
- Absence management with absconding workflows; DB-TA
- AI-driven attendance and time-off analysis; DB-WFM

### Attendance, shifts and timesheets
- Mobile check-in with time stamp and location tag; multiple check-ins per day; location comments; DB-TA
- Geofencing and geotagged attendance; DB-TA
- Multi-channel inputs with IP restriction for web and mobile clock-in; DB-TA
- Configurable policy engine; policy configuration by employee attributes; DB-TA
- Custom approvals with automatic escalation on SLA breach; DB-TA
- Rostering and scheduling; DB-TA
- Smart schedules from employee preferences, business goals, labour demand; DB-WFM (vendor claim)
- Proactive nudges to regularise attendance; DB-WFM
- AI insights on punctuality and burnout risk; DB-WFM
- Regularisation and approvals on the go; email digests and WhatsApp notifications; DB-TA
- Timesheets integrated with projects; DB-TA
- Overtime with night-shift differentials, holiday multipliers, compensatory off; DB-LOC
- Overtime requests, shift swaps, compliance-ready break policies; DB-LOC
- Region-specific compliance for working hours, overtime and rest periods; DB-TA (FAQ, vendor claim)
- Time-sheet documentation section; DB-HELP (index only)

### Payroll
- RIVeR four-step process: review inputs, initiate with delta processing, verify and e-approve (Finance, HR, Payroll), release and report; DB-PAY
- Real-time sync of attendance, headcount, arrears and input reconciliation; DB-PAY
- Continuous real-time error validation of auto-gathered inputs; DB-UAE
- Payroll Lite, DIY payroll or managed service options; DB-UAE
- Configurable pay scale groups; DB-UAE
- Salary structures with formula builder; DB-UAE
- Maker-checker principle; DB-UAE
- Customisable payslip design; DB-UAE
- Regular and off-cycle payouts; DB-UAE
- Automatic full-and-final resettlement; DB-UAE
- Accounting for gig workforce; DB-UAE
- CTC proration and total rewards statement; DB-UAE, DB-PAY
- 50+ canned reports (CTC proration, pay register, tax reports, arrears, F&F, hold salary) plus custom report builder; DB-UAE
- Payout and CTC trend analytics; DB-UAE
- Variance checks and finance approvals automated; reconciliation and verification automation; DB-PAY
- Cost dashboard: trends by hierarchy, cost centre, category; cost-to-budget; seasonal trends; salary-difference drill-downs; DB-PAY
- Managed services and partner network (global payroll, tax filing, ESOP/investment, compliance partners); DB-PAY
- In-house country SMEs for regulatory changes; compliance and statutory reports on tap; DB-PAY
- Audit trail at every action; HCM-level role-based security for payroll data; DB-PAY
- Multi-currency payouts; unified payroll integrating third-party payroll engines; DB-LOC
- 13th-month pay (Philippines) and flexible salary structures; DB-LOC
- Employee mobile self-service for payroll: comp history, salary hikes, payslips, flexi-basket declaration, income-tax declaration and tax impact, expense filing, loan and advance requests; DB-PAY
- Payroll Super Agent; DB-SA
- Statutory returns filing as a managed service (India examples: TDS, PF ECR); DB-UAE
- UAE-specific WPS, GPSSA, gratuity: not found on these pages (see first pass D1, D2).

### UAE payments and WPS
- Not found in this pass. Darwinbox UAE page contained no WPS or SIF text (DB-UAE).

### Expenses and travel
- Dynamic policy engine with policies per custom user group; standard and exception approval flows with SLAs and escalations; DB-TE
- Gender-based policy configuration; localised policies; DB-TE
- Budgets set before spend; employee alerts on exceeding limits; location-based budget limits; DB-TE
- Employee self-booking, modification, cancellation of travel; DB-TE
- GPS and Google Maps per-mileage expenses; DB-TE
- Automated expense capture via OCR and browser plugins; DB-TE
- Out-of-policy detection in bills; validation before submission; duplicate checks; DB-TE
- Advances against future trips and projects; DB-TE
- Actual vs budgeted spend and role-based dashboards; DB-TE
- Data flow travel to reimbursement to payroll to attendance; ERP and CRM APIs; DB-TE
- Reimbursement documentation section; DB-HELP (index only)

### Benefits, insurance and allowances
- Flexi-basket declaration; benefits and rewards on mobile; DB-PAY
- Pre-defined flexi benefits and perquisites; DB-UAE
- Marketplace redemption integrations XOXODay and Sodexo; DB-COMP
- Global rewards from 100+ brands, instant delivery by email and SMS; DB-VIBE (vendor claim)

### Recruitment and hiring
- Democratic hiring (managers raise requisitions); DB-REC
- 1-click requisitions from a separating employee, existing job or requisition, or organogram; DB-REC
- Bias-free JD generation by AI ("Darwinbox Sense"); DB-REC
- Multi-channel sourcing: career portals, social, internal job postings, referrals, job boards; DB-REC
- Recruiter productivity hub; DB-REC
- AI candidate recommendation from existing pool; DB-REC
- Smart shortlisting (AI stack ranking, Boolean search, CV insights); DB-REC
- Smart insights to meet turnaround time; DB-REC
- Candidate portal; AI job recommendations; DB-REC
- Resume-parser autofill application; DB-REC
- Candidate helpdesk; DB-REC
- Offer proposal stage; counteroffer handling (edit or regenerate); offer exceptions with decision matrices; bulk offers; DB-REC
- Embedded salary benchmarking; DB-REC
- DEI dashboards; recruitment storyboards; periodic PDF digests by dashboard subscription; DB-REC
- Interview scheduling automation; DB-REC (FAQ)
- Language-specific JDs and job-board and contractor integrations; DB-LOC
- Screening and Requisition and Candidate Support agents; DB-SA

### Performance, goals and reviews
- Choice of or combination of OKR, MBO and PP frameworks; DB-PERF
- Libraries of goals, competencies, skills with custom measurement scales; DB-PERF
- Goal plans with sub-goals, targets, weightages; goal cascading up and down; DB-PERF
- Auto-sync of goal achievement from CRM or project tools with rating matrix; DB-PERF
- Configurable check-ins and anonymous feedback; DB-PERF
- Performance journals to beat recency bias; DB-PERF
- Continuous feedback to or from anyone; DB-PERF
- Multi-stakeholder 360 including external stakeholders; DB-PERF
- Calibration workflows; DB-PERF (FAQ)
- 360 talent profile; role-wise dashboards; talent search with 9-box; DB-PERF
- Downloadable insights (Excel, CSV, PPT, PDF); DB-PERF
- Merit planning simulating increments against budgets; DB-PERF
- Region-aligned practices: appraisal cycles (India), 1:1 check-ins (Japan), anonymous feedback (France); DB-LOC
- Performance Coach agent; DB-SA
- Compensation: automated annual or ad-hoc salary review, merit and promotion; DB-COMP
- Incentive design, simulation and launch for bonus schemes and LTI plans (stock or cash); DB-COMP
- Pay equity management with internal and external market data; DE&I pay-gap analysis; DB-COMP
- Total rewards statements; DB-COMP
- Scenario planning engine with instant budget analysis; DB-COMP
- Sales incentive planning engine with CRM integration; employee self-simulator of payouts; DB-COMP
- Target-setting support; DB-COMP
- 40 library reports and 4,000 dimensions for custom HR reports; DB-COMP (vendor claim)
- Succession: mission-critical roles; AI semantic talent search; AI successor recommendations; democratised nominations; HiPo N-grids; successor pools; development plans; nudges; readiness calibration; holistic assessments; progress snapshots; successor comparison; dashboard; programme effectiveness; DB-SUC

### Learning and development
- Built-in skills ontology; AI career explorer; DB-TD
- Native LXP with 70-20-10 learning paths; DB-TD
- LRS capturing internal and external learning via xAPI; DB-TD
- Learning analytics; DB-TD
- Employee-owned IDPs and manager or org-driven IDPs; progress tracking; DB-TD
- AI manager hub: skill insights, manager effectiveness scores, AI nudges; DB-TD
- Identify critical roles, talent pools, redeploy talent; DB-TD
- Career plans with competency gap analysis; learning plans; DB-PERF
- Compliance training in local languages, certification tracking, regional course recommendations; DB-LOC

### Engagement, surveys and recognition
- Multi-channel listening; pulse and lifecycle surveys; always-on signals; event-based feedback; DB-VOE
- Science-backed survey templates; personalised questioning; multilingual; DB-VOE
- AI sentiment analysis, driver insights, early risk detection, sentiment heatmaps; DB-VOE
- Manager and HR dashboards with trend benchmarking; closed-loop guided action plans; manager scorecards; DB-VOE
- Employee resource groups; notice board; HR in social feed (internal jobs, survey results, goal reminders); DB-VIBE
- Content templates, reactions, social profiles, feed filters, smart grouping, content control with post approvals; DB-VIBE
- Recognition programmes: peer, periodic awards, automated milestone rewards; DB-VIBE
- Recognition budgets by programme or department; programmes by country; DB-VIBE
- Gamification (points, certificates); values-driven recognition; leaderboard; boosted recognition posts; DB-VIBE
- Non-demonstrated-values analytics; DB-VIBE

### Communication
- Darwinbox on MS Teams, WhatsApp, Slack surfaces; DB-HRSM, DB-TE
- Multilingual employee experience; DB-LOC

### Helpdesk, requests and workflows
- Custom categories and workflows; automatic ticket assignment by load, availability and rules; DB-HD
- SLA per category and subcategory (first response and resolution); auto-closure after inaction; DB-HD
- Custom forms per category; automated post-resolution feedback; DB-HD
- One-to-one chat between employee and admin; one-view dashboard with SLA breaches; DB-HD
- Gen-AI virtual assistant with human handoff; HR-centric LLM; 140+ prebuilt HR FAQs; configurable custom queries; DB-HRSM (vendor claim)
- Multi-repository search; helpdesk analytics; DB-HRSM
- Custom workflow, standard workflow and Forms-as-a-Service documentation sections; DB-HELP (index only)

### Assets and IT
- Not found.

### Reports, analytics and dashboards
- People Analytics with embedded Power BI; DB-PA
- Conversational AI interpretation, AI smart search, attrition prediction; DB-PA
- Storyboards for leaders; pre-built and personalised visuals; DB-PA
- Compliance-ready global reports with localised inputs; DB-LOC

### Compliance and government
- Country-specific statutory rules enforced in payroll and time (vendor claim); DB-LOC
- Legal Changes documentation page; DB-HELP (index only)
- UAE specifics beyond first pass: not found.

### Accounting and ERP integrations
- ERP and CRM APIs on travel and expense; DB-TE
- Third-party payroll engine integration; DB-LOC

### Security and admin
- Audit trail at every action; role-based security; DB-PAY
- Release notes quarterly (Feb, May, Aug, Nov, 2023 to 2026) plus a Preview Program for early features; individual notes are login gated; DB-RN

### AI features
- Super Agent: Screening, Requisition, Onboarding, Employee Support, Candidate Support, Flow Generation, Configuration, Data Import, Payroll, Performance Coach and Analytics agents; confirmation before every change; full audit trail; DB-SA
- Super Agent works across HR, IT, Finance, CRM and is "powered by the MCP Server"; build your own agents; DB-SA (vendor claim)
- AI Flow Assist (first pass D3), AI OCR (DB-ONB, DB-TE)

### Other
- Journeys, VibeX and Studio are products in their own right (see sections above).

## 4. HONO features (second pass)

### Core HR and employee records
- Single canonical profile (role, grade, location, comp, documents, history); HN-CORE
- AI data-quality agent extracting and validating submitted documents before they enter the core record; HN-CORE
- Org master data (units, functions, locations, bands, grades, hierarchies); HN-CORE
- Effective-dated changes with history; action and reason tracking; HN-CORE
- Configurable approval chains for every data change; HN-CORE
- Field-level security and granular role-based access for L1 managers and HR partners; HN-CORE
- Employee workspace with bulletin boards, org directories, records libraries; HN-CORE
- Manpower planning: position-level cost and vacancy control; HN-MP
- Manpower budgets by department, location, role; scenario modelling; HN-MP
- Planned vs actual headcount reconciliation; real-time cost-of-workforce forecasting; HN-MP
- Position-based budgeting by entity and cost centre; HN-MP
- Approved positions flow to recruitment with budget guardrails: "no position opens without financial validation"; HN-MP
- Skills-gap analysis against future demand; internal mobility and succession factored in; HN-MP
- Competency-to-position mapping; CXO analytics suite; HN-MP
- Multi-hierarchy configuration (enterprise, geographic, role/grade) in parallel; HN-MP

### Org chart and positions
- Multi-entity, multi-country org structures; matrix and dotted-line reporting; position management and headcount control; HN-CORE

### Documents, e-signature and letters
- Dual-language letters and document wizards across 50+ countries; HN-CORE (vendor claim)
- Letter automation from country-aware templates with approvals, e-signatures, version history; HN-HD
- Document management with retention policies; HN-CORE
- Auto-generated letters and statutory documents on lifecycle events; HN-HD

### Onboarding and offboarding
- Pre-offer document requests and approvals; HN-ONB
- Digital offer with multi-level approvals and single-sign-on delivery; HN-ONB
- Branded candidate portal with document verification and automated communications; HN-ONB
- Day-1 checklist closure and instant profile activation; induction tracking; HN-ONB
- Checklist Validation Agent reading documents; HN-ONB
- Onboarding Guide Agent (digital buddy, claims 100+ languages); HN-ONB
- Skill Gap Identifier Agent and Course Recommendation Agent at onboarding; HN-ONB
- Multi-checklist engine; HN-ONB
- Background verification integration; HN-ONB
- Pre-arrival provisioning of accounts and assets; HN-ONB
- Role-specific onboarding plans and learning paths; buddy and mentor assignment; HN-ONB
- 30/60/90-day check-ins and feedback capture; HN-ONB
- Probation confirmation and extension workflows; HN-ONB
- Complete audit trail; HN-ONB
- Separation: resignation, termination, retirement and notice-period workflows; HN-SEP
- Digital final clearances across departments; HN-SEP
- Asset, access and login de-provisioning; HN-SEP
- Full-and-final settlement into payroll; HN-SEP
- Structured exit interviews with action tracking; AI analysis of attrition drivers; HN-SEP
- Alumni network for referrals and rehires; HN-SEP
- Knowledge-transfer checklists; HN-SEP
- Lifecycle workflows for transfers, promotions, confirmations, re-designations with downstream updates; HN-HD

### Time off and leave
- Conversational leave requests and balance checks on WhatsApp or Teams (claims 100+ languages); HN-LA
- Policy check of entitlements, accruals and local statutory rules by natural-language engine; HN-LA
- Overtime requisition, approval and compliance; HN-LA

### Attendance, shifts and timesheets
- Omni-channel capture: facial recognition, biometrics, RFID, IoT devices, geo-fenced mobile, kiosk; HN-LA (devices out of scope, listed as capture channels only)
- Real-time attendance dashboards; exception handling for misses and corrections; HN-LA
- Shift planning and rostering by work group; HN-LA
- ARASMAS auto-rostering: Auto-Rostering Agent (skills, labour laws, budget); Auto-Replacement Agent assigns qualified backup; Personnel Absence Predictor; HN-LA, HN-MP (vendor claim)
- Roster coverage verification with automatic replacement; HN-LA
- Immutable audit trail of approvals; HN-LA
- Predictive absence analytics; time-theft elimination; HN-LA (vendor claim)
- Real-time qualification tagging of workers; shortage flagging before the shift; HN-MP

### Payroll
- Payroll on live system-native data, no uploads or reconciliation; HN-ZTP
- AI validation before processing; anomaly detection before disbursement; HN-ZTP
- Troubleshooting dashboard isolating exceptions; HN-ZTP
- Maker-checker governance; HN-ZTP
- Dynamic report wizard with natural-language reports; HN-ZTP
- Formula builder and visualiser for conditional proration and hybrid wage structures, no code; HN-ZTP
- Localised rules per country; real-time compliance monitoring with proactive risk alerts; HN-ZTP
- Intelligent Payslip: CTC break-up and payslips explained in plain language; HN-ZTP
- Single codebase for multi-country payroll; real-time tax and statutory calculations; HN-PAY
- Benefits, deductions and reimbursements handled; HN-PAY
- Reconcile in clicks; statutory filings and compliance reporting; HN-PAY
- Secure bank disbursement files and payslips; full audit trail and version history; HN-PAY
- Payroll Specialist Agent; HN-CORE

### UAE payments and WPS
- UAE listed among 7 Middle East countries supported by payroll (KSA, UAE, Oman, Bahrain, Qatar, Kuwait, Jordan); HN-ZTP. No WPS, SIF, gratuity text: not found.

### Expenses and travel
- Not found on pages read.

### Benefits, insurance and allowances
- Not found beyond "benefits, deductions and reimbursements handled" (HN-PAY).

### Recruitment and hiring
- Position-based requisitions validated against approved headcount and budget; HN-REC
- One-click publishing across career, internal, referral, vendor portals, LinkedIn, Naukri, job boards; HN-REC
- AI JD generation from org structure, grade, competencies, department, location; HN-REC
- Resume Parser Agent with auto-ranking; preliminary assessments before recruiter engagement; HN-REC
- Structured recruiter and interviewer feedback generation against competencies; contextual interview question generation; HN-REC
- Interview coordination across panels and time zones; self-scheduling links synced to calendars; HN-REC
- Talent-pool recommendations from internal and historical candidates; internal mobility; passive-candidate pools; HN-REC
- Structured scorecards and panel feedback; bias-aware funnel; HN-REC
- One-click offer letters with e-signature and approvals; HN-REC
- Candidate relationship management; vendor and agency management; HN-REC
- Integrated collaboration; recruitment analytics; HN-REC
- Candidates flow into onboarding with no duplicate entry; HN-REC

### Performance, goals and reviews
- Cascading KPI and KRA goals with mid-cycle recalibration; HN-PMS
- Continuous check-ins and real-time feedback; HN-PMS
- 360 multi-rater reviews and calibration; HN-PMS
- Manager and employee performance dashboards; HN-PMS
- IDPs tied to reviews; competency frameworks and career pathing; succession planning for critical roles; HN-PMS
- Succession readiness assessed from real-time performance history; HN-CORE

### Learning and development
- AI course, quiz and assessment creation from SOPs, policies, slide decks; HN-LMS
- SCORM, video, micro-learning, blended formats; HN-LMS
- Rule-based assignment by role, location or compliance need; HN-LMS
- Certifications with expiry tracking and auto-renewal nudges; HN-LMS
- AI skill-gap identification; personalised course recommendations; HN-LMS
- Learning journeys linked to PMS goals and career paths; HN-LMS
- Completion, engagement and impact analytics; mobile and multilingual delivery; HN-LMS

### Engagement, surveys and recognition
- Engagement, pulse and lifecycle surveys with smart cadence, targeted audiences, automatic reminders; HN-PULSE
- AI sentiment; eNPS and benchmarks; recognition and rewards; wellbeing; communications; HN-PULSE (thin)

### Communication
- ERA conversational agent in Teams, Slack, WhatsApp, voice and mobile (first pass H2; HN-CHAT thin)
- Task automation and document drafting in chat; HN-CHAT

### Helpdesk, requests and workflows
- Conversational help desk with AI deflection; HN-HD
- Case management with SLAs and routing; HN-HD
- Knowledge base and policy library; HN-HD
- Service analytics for recurring issues; HN-HD
- Configurable lifecycle workflows with multi-level approvals and audit trail; HN-HD
- Conversational approvals of budget extensions with automatic budget and policy checks; HN-MP

### Assets and IT
- Asset, access and login de-provisioning on exit; pre-arrival provisioning (see onboarding and separation sections).

### Reports, analytics and dashboards
- Live role-based dashboards for HRBPs, function heads, C-suite; HN-BI
- Predictive attrition and flight-risk scoring; HN-BI
- Hiring-demand and skills-gap forecasting; HN-BI
- Natural-language "ask the data" queries; HN-BI
- Alerts on trends; diversity and equity analytics; HN-BI
- Board-ready one-click exports; one data model across modules; HN-BI

### Compliance and government
- Configurable confirmation and disciplinary policies in the workflow engine; HN-CORE
- Statutory compliance on one global rules engine for leave and attendance; HN-LA
- UAE-specific compliance (WPS, Emiratisation, MOHRE): not found.

### Accounting and ERP integrations
- Not found on pages read.

### Security and admin
- Audit trails; policy enforcement; role-based access; HN-CORE
- Maker-checker; version history; HN-ZTP, HN-PAY

### AI features
- Agent set: data-quality, Onboarding Buddy, Payroll Specialist, Resume Parser, JD, interview scheduling, Checklist Validation, Onboarding Guide, Skill Gap Identifier, Course Recommendation, Auto-Rostering, Auto-Replacement, Absence Predictor; HN-CORE, HN-REC, HN-ONB, HN-LA
- Natural-language report wizard; HN-ZTP, HN-BI

### Other
- None.

## 5. Zoho People features (second pass)

### Core HR and employee records
- Departments, designations, locations; multiple business entities; ZP-CORE
- Transfers between department, designation, location with reviews and approvals; ZP-CORE
- Spaces unified portal; feeds; ZP-CORE
- Module Admins (exclusive admins per module); ZP-WN
- Specific roles by location or department; ZP-WN
- Localization of system terminology (English regions); ZP-WN
- Activity log; manage multiple product access credentials and login attempts; ZP-WN
- Add users by mobile number verification; ZP-WN

### Documents, e-signature and letters
- Categorised document store (policies, handbooks, offer letters, appraisal files); ZP-DOC
- Bulk document generation with templates and signature requests; ZP-DOC
- E-sign through Zoho Sign, DocuSign, Adobe Sign; ZP-DOC, ZP-INT
- Acknowledgement status tracking; ZP-DOC
- View, edit, share access controls; ZP-DOC
- Personal document vault for employees (passports, licences, insurance, certificates); ZP-DOC
- Validity dates on documents; folders for internal resources; ZP-DOC
- Ready-to-use HR forms and company handbook template sent for e-sign; ZP-WN
- Mail-merge, letter and email templates; ZP-WF
- WorkDrive attachments; ZP-WN
- Appraisal letters sent automatically or manually after final review; ZP-WN

### Onboarding and offboarding
- Pre-onboarding paperwork and e-sign of offer, policies, tax forms; ZP-ONB
- New-hire welcome, organisation tour, team introductions; ZP-ONB
- Real-time onboarding progress reports; ZP-ONB
- US W-4 and I-9 forms in workflows; ZP-ONB
- Custom onboarding workflows; day-one checklists; ZP-ONB
- Role-specific training; ZP-ONB
- Convert candidates to employees in one click; ZP-ONB
- Offboarding: tailored exit workflows with clearance forms, exit interviews, documents, automation rules; ZP-OFF
- Employee-initiated resignation with progress and clearance tracking; managers submit on behalf; ZP-OFF
- Exit pipeline: approve resignations, exit interviews, final documents, last working day update; ZP-OFF
- Relieving and experience letters; ZP-OFF
- Exit records for resignations, terminations, deceased employees; replacement check; ZP-OFF
- Automated exit notifications; ZP-OFF

### Time off and leave
- Custom leave types by location, role, department; accrual rules; restrictions; ZP-LEAVE
- Preconfigured country leave policies; ZP-LEAVE
- Leave calendar sync with Office 365 and Google Calendar; ZP-LEAVE
- Leave reports (balance, resource availability, Bradford score, loss of pay); ZP-LEAVE
- Time-off dashboard; email and push approvals; ZP-LEAVE
- Paid day off for extra work (compensatory off); ZP-LEAVE
- Leave grants for special requests; ZP-LEAVE
- Accruals based on days worked per week, month or year; ZP-LEAVE
- Bradford score absence tracking; ZP-LEAVE
- Holiday gallery of standard and regional lists applied to locations or shifts; ZP-LEAVE

### Attendance, shifts and timesheets
- IP and geofencing restrictions; Google Maps geo restrictions on Enterprise plan; ZP-ATT, ZP-WN
- Regularisation requests with manager approval; ZP-ATT
- Time tracker integration, billable and non-billable; ZP-ATT
- Absent scheduler (schedule leave in advance, convert absences to days off); ZP-ATT
- GPS location between check-in and check-out; ZP-ATT
- Permission requests within working hours; "on duty" for off-site work; ZP-ATT
- Pay-period configuration; overtime tracking; ZP-ATT
- Detailed attendance logs including breaks and regularisations; ZP-WN
- Half working days on weekends; ZP-WN
- Multiple deviations in grace period policy; import break details with attendance; ZP-WN
- Custom shifts, shift mapping, rotation, patterns; ZP-SHIFT
- Breaks, shift permissions, approvals, allowances, change notifications; ZP-SHIFT
- Jobs, projects, clients with project dashboard; ZP-TS
- Timesheet reports; overtime compliance automation; ZP-TS
- Pay periods per location weekly, bi-weekly, monthly, semi-monthly; ZP-TS
- Timesheet scheduler routing for approvals daily, weekly or monthly; ZP-TS
- Paid and unpaid breaks in timesheets; ZP-TS
- Invoicing integration with Zoho Books, Zoho Invoice, QuickBooks from timesheets; ZP-TS
- Restrict time logging to a past time frame; approvers can edit timesheets; min and max hours; submission-day restriction; ZP-WN

### Payroll
- See section 6 (Zoho Payroll UAE).

### UAE payments and WPS
- See section 6.

### Expenses and travel
- Zoho Expense sync of employees, departments, projects, clients; ZP-TE
- Reporting managers auto-set as approvers; ZP-TE
- Spend analytics by user, department, project; ZP-TE
- Receipt auto-scan, email forwarding, cloud import; ZP-TE
- Multi-currency expenses converted to base; ZP-TE
- AI fraud detection for duplicates and policy violations; ZP-TE (vendor claim)

### Benefits, insurance and allowances
- CTC and benefit components; multiple salary packages by role, location, entity, unit with currencies; ZP-COMP
- Salary revision outside appraisals with approval, reason and remarks; ZP-COMP
- Hike push sanction; ZP-COMP
- Compensation reports (distribution, trend, salary, benefit and revision history); ZP-COMP
- Employee view of salary breakup, history and revision letters; revision-letter templates; ZP-COMP
- Custom hike-percentage rules; run salary hike cycles anytime; ZP-WN

### Recruitment and hiring
- Custom career page; 75+ job boards; social sourcing; referrals; ZP-REC
- AI semantic search; custom assessments; video interviews; background checks; ZP-REC
- Recruitment analytics (time-to-hire, offer acceptance rate, time-to-fill, quality of hire); ZP-REC
- Hire converts to employee with automatic Zoho People account and access controls; ZP-REC
- Skill-set mapping to job descriptions; ZP-REC

### Performance, goals and reviews
- Goals, KRAs; customisable appraisal cycles; continuous review; self-appraisal and multi-rater; ZP-PERF
- Evaluation methods KRA, goals, 360, skill set, competency, summary; ZP-PERF
- 9-box matrix; performance reports; ZP-PERF
- Continuous review with KRA and competencies, text ratings, skip unavailable reviewer; ZP-WN
- Multi-rater types by module; ZP-WN
- OKRs with key results and sub-key results, objectives linked to locations, departments, individuals; ZP-OKR
- OKR dashboards, quarterly, annual, custom periods, event-triggered workflows; ZP-OKR

### Learning and development
- Courses with modules, online or classroom sessions, batches; ZP-LMS
- Learning plans; assessments (assignments, tests, grades); ZP-LMS
- Learning reports (trends, trainer ratings, effectiveness); ZP-LMS
- Zoho Meeting virtual sessions; forums; ZP-LMS
- Skill sets updated on course completion (performance link); ZP-LMS
- Custom forms in the LMS service; sessions in other time zones; ZP-WN

### Engagement, surveys and recognition
- eNPS, pulse and annual engagement surveys; ZP-ENG
- Scheduled surveys with applicability rules and reminders; anonymous surveys; ZP-ENG
- Templates; question pool; comments; ZP-ENG
- Zia keyword sentiment analysis; ZP-ENG
- Survey reports (eNPS, response rate, rating distribution); ZP-ENG
- Rewards and recognition integrations Xoxoday, Vantage Circle; ZP-INT

### Communication
- Company wall and feeds; groups and channels; ZP-COMM
- Built-in chat (Cliq); audio and video calls; live broadcast; ZP-COMM
- Taz bot and custom bots; ZP-COMM
- Zia chat bot for natural-language HR queries; ZP-WN

### Helpdesk, requests and workflows
- Categories and sub-categories; FAQ and policy knowledge base; ZP-HD
- Agents per category; SLAs with escalation actions; ZP-HD
- Mobile case handling; feedback; analytics of escalations and common questions; ZP-HD
- Workflows: email alerts, field updates, checklists, webhooks, custom functions, schedulers, Blueprints; ZP-WF

### Assets and IT
- Not found.

### Reports, analytics and dashboards
- Drag-and-drop custom reports; ZP-AN
- Zoho Analytics integration with shared dashboards; ZP-AN
- Hiring vs attrition; growth rates; time logs; task charts; employee information reports; ZP-AN
- EEO report (US); ZP-AN
- Analytics for talent acquisition, workforce planning, performance, L&D, compensation, engagement, succession; ZP-AN (predictive claims are vendor claims)

### Compliance and government
- US EEO and I-9 or W-4 forms (above); UAE items in section 6.

### Accounting and ERP integrations
- Zoho Books, QuickBooks, Zoho Invoice, Xero, Zoho Expense, Zoho Projects, CRM, Paybooks, greytHR, Zapier, Zoho Flow, Teams, Slack, WhatsApp, Zoho Vault, Zoho Directory; ZP-INT

### Security and admin
- See Core HR (Module Admins, roles, login-attempt management).

### AI features
- Zia: sentiment, natural-language HR queries, candidate matching (first pass), semantic search; ZP-ENG, ZP-WN, ZP-REC

### Other
- None.

## 6. Zoho Payroll UAE features (second pass)

Dates are page dates from ZPY-WN unless stated.

### Core HR and employee records
- Four-step employee add (basics, salary, personal, payment); ZPY-EMP
- Employment type permanent or probation; contract type limited (fixed-term) or unlimited; ZPY-EMP
- MOL ID field (14-digit), no longer mandatory (2024-05-01); ZPY-EMP, ZPY-WN
- Multiple establishment IDs (2024-05-10); work-location filter by status, name, Establishment ID (2024-11-15); ZPY-WN
- Rehire employees exited in the past financial year with prior details fetched (2024-08-22); ZPY-WN
- Employee filters by location, department, designation (2024-05-17); ZPY-WN
- Origin country synced from Zoho People (2025-05-20); ZPY-WN
- Super Admin privilege across Zoho Finance apps (2026-09-08); ZPY-WN
- Audit trail with version comparison of activity log reports (2026-03); ZPY-WN
- Zoho Practice accountant collaboration (2026-01-22); ZPY-WN
- Passport number placeholder in letter templates (salary certificate, revision certificate, bonus letter, salary transfer letter) (2024-07-05); ZPY-WN
- Arabic language support for payroll and portal (2025-12-03); ZPY-WN
- Bilingual English and Arabic payslips and salary letters (2025-12-03); ZPY-WN
- Document-expiry reminders, narrowed per document type, also to payroll users (2024-04, 2025-11); ZPY-WN
- Export employee deductions; import deductions in bulk; ZPY-WN

### Payroll
- Pay Groups: process separate groups within the same schedule (2026-03-30, early access); ZPY-WN
- Multi-currency salary payments (2026-04-20, early access); ZPY-WN
- Salary revision with Effective From month and Payout Month, arrears paid in payout month, approval before pay run; ZPY-REV
- Import previous salary revision history (2026-03-23, early access); ZPY-WN
- Recurring scheduled earnings quarterly, half-yearly, annual, custom (2025-11-21), and biennial (2026-01-14); ZPY-WN
- Calculate basic from gross (2025-10-13); ZPY-WN
- Formula components with unit-based and time-based formulas, incl. gross component; also in off-cycle, one-time and resettlement runs; ZPY-WN
- Earnings as a percentage of other earnings (2024-07-05, early access); ZPY-WN
- Air travel allowance one-time or recurring (2024-07-01); ZPY-WN
- Skip payroll when no employees eligible (2024-11-26); ZPY-WN
- Filter pay runs by type (2025-07-30); ZPY-WN
- Dissociate employees from salary template (2024-05-23); ZPY-WN
- Pro-rate employer and employee social security by days worked (2025-03-20); ZPY-WN
- Resettlement payroll (2024-05-28) and customisable resettlement payslips (logo, show/hide, declaration) (2025-07-15); ZPY-WN
- Bulk final settlement via CSV/XLS import (2024-04-12); ZPY-WN
- Unpaid leave import for gratuity in bulk final settlement (2026-03-02); ZPY-WN
- Final Settlement Agreement Form generate and download (2026-09-04); ZPY-WN
- Draft final settlement pay run payslip download (2026-07-16, early access); ZPY-WN
- Leave salary in advance: employee request via portal, admin approval (2026-03-05); ZPY-WN
- Signature image on payslips (2026-07-06); customisable payslip header and footer (2024-02-28); ZPY-WN
- WhatsApp Business notifications (2025-02, early access); WhatsApp Payroll Bot downloads password-protected payslip PDFs with password hint (2026-01-13); ZPY-WN
- SalesIQ chat or call support inside employee portal (2024-02-28); ZPY-WN
- Benefits shown in portal salary structure (2024-01-02); ZPY-WN
- Overtime of all types at region-specific rates; ZPY-GCC (vendor claim)
- Payroll tasks on schedule: recurring bonuses, overtime, allowances; ZPY-GCC

### UAE payments and WPS
- SIF formats for named banks and exchange houses: CBD, ADCB (2024-12-17), Sharjah Islamic Bank (2025-06-12), AL-Ansari Exchange House (2024-07-03); ZPY-WN
- WPS-compliant bank advice for HSBC (2024-12-17); ZPY-WN
- SIF in .sif and .csv (2024-05-08); ZPY-WN
- Employer bank accounts with routing numbers per group; primary account default for SIF; synced with Zoho Books (2024-06-08); ZPY-WN
- SWIFT codes for organisation bank and employees (2025-03-20); ZPY-WN
- Payment modes recorded: bank transfer (download SIF, process via WPS or bank site), cheque, cash; ZPY-EMP, ZPY-PM
- Submission is manual per product help (ZPY-WN 2025-06-12). Marketing claim of submission tracking, deadline alerts and a WPS status dashboard: ZPY-WPS (tier 3, vendor claim, not found in help).

### Expenses and travel
- Pay salaries and reimbursements together; ZPY-GCC

### Benefits, insurance and allowances
- Social security by nationality, auto-listed: GPSSA, ADPF, GOSI, SIO, SPF, PIFSS, GRSIA with contribution rates; ZPY-SS
- GPSSA old scheme 5%/12.5% and new scheme 11%/15% (12.5% below AED 20,000); Maximum Contributory Wage setting; option to postpone changes from salary revisions to the next calendar year; view components used for GPSSA; ZPY-GPSSA
- Gratuity for expats incl. consideration of unpaid leave (2024-04-05); ZPY-WN
- Gratuity liability report by day (2024-04-08) and custom date range (2024-12-17); ZPY-WN
- Gratuity accrual posted to Zoho Books after each approved pay run (2026-02-04); ZPY-WN
- DIFC-DEWS summary report and DEWS report in USD with exchange rate (2025-10-10); ZPY-GR, ZPY-WN
- Loan eligibility based on accrued gratuity (2025-12-29); ZPY-WN

### Loans (listed under Benefits)
- Record loans with custom loan types; salary advances as loans; opening balance for loans started in prior system; ZPY-LOAN
- Repayment start date and instalment amount; automatic monthly deduction; ZPY-LOAN
- Manual repayments with payment mode and reference; ZPY-LOAN
- Pause instalments immediately or from a scheduled month, with resume month; ZPY-LOAN
- Delete loan when not in pay runs; ZPY-LOAN
- Employees request loans from the portal (2026-01-20); ZPY-WN
- Custom fields for loans (2024-07-05); loan journals post and delete (2025-01-15, early access); ZPY-WN

### Compliance and government
- GCC editions for six countries in one platform; wage files for non-UAE GCC countries; ZPY-GCC
- Region-specific payroll scheduling; custom payroll rules per GCC country; ZPY-GCC
- Document expiry alerts for work visas, ID proofs, certifications, licences; ZPY-GCC

### Reports, analytics and dashboards
- Payroll Summary; Salary Register monthly; Employees' Salary Statement; Pay Summary; Payroll Liability Summary; LOP Summary; Variable Pay Earnings; Employees' Salary Details; ZPY-REP
- Employees' Full and Final Settlement; Salary Revision Report and History; Salary Withhold Report; ZPY-REP
- Gratuity Reports and Gratuity Liability; Social Security Summary; Deductions Summary; Loan Outstanding Summary; Payroll Journal Summary; Activity Logs; ZPY-REP
- Zoho Analytics integration for custom dashboards (2025-12-05); advanced multi-level reporting tags (2025-12-04, early access); ZPY-WN

### Accounting and ERP integrations
- Separate account mapping for employee and employer benefit contributions in payroll journals (2026-08-21); ZPY-WN
- Different bank accounts for recording payments (2024-06-10); petty cash account (2024-03-11); COGS account for earnings sync (2024-01-18); ZPY-WN
- Zoho Books journals auto-post; ZPY-GCC
- Sync of employees, leave, work locations from Zoho People; ZPY-GCC

### Security and admin
- Super Admin (above); audit trail (above); support screen recordings (2025-05-20); invite and leave-organisation flows (2025-01, 2025-02); ZPY-WN

### Other
- Two-decimal support for all numbers (2024-05-05); updated AED symbol (2026-09-04); ZPY-WN

## 7. Coverage gaps remaining

- Darwinbox: help portal articles and release notes (login gated); UAE country guide article; Core HR, org chart, documents, workflows pages (covered by first pass D3 only); Skills Management page; HR Service Management detail beyond extract; Darwinbox on MS Teams landing page; facial recognition page; OCR page.
- HONO: no module pages for succession (/products/succession) and contract workforce read; no help centre or release notes found; no UAE-specific payroll page.
- Zoho People: module pages are marketing pages (extract); the People help guide (zoho.com/people/help/) and the release-note detail pages were not opened. Zoho Recruit and Zoho Expense products were not read directly.
- Zoho Payroll UAE: pay-runs help (first pass only), settings pages (salary components, gratuity settings, pay schedule), employee portal help, reimbursements, bonus and final settlement help, and the other social security pages (ADPF, GOSI, SIO, SPF, PIFSS, GRSIA) were not opened. The Zoho Books integration help was not opened.

## 8. Pages that could not be opened, and snippet-only items

- https://help.darwinbox.com/r/rN3iiixl87fJb8xA50WBzQ/DgZX_l1iBbhDtskNRTmDww (UAE country guide): returned a "Sign In" page, no content.
- https://help.darwinbox.com/r/Release-Notes-November-2026/Release-Notes-November-2026: returned a "Sign In" page, no content.
- https://www.zoho.com/en-ae/payroll/help/employer/loans.html in extract mode returned an empty answer; re-read in full markdown mode successfully.
- Snippet-only (not used as features): URLs found by search for Zoho academy pages and Zoho blog posts about UAE payroll; HONO blogs about ERA and agent coverage. No feature in section 3 to 6 comes from a snippet.

## 9. Counts (features listed in sections 3 to 6, second pass only)

| Vendor | Bullets (counted by script) | Notes |
|---|---|---|
| Darwinbox | 177 | Includes about 12 "not found", index-only or pointer bullets; several bullets bundle 2 to 14 capabilities (succession, Vibex). 17 of 24 pages read in extract mode. |
| HONO | 120 | About 40 are AI-agent or vendor-claim wording; about 8 are "not found" or pointers. |
| Zoho People | 118 | Marketing-page extracts; several bullets bundle 2 to 3 items. About 8 pointers or "not found". |
| Zoho Payroll UAE | 75 | Each bullet bundles 1 to 5 dated release-note items; roughly 110 distinct dated items. Strongest evidence quality (dated release notes plus full help pages). |

(Counts are bullets, not de-duplicated against the first pass; overlap with the first pass is about 10 percent.)

## 10. Fifteen most notable features not in the first pass

1. Zoho Payroll: social security for all GCC nationals (GPSSA, ADPF, GOSI, SIO, SPF, PIFSS, GRSIA) chosen by employee nationality, with GPSSA old and new schemes, Maximum Contributory Wage and postponement of salary-revision contribution changes (ZPY-SS, ZPY-GPSSA).
2. Zoho Payroll: SIF files in named formats for CBD, ADCB, Sharjah Islamic Bank, AL-Ansari Exchange House, plus HSBC bank advice, and .sif or .csv output (ZPY-WN).
3. Zoho Payroll: loan eligibility based on accrued gratuity, and gratuity accrual posted to Zoho Books after each pay run (ZPY-WN).
4. Zoho Payroll: leave salary in advance requested by the employee in the portal and approved by the admin (ZPY-WN).
5. Zoho Payroll: bulk final settlement via CSV or XLS import with unpaid leave import for gratuity, plus a Final Settlement Agreement form (ZPY-WN).
6. Zoho Payroll: WhatsApp Payroll Bot that downloads password-protected payslip PDFs, and bilingual English and Arabic payslips and portal (ZPY-WN).
7. Zoho Payroll: Pay Groups inside a single pay schedule, and multi-currency salary payments (both early access) (ZPY-WN).
8. Zoho Payroll: pause and resume loan instalments, opening balance for loans from a prior system, employee loan requests from the portal (ZPY-LOAN, ZPY-WN).
9. Zoho Payroll: salary revision with separate Effective From and Payout months so back-dated increases are paid as arrears (ZPY-REV).
10. Darwinbox: succession planning with AI semantic talent search for successors, N-grids, readiness calibration and program-effectiveness measurement (DB-SUC).
11. Darwinbox: Super Agent with Payroll, Configuration, Data Import and Flow Generation agents, MCP server, confirmation before every change (DB-SA).
12. Darwinbox: compensation with pay equity management, scenario planning, sales incentive engine, employee self-simulator, LTI plans (DB-COMP).
13. Darwinbox: travel and expense policy engine with location-based budgets, pre-spend control, per-mileage via GPS and duplicate checks (DB-TE).
14. HONO: manpower planning where recruitment cannot open a position without financial validation against the approved budget, plus conversational budget approvals (HN-MP).
15. HONO: ARASMAS predictive rostering (absence predictor, auto-rostering from skills and labour law, auto-replacement of absent staff) (HN-LA, vendor claim).

Honourable mentions: Darwinbox VibeX recognition with budgets and 100+ brand rewards; Zoho People Bradford score and leave grants; HONO AI course authoring from SOPs; Darwinbox pre-built journey templates (return from maternity, mental well-being); Zoho Payroll document-expiry reminders to payroll users.

## 11. Implication for the owner's question (short)

- The largest concrete UAE payroll depth found in this pass is Zoho Payroll's dated release trail (named-bank SIF formats, nationality-based GCC social security, gratuity-linked loans, leave salary, Arabic). Check MubinFlow against items 1 to 9 first.
- Darwinbox and HONO UAE pages stay generic; their strength is breadth (recruitment AI, talent, compensation, agents) rather than UAE payroll.
- Still not found at any of the four vendors in this pass: direct bank payment from payroll, bank-side status tracking of SIF submissions (only a tier 3 marketing claim from Zoho), Emiratisation quota tracking, MOHRE or labour-card workflows.
