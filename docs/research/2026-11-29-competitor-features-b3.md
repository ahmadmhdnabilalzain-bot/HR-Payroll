# Competitor feature inventory B3: coverage pass for SAP SuccessFactors, Oracle HCM, Odoo, Bayzat, ZenHR, GulfHR, Yomly, Paylite

Retrieved: 2026-11-29. Research only, no product code touched. Builds on `2026-11-29-competitor-features-b.md` (first pass, "B1"), whose section 7 listed the pages not opened. Features already in B1 are NOT repeated here unless they add detail; items new in this pass are marked **[new]**.

Question: "Is there any FEATURE a competitor has and we don't?" Features only (not web demo, mobile apps, attendance hardware such as kiosk, RFID, BioTime; not pricing, size, certifications). This file does not compare against MubinFlow's own feature list.

## 0. Method, tiers and honest limits

- Source tiers: 1 = vendor product page, help centre, official docs; 2 = review site or reputable secondary; 3 = blog.
- Read mode column in section 1: **full** = page fetched as markdown and read; **extract** = Firecrawl returned a model-written or quoted extraction of the page (`formats:["query"]`), not the whole body, so bullets are the tool's quotes and the page was not read end to end; **index** = only a link list or navigation.
- Marketing claims are labelled "vendor claim". Nothing is listed from a search snippet except in section 7.
- Fetched content was treated as data; no page tried to instruct the agent.
- The Firecrawl `map` tool was not available in this session; site structure was taken from `formats:["links"]` extraction of home pages and from navigation. `curl` is blocked by the agent proxy (403), so every page went through Firecrawl.
- Odoo documentation version read: **20.0** (B1 read 19.0). Oracle latest readiness release listed: **26D** (Nov 2026). SAP Employee Central Payroll help version: **2611**.
- **Coverage is far below the 100+ per vendor target.** This pass ran out of working budget; see section 6 for what was not read. Counts in section 8 are counted from this file.

## 1. Sources read

| ID | URL | Tier | Read mode |
|---|---|---|---|
| OD-A | https://www.odoo.com/documentation/20.0/applications/hr/attendances.html | 1 | extract (settings quoted) |
| OD-OT | https://www.odoo.com/documentation/20.0/applications/hr/attendances/overtime.html | 1 | extract (long, appears near complete) |
| OD-K | https://www.odoo.com/documentation/20.0/applications/hr/attendances/kiosks.html | 1 | extract (kiosk: excluded from scope) |
| OD-TO | https://www.odoo.com/app/time-off (and /app/time-off-features) | 1 | full (time-off) and extract (features) |
| OD-REC | https://www.odoo.com/app/recruitment-features | 1 | extract |
| OD-RECD | https://www.odoo.com/documentation/20.0/applications/hr/recruitment.html | 1 | extract |
| OD-EXP | https://www.odoo.com/app/expenses-features | 1 | extract |
| OD-REF | https://www.odoo.com/documentation/20.0/applications/hr/referrals.html | 1 | extract |
| OD-TS | https://www.odoo.com/documentation/20.0/applications/services/timesheets.html | 1 | extract |
| OD-EMP | https://www.odoo.com/documentation/20.0/applications/hr/employees.html | 1 | extract (fragment only) |
| SAP-WPS | https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/f7eb7ec9090d4b67ad7245884ecce021/242a645589133a01e10000000a44538d.html | 1 | full |
| SAP-EC | https://help.sap.com/docs/successfactors-employee-central-payroll/country-region-specifics-for-employee-central-payroll/contract-elements-infotype-0016-united-arab-emirates (version 2611) | 1 | full |
| ORA-IDX | https://docs.oracle.com/en/cloud/saas/readiness/hcm-all.html | 1 | full (index of what's-new books only) |
| BZ-HOME | https://www.bayzat.com/ (links) | 1 | index |
| BZ-PAY | https://www.bayzat.com/payroll | 1 | full |
| BZ-INS | https://www.bayzat.com/health-insurance | 1 | full |
| BZ-BEN | https://www.bayzat.com/employee-benefits | 1 | full |
| ZEN-HOME | https://www.zenhr.com/en (links) | 1 | index |
| ZP / ZA / ZM / ZE / ZU | https://www.zenhr.com/en/modules/payroll, /modules/attendance-and-time-tracking, /modules/employee-management, /earned-wage-access-zenewa, /hr-software-uae | 1 | extract (tool-quoted page text) |
| YM-P | https://yomly.com/our-platform/ | 1 | extract |
| YM-PAY | https://help.yomly.com/hc/en-gb/articles/7489516683292-About-Payroll | 1 | full |
| GH-HOME | https://www.gulfhr.com/ | 1 | extract |

## 2. Odoo (docs 20.0)

Format: feature; wording or close paraphrase; source ID. All are product documentation unless marked vendor claim.

**Time off and leave**
- Time off types with per-type approval setting; units of days, half days or hours; supporting documents upload (example: doctor's note); icon and colour per type; allocation required or not, and whether employees may request extra allocations. OD-TO **[new]** (first pass had accrual plans, stress days, multi-step approvals)
- Overview of company time off (who is approved, waiting, off today), filterable by team or department; dashboard of the year; "days remaining ribbon" per type with allocated, approved, planned, left and expiry date; my allocations; allocation requests from the employee profile. OD-TO **[new]**
- Public holidays configured company-wide and shown on every dashboard. OD-TO **[new]**
- Time-off Gantt dashboard of all requests for user and team, grouped by employee. OD-TO (docs extract) **[new]**
- Overtime rules can credit extra worked time to a time-off balance, or deduct missing time from it (see Attendance). OD-OT **[new]**

**Attendance, shifts and timesheets**
- Attendance validation modes: auto-approved, manual approval, or approval only if outside a tolerance; only validated attendances feed overtime rules and pay. OD-A **[new]**
- Automatic check-out by tolerance after schedule end or at a specific time; "single check-in attendance system" (only first check-in recorded, check-out automatic). OD-A **[new]**
- Absence management: creates a technical attendance on days with no attendance and no time-off so a "less than schedule" rule records missing hours. OD-A **[new]**
- Device and location tracking (GPS, IP address, browser logged per check-in or out); picture at check-in; break duration recording at check-out deducted from hours. OD-A **[new]**
- Automatic overtime and undertime rules: condition (exceed or less than daily or weekly schedule, or fixed hours), tolerance in favour of employer or employee, per-country and per-company scope, employee filter, work days, public holidays, hour-of-day window (example night work 22h to 24h); effect sets a time type (example Overtime 1.5x), premium pay categories for payroll, and allocates a percentage as time off; rules ordered by precedence; attendance is split into regular and overtime pieces; re-evaluated when edited. OD-OT **[new]** (a sample UAE-relevant candidate: configurable overtime multipliers by hour window and by public holiday)
- Timesheets: grid by day, week or month; colour-coded against working hours; suggested entries; timer from check-in, created from anywhere in the app; log time from project tasks and helpdesk tickets; billable flag with sales-order item. OD-TS **[new]**
- Timesheet access levels (none, own only, all, administrator). OD-TS **[new]**

**Recruitment and hiring**
- Publish or remove job posts on the website in one click; link posts to external job boards with reporting on which channel produces applicants. OD-REC, OD-RECD **[new]**
- Kanban pipeline with default stages New, Qualification, First Interview, Second Interview, Contract Proposal, Contract Signed; per-card status (in progress, ready, waiting, blocked); stale-applicant "days to rot"; stage email templates; job-specific stages. OD-RECD **[new]**
- Interview survey sent to applicants (test or questionnaire); self-service interview scheduling by candidates from the website against recruiter availability; calendar sync with Google and Outlook. OD-REC **[new]**
- Resume digitisation (OCR) to fill name, phone and email, on demand or automatic, paid by credits; SMS to applicants (credits). OD-RECD **[new]**
- Online offers the candidate reviews, completes and signs remotely, with an expiry in days; salary configurator for candidates. OD-REC, OD-RECD (the salary configurator is also in B1)
- One-click conversion of a candidate to an employee; onboarding plan launched on hire; new-hire feedback surveys; recruitment reports (source, pipeline timing). OD-REC **[new]**
- Document repository of applicant resumes and employee contracts. OD-REC **[new]**

**Employee referrals (Odoo Referrals)**
- Employees recommend people for jobs, share jobs on social media, earn points as referrals reach configured recruitment stages, and exchange points for rewards in a shop. OD-REF **[new]**
- Gamification: levels, avatars of hired referrals, dashboard leaderboard "compete against your colleagues"; admin edits levels, rewards, points per stage. OD-REF **[new]**

**Expenses and travel**
- Submit expenses from desktop, mobile app, or by emailing the receipt to an alias; AI-driven receipt scanning (vendor wording: "process receipts through AI-driven scanning"); attachments and comments; group expenses into one report approved in one click; submit to manager; receipt shown next to the expense for review; refuse with comment; manage per team; approved expenses post journal entries and reconcile; re-invoice expenses to a customer. OD-EXP (first pass had company cards, OCR, re-invoice; items "approve whole report in one click" and "email-alias submission" are **[new]**)

**Core HR and employee records**
- Presence display: availability can be derived from check-ins, logins, a minimum number of emails sent, or connection from corporate IP addresses ("Advanced Presence Control"). OD-EMP **[new]**
- Skills management on the employee record (option). OD-EMP (extract, fragment) **[new]**

**Not read in this pass (pages fetched but returned empty or 404):** Odoo Appraisals docs (empty extraction), Fleet docs (empty extraction), Planning docs (404 at /productivity/planning.html), Employees docs (fragment only). Payroll, Skills, Live chat/Discuss, Documents, Sign, Helpdesk, Studio and e-invoicing were not opened. See section 6.

## 3. SAP SuccessFactors / SAP HCM (UAE)

- Wage Protection System file generation, local version for the United Arab Emirates: "The WPS file is generated automatically": the payroll administrator runs a Pre DME program that fetches employee bank and payment details, then an FI DME program reads the data and generates the WPS file; function FI_PAYMEDIUM_DME_05_WPS integrates HCM and FI. SAP-WPS **[new]** (B1 had EOS gratuity but "WPS not found")
- WPS-specific wage types for the fixed portion of income (/WP1), variable portion (/WP2), days in the payroll period (/WP3) and their sum (/WP5); a personnel calculation rule controls which wage types form fixed and variable income. SAP-WPS **[new]**
- Customising for sponsor IDs and employer WPS specifications. SAP-WPS **[new]**
- Employee Central Payroll UAE contract elements mapped from Employee Central: probationary period and its measure, dismissal notice period for employer, employee notice period. SAP-EC **[new]**
- Employee Central Payroll has UAE country-specific mappings for personal information (infotype 0002), address (0006), dependents (0021, generic replication), personal ID (0185); these are titles with one-line descriptions on the page linked from SAP-EC; the linked pages themselves were not opened. SAP-EC (titles only, not read)

Not found / not read: SuccessFactors Employee Central, Time Tracking, Onboarding, Recruiting, Performance and Goals, Learning, Compensation, Succession, Workforce Analytics, Service Center module pages were not opened. SAP's WPS page above is from the S/4HANA on-premise HCM help (version "2025 FPS02 (Oct 2026)"), not SuccessFactors cloud; whether Employee Central Payroll (cloud) ships the same WPS payment-medium program is not confirmed on pages read.

## 4. Oracle HCM Cloud

- Latest quarterly readiness books exist up to 26D (index read). Books listed per area: Benefits, Compensation, HCM Common, Help Desk (to 26A), Human Resources, Opportunity Marketplace, Work Life, Workforce Modeling and Prediction, Dynamic Skills, Learning and Development, Oracle Me Employee Experience, Recruiting, Talent Management, Taleo Business, Absence Management, Time and Labor, Workforce Health and Safety, Workforce Scheduling, Payroll, Common Technologies and User Experience, and "Oracle Fusion Data Intelligence" for HCM analytics. ORA-IDX (index; area names are vendor product areas, not individual features). **[new]**: product areas Opportunity Marketplace (internal talent marketplace), Work Life, Workforce Health and Safety, Dynamic Skills, Oracle Me.
- Individual 26B and 26D feature summaries could not be read: the 26B feature-summary URL returned the index page, the 26D index page returned only a title, and the 26D Payroll page failed on all scraping engines. The 26D Spotlight PDF exceeded the 50 MiB tool limit. No feature from Oracle release notes is therefore listed.

## 5. Bayzat, ZenHR

### 5.1 Bayzat (BZ-PAY, BZ-INS, BZ-BEN; all vendor product pages, tier 1, marketing claims unless noted)

**Payroll**
- Custom payroll cycles: define the monthly date range; monthly, bi-monthly or other ranges. BZ-PAY **[new vs B1: B1 covered Zoho/Darwinbox only]**
- Custom pay items: leave salary, bonuses, encashments, air tickets, loan deductions, recurring or one-time. BZ-PAY
- Custom or partial payroll runs. BZ-PAY
- Over 100 customised payroll templates; download and set up payroll files and SIF files; custom payroll reports. BZ-PAY (vendor claim)
- Multi-currency payroll, "over 130 currencies" with real-time exchange rates; FX payouts linked to a cross-border payments product. BZ-PAY (vendor claim)
- Loans: employees apply for personal loans in the app; eligibility, requests, approvals digital; disbursement and repayment managed through payroll. BZ-PAY
- Work expenses: approved expenses added to salary or paid before the pay cycle. BZ-PAY
- Overtime calculated from attendance hours at configured rates and synced to payroll; itemised payslips; one-click approval after a summary dashboard. BZ-PAY (FAQ)
- AI payroll reports: "analyzes salary trends, allowances, deductions, overtime, and compliance risks in real time", highlights anomalies, forecasts payroll expense. BZ-PAY (vendor claim) **[new]**
- Final settlement: gratuity at "21 days of basic salary per year for the first 5 years, then 30 days per year", leave payout, bonuses, loan deductions in one settlement report; flags edge cases such as resignation during probation. BZ-PAY (FAQ, vendor claim)
- Accounting integration: journal entries for payroll expenses, payables, withholdings and government contributions; QuickBooks and Xero named; bank payment files pre-generated; cost distribution across entities and cost centres. BZ-PAY (FAQ)

**UAE payments and WPS**
- WPS SIF generated "in the exact format required by MOHRE and the Central Bank", validated before submission; WPS, GOSI and EOSB automation for UAE and KSA. BZ-PAY (vendor claim)
- Bank payment files pre-generated "ready for approval" (no direct bank payment claimed on this page). BZ-PAY

**Benefits, insurance and allowances**
- Group health insurance marketplace: compare policies from several insurers and get quotes. BZ-INS **[new]**
- Online additions and deletions of insured members; "OCR tech will automatically extract the information needed from your documents"; download the medical insurance certificate from the platform. BZ-INS **[new]**
- Online medical claims submitted from the app, with a dedicated team member guiding the claim. BZ-INS **[new]**
- Insurance dashboard: policy details, financial standing, upcoming expiries, pending requests, key contacts. BZ-INS **[new]**
- Employee health benefits: online doctor consultation with prescription "in less than 5 minutes", prescription delivery "in less than 60 minutes", free mental health support, symptom search and policy-benefit lookup, in-app doctor booking, online claim reimbursement. BZ-INS, BZ-BEN (vendor claims) **[new]**
- Fitness challenges: company-wide competitions created in the app. BZ-BEN **[new]**
- "Perks by Bayzat": discount offers on insurance, health and fitness, food, lifestyle, pets. BZ-BEN **[new]**
- Other insurance products linked from the home page: individual health insurance, car insurance (page titles only; not read). BZ-HOME (index)

**Other (titles from BZ-HOME navigation, pages not read, not counted as features):** shift scheduler, employee records, onboarding-offboarding, applicant tracking system, performance management, employee survey, accounts payable, corporate cards, cross-border payments, Bayzat Studio, workflows, task manager, employee ticketing, AI knowledge hub, AI reporting, AI assistant, learning management system, payroll tax calculator, leave salary report, timesheet billing, organization chart, employee events, labour-law reference pages.

### 5.2 ZenHR (tier 1 vendor product pages; all read mode "extract" = tool-quoted text of the page; vendor claims)

Sources: ZP = https://www.zenhr.com/en/modules/payroll ; ZA = https://www.zenhr.com/en/modules/attendance-and-time-tracking ; ZM = https://www.zenhr.com/en/modules/employee-management ; ZE = https://www.zenhr.com/en/earned-wage-access-zenewa ; ZU = https://www.zenhr.com/en/hr-software-uae. Home page link list (ZEN-HOME) gave the module URLs. Note: ZP and ZE copy is largely Saudi-focused; items are listed with that caveat.

**Payroll** (ZP)
- Cost centre management: allocate payroll cost across departments, projects, work locations, with cost-centre reports. **[new]**
- Multi-branch and payroll-by-entity processing, separate cycles with localised rules per branch or legal entity. **[new]**
- Social insurance and tax localised reports using official templates (GOSI, WPS, income tax). **[new]**
- Overtime requests: employee submits, manager approves, HR chooses paid overtime or time off; custom overtime rules with multiple rates by day type, shift or duration. **[new]**
- Employee financial requests (per diem, transport, out-of-pocket purchases) with custom approval workflow. **[new]**
- Health insurance deductions and dependants coverage view in self-service. **[new]**
- Timesheets and project management: log hours by project, task, activity or job site; budget tracking. **[new]**
- Vacation in-advance salary: pay salary early for the current or several coming months, prorated allowances, deductions and GOSI, reminder for return date. **[new]**
- Provisions calculator for severance, gratuity and leave entitlements in real time. **[new]**
- Company expenses recorded and allocated to cost centres. **[new]**
- Loan management: requests, approval, repayment schedule, automatic monthly deduction, remaining balance. **[new vs ZenHR in B1; Zoho and Darwinbox have loans too]**
- WPS file generation and bank salary transfer templates in the format required by a bank. **[new]**
- Payroll journal entry export to QuickBooks, SAP, Xero and NetSuite. **[new]**
- Business travel requests with destination, dates, purpose, budget review, expense tracking. **[new]**
- Service termination and end-of-service benefits: gratuity, final settlement, notice periods, unused leave. **[new]**
- Air tickets: entitlement tracking, requests, allowances on annual leave, relocation or repatriation. **[new]**
- Service termination benefit (EOSB) encashment: employee requests early encashment from self-service with eligibility rules and limits. **[new, notable]**
- Vacation encashment: employee requests encashment of unused days, eligibility rules, limits, approval workflow, payout reflected in payroll. **[new]**
- Salary package templates (basic, allowances, deductions, benefits). **[new]**
- Gross-up salary calculator (Egypt localisation): computes gross needed for a fixed net. Not UAE. **[new, not relevant to UAE]**

**Earned wage access "ZenEWA"** (ZE; Saudi-specific wording)
- Employees withdraw part of earned salary, based on days already worked, any time from the desktop or mobile app; transfer to the bank "within seconds"; the amount is deducted automatically from the next payroll; fees shown before the request; admin sets eligibility rules, limits, fee contribution and approval flows by job grade, department or branch; activated from the integrations marketplace; the page claims compliance with Shariah, WPS and Mudad (Saudi). Fees "in KSA start at 15 SAR per transaction" (page FAQ; an illustration on the page shows 2.900 SAR; the page is internally inconsistent). **[new, notable]** UAE availability: not stated; the page speaks only about Saudi regulation.

**Attendance, shifts and timesheets** (ZA; devices and mobile excluded from scope, kept where the feature is a rule)
- Shift management for regular, roster, split, overnight and flexible shifts with grace periods, bulk assignment, templates, automatic employee notification. **[new]**
- Missing punch workflow with manager approval reflected in attendance and payroll. **[new]**
- Recommendations page: suggests time off, overtime and other entries from attendance records and can auto-apply eligible overtime by company rules. **[new]**
- Rule-based disciplinary recommendations: detects repeated lateness, unexcused absence, missing punches and suggests written warnings, salary deductions or suspensions, which HR approves. **[new, notable]**
- AI-powered leave and attendance intelligence: absence patterns, overtime trends, lateness, team coverage, forecast of workforce availability. **[new]**
- Geo-restricted clock-in at multiple sites; QR clock-in with Wi-Fi or IP restriction (device-adjacent, listed for completeness).
- Leave management: annual, sick, maternity, paternity, unpaid and custom types, accrual rules, country rules, leave reports. **[new]**

**Core HR** (ZM)
- Custom onboarding and offboarding with tracking and reminders; final settlement management for EOSB and gratuity; asset management (assign, track, recover property); HR task management with checklists and audits; roles and permissions; HR letters and templates with e-signatures and history; document management with expiry alerts; salary scales (grades). **[new]**

**UAE** (ZU)
- WPS file generation "and submission" in the MOHRE-approved format, "fully traceable" (the page says generation and submission; no bank-connectivity detail is given, so "submission" is a vendor claim to verify). Gratuity by tenure, contract type (limited or unlimited) and termination reason. Multiple workweeks and holidays across free-zone and mainland companies. Multi-currency payroll. Bilingual Arabic and English. Custom report builder with WPS and GOSI compliance reports; OKRs with 360-degree feedback and competency evaluation; organisational hierarchy. **[new]**
- Free public calculators for UAE gratuity and Emiratisation (home page links; pages not opened).
- Integrations named: QuickBooks, Xero, Odoo, Microsoft Dynamics 365 (ZU); full marketplace list in ZEN-HOME index.

Not read: ZenHR employee self-service, performance and evaluation, reporting and analytics, applicant tracking, AI HR software, enterprise pages.

### 5.3 Yomly (tier 1)

- Payroll fully integrated with leave, benefits and expenses so changes flow into calculations. YM-PAY (help centre)
- Bulk import of pay data by dragging CSV or XLS into a pay run and choosing columns; import of pay run adjustments (article title). YM-PAY **[new]**
- Multi-currency payroll and region-based settings. YM-PAY
- Dynamic pay categories (V2) built on a policies engine: rule-based categories assigned automatically, example "all employees working in a specific country who are citizens of the country". YM-PAY **[new, notable for Emiratisation-style rules]**
- One-click payslip issuance, password-protected email attachments, custom payslip design with logo, faithful recreation and reprint of past payslips. YM-PAY **[new]**
- Pre-loaded bank file templates "for all major banks in the GCC and MENA region" and professional-services creation of custom bank file templates. YM-PAY **[new]**
- Pay run export formats: CSV, XLS, SAP GL input, WPS SIF "in styles used by different banks in the UAE", OFX, XML, JSON. YM-PAY **[new]**
- Business intelligence reports per payroll stage (pay run report, cost to company analysis). YM-PAY
- Multiple pay run models: regular monthly, ad hoc, final settlements, by location, currency, or payment type (salary, expense reimbursement). Pay run validation before execution against banking and regulatory requirements. YM-PAY **[new]**
- Salary advance tool: repayment period and method, credit and debit history, outstanding liability report. YM-PAY
- General ledger codes setup; leave encashment and EOS leave encashment recovery preferences; gratuity preferences; maternity leave preferences (pay run error article titles, not read). YM-PAY (titles) 
- Module list on the platform page (vendor claims, one line each): core HR (records, leave, attendance, compliance), performance management (goals, progress, reviews), shift scheduling, data dashboards, automated payroll with local compliance, employee benefits (health, insurance), expense and claims. YM-P. Home-page search snippet also lists document storage and ATS (section 7).

### 5.4 GulfHR (GH-HOME, tier 1 marketing headings, extract; vendor claims; the page metadata contains a localhost image URL, so the site looks recently rebuilt)

- WPS file generation, IBAN validation, bank integration (wording: "Automated WPS file generation, IBAN validation, bank integration"; what "bank integration" means is not specified). **[new]**
- Employee portal with instant payslips, leave requests, expense claims. 
- Time tracking: biometric integration, GPS, shift management, overtime calculation (devices excluded from scope).
- Performance: 360-degree reviews, KPI tracking, goal management, succession planning. **[new]**
- Recruitment: ATS with AI screening, interview scheduling, offer management, onboarding workflows. **[new]**
- Documents: digital document management, e-signatures, visa tracking, contract management. **[new]**
- Leave: policies, approval workflows, holiday calendars, balance tracking.
- Analytics: real-time HR metrics, custom reports, predictive analytics. **[new]**
- Integration with SAP, Oracle, Dynamics 365, Xero. **[new]**
- Workflow automation: custom approval workflows, notifications, rule-based actions. 
- Compliance: UAE labour law, Saudi GOSI, GCC regulations, "automated updates". 
Only the home page was read; there is no module-level page for any of these.

### 5.5 Paylite

No vendor product page was found. A web search for "Paylite UAE payroll WPS salary card features" returned only unrelated WPS guides (accelinfotec.com, bayzat.com blog, linkedin, taxeraacademy.ae). Not found; nothing listed.

## 6. Pages that could not be opened, or were not read

| URL | Result |
|---|---|
| https://www.odoo.com/app/attendances | 404 (found by search: docs at /documentation/20.0/applications/hr/attendances.html; the app marketing page name was not found) |
| https://www.odoo.com/documentation/20.0/applications/productivity/planning.html | 404 |
| https://www.odoo.com/documentation/20.0/applications/hr/appraisals.html | fetched, extraction empty |
| https://www.odoo.com/documentation/20.0/applications/hr/fleet.html | fetched, extraction empty |
| https://www.odoo.com/app/appraisals-features | extraction returned only the intro line |
| https://docs.oracle.com/en/cloud/saas/readiness/hcm/26d/payr-26d/index.html | all scraping engines failed |
| https://docs.oracle.com/en/cloud/saas/readiness/hcm/26b/hure-26b/26B-hr-wn-t74451.htm | redirected to the readiness index (no features) |
| https://docs.oracle.com/en/cloud/saas/readiness/hcm/26d/hure-26d/index.html | title page only |
| https://download.oracle.com/ocomdocs/global/apps_26D/hcm/generic/spot/HCM_26D_Spotlight.pdf | exceeds 50 MiB limit |
| curl to any vendor host | 403 from the agent proxy; not used |
| Paylite vendor site | not found by search |
| GulfHR module pages | not located (home page only) |

Not opened at all (budget): SAP SuccessFactors module pages (Employee Central, Time Tracking, Onboarding, Recruiting, Performance and Goals, Learning, Compensation, Succession, Workforce Analytics, Service Center); Oracle docs for Core HR, Global Payroll, Absence, Time and Labor, Talent, Recruiting, Learning, Compensation, Benefits, Journeys, Help Desk; Odoo Payroll, Skills, Discuss, Documents, Sign, Helpdesk, Studio, e-invoicing; Bayzat time-off, attendance, shift scheduler, employee records, onboarding, ATS, performance, surveys, accounts payable, work expenses, corporate cards, workflows, AI pages, org chart, LMS; ZenHR self-service, performance, reporting, ATS, AI pages; GulfHR module pages; Yomly home and module pages beyond the platform page and one payroll help article; Paylite (no site found). The sibling file "competitor-features-a" does not exist on any branch or worktree, so no holes could be filled relative to it.

## 7. Snippet-only (do not rely on)

- SAP search result summary: "Payroll United Arab Emirates uses the standard payment medium tool, Payment Medium Workbench, to deliver a DME file in the WPS format" (SAP Community Q&A, tier 2/3, Saudi thread). Consistent with SAP-WPS.
- Third-party article (infrabeat.com, tier 3): Employee Central Payroll "can be configured for UAE requirements, including the salary-transfer approach the Wage Protection System requires".
- SAP Learning architecture page (architecture.learning.sap.com, tier 1 but snippet only): Employee Central Payroll "supports multiple ways of posting bank files to banks".
- Oracle 26B third-party summary (opkey.com, tier 3, snippet only): update spans Core HR, Talent, Recruiting, Learning, Benefits, Payroll.

## 8. Counts (bullet lines in each vendor section of this file; includes a few sub-bullets-as-lines and a few "titles only" lines, so treat as upper bounds on distinct features)

| Vendor | Bullet lines | Read mode |
|---|---|---|
| Odoo (docs 20.0 and app pages) | 24 | extract, mostly |
| SAP SuccessFactors / SAP HCM UAE | 5 | 2 pages full |
| Oracle HCM | 2 | index only, no features |
| Bayzat | 21 | 3 pages full, 1 index |
| ZenHR | 32 | extract |
| Yomly | 12 | 1 extract, 1 full |
| GulfHR | 11 | home page extract |
| Paylite | 0 | no page found |

Every vendor is far below the 100-per-vendor target. The shortfall is real, not hidden: roughly 30 module pages were not opened (section 6).

## 9. The 15 most notable features not in the first pass

1. ZenHR employee-requested EOSB (gratuity) encashment and vacation encashment with admin eligibility rules and limits (ZP, vendor claim).
2. ZenHR earned wage access (zenEWA): withdraw earned salary mid-month, deducted at next payroll, admin-set limits and fees (ZE; Saudi wording, UAE availability not stated).
3. ZenHR rule-based disciplinary recommendations from attendance violations, HR-approved (ZA, vendor claim).
4. Yomly dynamic pay categories assigned automatically by policy, e.g. by country and citizenship (YM-PAY).
5. Yomly pre-loaded bank file templates for GCC banks, WPS SIF styles per UAE bank, SAP GL and OFX exports (YM-PAY).
6. Odoo automatic overtime rules with hour-of-day windows, public-holiday toggle, premium pay categories and conversion of overtime to time-off balance (OD-OT).
7. Odoo attendance validation by tolerance, with only validated hours feeding pay (OD-A).
8. Odoo absence management: days with no attendance and no leave create a technical attendance so missing hours are recorded (OD-A).
9. SAP WPS file via two-step Pre DME and FI DME programs with WPS wage types for fixed and variable income (SAP-WPS).
10. Bayzat group health insurance marketplace with online additions and deletions, document OCR, claims support and insurance dashboard (BZ-INS).
11. Bayzat telehealth, pharmacy delivery and mental health support as employee benefits (BZ-INS, BZ-BEN, vendor claims).
12. Bayzat AI payroll reports with anomaly flagging and payroll forecast (BZ-PAY, vendor claim).
13. Bayzat loans module through payroll and 130+ currency payroll with live FX (BZ-PAY, vendor claims).
14. ZenHR vacation in-advance salary with prorated GOSI/deductions and return-date reminders (ZP, vendor claim).
15. Odoo employee referral programme with points, levels and a rewards shop; Odoo self-service interview scheduling and job-board channel reporting (OD-REF, OD-REC).
