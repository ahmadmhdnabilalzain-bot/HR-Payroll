# Competitor feature inventory B: Zoho, Darwinbox, HONO, SAP SuccessFactors, Oracle HCM, Odoo (UAE market)

Retrieved: 2026-11-29 (all pages below, unless a different date is shown by the page itself). Research only; no product code touched.

Question answered: "Is there any FEATURE a competitor has and we don't?" This file lists features only (not web demo, mobile apps, attendance devices, pricing, size, certifications). It does not compare against MubinFlow's own feature list; that is the job of the sibling inventory. Section 9 flags the items most likely to be gaps.

## 0. How to read this, and honest limits

- **Source tiers:** 1 = vendor product page / help centre / official docs. 2 = review site or reputable secondary. 3 = blog. Vendor blogs are on vendor sites, so I label them "1 (vendor blog, vendor claim)".
- **Method:** pages were fetched in full with the Firecrawl scrape tool (markdown). Where a page is marked "(summarised)" the tool returned a model-written answer to my extraction prompt instead of the full text; the bullets are the page's own labels but I did not read the full body. Those are still listed as features but flagged.
- **Coverage is uneven and below the 60 to 300 per vendor target for most vendors.** Zoho Payroll UAE, Odoo Payroll and Odoo UAE docs, and Darwinbox GCC payroll were read in full. Zoho People, Darwinbox (outside payroll/core HR), HONO, SAP SuccessFactors and Oracle HCM were read only at module-index level because their per-module pages were not fetched (budget). Counts are therefore a lower bound and mostly measure what I read, not product size. See section 10.
- **Marketing claims** are labelled "vendor claim". Nothing is listed from a search snippet unless it sits in section 8 (snippet-only).
- Fetched content was treated as data. No page tried to instruct the agent.

## 1. Sources actually read

| ID | URL | Tier | Read how |
|---|---|---|---|
| Z1 | https://www.zoho.com/en-ae/payroll/features/ | 1 | full |
| Z2 | https://www.zoho.com/people/features.html | 1 | full (module index only; module pages not opened) |
| Z3 | https://www.zoho.com/en-ae/payroll/help/employer/pay-runs.html | 1 | summarised (quotes below are the tool's extraction of the page text) |
| Z4 | https://www.zoho.com/en-ae/payroll/help/ | 1 | full (index only, two links) |
| D1 | https://darwinbox.com/en-us/products/payroll/payroll-for-gcc | 1 | full |
| D2 | https://darwinbox.com/blog/darwinbox-uae-payroll-resolution-340 (published 2026-07-02) | 1 vendor blog, vendor claim | full |
| D3 | https://darwinbox.com/en-us/products/core-hr | 1 | full |
| D4 | https://darwinbox.com/products/payroll | 1 | summarised |
| H1 | https://www.hono.ai/ | 1 | full |
| H2 | https://www.hono.ai/products/headless-hrms | 1 | full |
| H3 | https://www.hono.ai/products/payroll | 1 | full |
| S1 | https://help.sap.com/docs/ERP_HCM/1103c43bc19c442e88752abce17e42fc/6a89a1d44599427f995eb00dc98844c5.html | 1 | full (this is SAP ERP HCM on-premise UAE local version, not SuccessFactors cloud) |
| S2 | https://www.sap.com/products/hcm/what-is-sap-hr.html | 1 | summarised |
| S3 | https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/f7eb7ec9090d4b67ad7245884ecce021/e83c7494e6ba419ea7757c62592ab45e.html | 1 | full (index only) |
| O1 | https://www.oracle.com/a/ocom/docs/applications/hcm/oracle-payroll-for-uae.pdf (copyright 2023) | 1 | full |
| O2 | https://docs.oracle.com/en/cloud/saas/human-resources/fapua/gratuity-calculation-for-uae.html | 1 | full |
| O3 | https://docs.oracle.com/en/cloud/saas/human-resources/faipe/options-for-enterprise-structure-setup-for-hcm-for-uae.html | 1 | full |
| O4 | https://www.oracle.com/human-capital-management/human-resources/ | 1 | summarised (module names only) |
| O5 | https://www.oracle.com/human-capital-management/ | 1 | full (overview, almost no features) |
| OD1 | https://www.odoo.com/app/payroll-features | 1 | full |
| OD2 | https://www.odoo.com/documentation/19.0/applications/hr/payroll/payroll_localizations/united_arab_emirates.html | 1 | full |
| OD3 | https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/united_arab_emirates.html | 1 | full |
| OD4 | https://www.odoo.com/app/employees, /recruitment, /appraisals, /time-off, /expenses | 1 | summarised, thin |

## 2. Vendor-level facts that matter for the UAE

| Vendor | UAE status found |
|---|---|
| Zoho Payroll | Dedicated UAE edition (en-ae). WPS SIF download, gratuity, UAE social security (pension), overtime. SIF is submitted by the user manually (see 3.1). |
| Zoho People | Global HR product; UAE-specific pages not opened. Payroll comes through Zoho Payroll. |
| Darwinbox | Native GCC payroll for UAE, KSA, Oman, Qatar, Bahrain, Kuwait (D1). UAE WPS SIF, GPSSA deduction (D1), per-employee 85% pre-check (D2, vendor claim). |
| HONO | Lists UAE among markets in a payroll-run picture (H1); no UAE payroll feature (WPS, gratuity) found on pages read. "not found". |
| SAP SuccessFactors | Cloud UAE payroll page not found in the pages read. SAP's UAE localisation that I could read is the on-premise ERP HCM local version (S1, S3). |
| Oracle HCM | Dedicated UAE payroll localisation in Fusion Cloud (O1, O2, O3), with WPS SIF and GPSSA/ADRBPF reports. |
| Odoo | UAE payroll localisation modules l10n_ae_hr_payroll and l10n_ae_hr_payroll_account (OD2); UAE accounting localisation (OD3). |

## 3. Per-vendor features

Format: feature; evidence and wording; source ID. All "vendor claim" unless it is documentation of a setting.

### 3.1 Zoho Payroll (UAE edition) plus Zoho People

**Core HR and employee records**
- Employee onboarding in four steps, rehire of former employees: "Complete the entire onboarding process in four simple steps and easily rehire employees who left your organisation." Z1
- Salary templates by department and designation Z1
- Opening balance for loans granted under a previous payroll system Z1
- Prior-payroll import of historic payroll data (mid-year switch) Z1
- Custom fields Z1; custom views with 20+ fields (e.g. CTC, reporting manager) Z1
- Multiple work locations Z1
- Bulk import/export of employee and payroll data Z1
- Employee management (record storage, workforce classification, self-service) Z2
- Employee self-service portal: personal, salary, loan, leave and attendance details; payslip download; document-expiry alerts; payroll notifications; ask payroll admins questions in real time; organisation-wide announcements inside portal Z1

**Org chart and positions**
- Not found on pages read (Zoho People org-chart page not opened).

**Documents, e-signature and letters**
- Digitised employee document management "visas to work permits" in one place Z1
- Document management with templates: "generate documents with built-in templates, request signatures electronically, and share them securely" Z2
- E-sign via Adobe Sign integration Z2
- Automated alerts on documents with an expiry date Z1

**Onboarding and offboarding**
- Onboarding service Z2
- Exit management and termination: notifies employees, sends payslips by email automatically Z1
- Offboarding service: "clearance processes, transfers responsibilities, conducts exit interviews, revokes access, and handles all required paperwork" Z2

**Time off and leave**
- Leave policies, requests, approvals; holiday management per work location (regional holiday compliance) Z1
- Leave management with consolidated balances and holidays view Z2
- Manager approves leave requests in portal Z1

**Attendance, shifts and timesheets**
- Attendance check-in/out from mobile app Z1 (mobile/devices excluded from scope; kept only for completeness)
- Attendance management with IP and location-based restrictions Z2
- Shift management: define shifts, breaks, payable and non-payable work items Z2
- Timesheets, project tracking, client billing, workload view Z2
- Overtime and leave/attendance synced to payroll as LOP from Zoho People Z1

**Payroll**
- Dashboard of upcoming pay runs and pending tasks Z1
- Single-click pay run for whole employee base Z1
- Payroll review: revert a processed pay run and re-initiate Z1; reject approval and recall pay run if payment not yet recorded Z3
- Selective payments: group, select and pay employees, record in different ledgers Z1; pay a few employees on one date and the rest later Z3
- Bonus payroll (bonuses and commissions, one-time) Z1
- Withhold salary, pause and resume Z1
- Salary revision with automatic pro-rata Z1
- New joinee arrear (pro-rata until added to regular cycle) Z1
- Off-cycle pay run (missed deadlines, bonuses, release withheld salary) Z1
- Automated loan EMI deductions Z1
- Air travel allowance in salary structure ("annual home trip") Z1
- Final settlement pay run: "Auto-calculate final settlements, including end of service gratuity and receivable and payable dues for multiple employees in one go." Z1
- Resettlement payroll for terminated employees not paid at termination Z3
- Salary components: default and custom earnings, deductions, benefits Z1
- Pay schedule Z1
- Overtime pay Z1
- Pay run statuses draft, approved, paid/unpaid Z3
- Advanced approvals: multi-tier approval workflows with criteria for salary revisions and payroll processing Z1
- Multi-entity: one licence per legal entity (pricing page, from sibling research, not re-fetched here)

**UAE payments and WPS**
- WPS SIF generation: "Send salaries on-time, every time with auto generated SIF files that's compliant with WPS." Z1
- Bank advice file: "Click Download Bank Advice to download the bank advice, which helps you manually transfer the salaries to your employees' bank accounts." Z3
- SIF is submitted manually: "Click Download SIF file to download the SIF file and submit it to the Wages Protection System (WPS) manually." Z3. No bank connectivity, direct payment, exchange house, salary card or payment-status tracking from the bank found. Payment is "recorded" by the admin after payday Z3.

**Expenses and travel**
- Travel and expense through Zoho Expense integration Z2; business reimbursements paid during pay run Z1

**Benefits, insurance and allowances**
- Pension/social security contributions made automatically: "We help you contribute to pension schemes automatically." Z1
- Gratuity (end of service) Z1; gratuity summary report with liability and expat contributions Z1
- Compensation management: salary structures per role, bonuses and allowances Z2

**Recruitment and hiring**
- End-to-end recruitment (ATS) incl. AI candidate matching (image caption: "Zia's candidate matching in Zoho Recruit") Z2

**Performance, goals and reviews**
- Performance management framework Z2; OKR service Z2

**Learning and development**
- LMS with personalised courses by department, experience or role Z2

**Engagement, surveys and recognition**
- Employee engagement with eNPS and engagement surveys Z2

**Communication**
- Communication and collaboration tools (business chat shown in image) Z2
- Announcements in ESS portal Z1
- Microsoft Teams integration Z2

**Helpdesk, requests and workflows**
- HR help desk: dedicated agents, SLA, knowledge base Z2
- Custom workflows (notifications, field updates, routine tasks) Z1; custom schedulers (recurring tasks, birthday/anniversary emails) Z1; custom alerts and reminders Z1; custom functions for calculations/rules Z1; webhooks Z1, Z2; email templates Z1
- HR automation: field updates, mail alerts, webhooks, custom applications Z2

**Assets and IT**
- Not found.

**Reports, analytics and dashboards**
- Payroll expenses summary; employee salary register (hours, bonuses, overtime, social security, insurance); social security summary; payroll journal summary; gratuity summary; export in multiple formats Z1
- HR analytics and reporting Z2

**Compliance and government**
- UAE social security (pension) contributions Z1; WPS Z1; gratuity Z1. Emiratisation, MOHRE, labour card, visa/permit tracking, PRO: not found (only document storage for "visas to work permits" and expiry alerts).

**Accounting and ERP integrations**
- Payroll journal entries posted automatically after each pay run Z1 (Zoho Books and others; target systems not named on page)
- Zoho CRM, Projects, Mail, GreytHR, Adobe Sign, MS Teams integrations Z2

**Security and admin**
- Users and roles with fine-grained permissions; custom users and roles Z1
- Automated notifications (pay runs, document expiry, confirmation) Z1

**AI features**
- Zia candidate matching (Recruit) Z2 only.

**Other**
- Zoho People mobile apps Z2 (out of scope)

Count: about 78 distinct features (Zoho Payroll UAE about 52, Zoho People module-level about 26).

### 3.2 Darwinbox

**Core HR and employee records**
- Single employee record across lifecycle; effective-dated skills, competencies, assignments D3
- Matrix organisations, project teams, contingent workers, multiple concurrent roles D3
- Localisation: pre-seeded statutory fields, "30 native languages and AI-powered translation", "180+ countries" D3 (vendor claim)
- No-code workflows: "140+ ESS/MSS actions with smart approvals across Email, MS Teams, and WhatsApp"; AI "Flow Assist"; process summariser; workflow simulator D3

**Org chart and positions**
- Org, position, location, project, cost-centre hierarchies; job-based, position-based and hybrid models; career architecture and staffing models; scenario planning "Model org changes in a sandbox, see policy/cost impact, and route for approvals"; dynamic org views D3

**Documents, e-signature and letters**
- Automated policy assignment, centralised documents, maker-checker, e-sign support D3

**Onboarding and offboarding**
- Onboarding module passes bank details, salary components and contract terms into payroll in the same platform D2 (vendor claim)

**Time off and leave**
- Leave, attendance, OT and public holidays sync in real time to payroll across the 6 GCC countries D1

**Attendance, shifts and timesheets**
- Time and attendance product exists (index link only; page not opened) D3 nav

**Payroll**
- Custom pay groups by department, function, business D1
- Custom frequencies: bi-monthly, weekly; off-cycle arrears and reimbursements D1
- Delta processing for post-cutoff changes D1
- Re-processing after verification D1
- Customisable pre-payroll checklist; e-verification of inputs; finance approvals documented on platform; embedded chat comments for approvals D1
- Loans and advances: employees request and track, approval flow on mobile D1
- Deductions carry lawful-basis documentation at point of application: "deduction records carry their lawful-basis documentation at the moment of application" D2 (vendor claim)
- Benefits and allowances: travel home airfare, EOSB, housing, transport D1
- Payroll cost analytics: trends by hierarchy/cost centre, cost-to-budget, seasonal trends, drill-downs D1
- Reconciliation, verification, salary register, variance analysis D4 (summarised)
- Managed services and global payroll partner network; tax filing partners; ESOP/investment partners D4 (summarised)

**UAE payments and WPS**
- WPS SIF generation: "Darwinbox generates WPS SIF files natively from audit-ready inputs already held in the platform." D2
- Pre-payroll validation runs 85% threshold per employee before run is finalised: "The pre-payroll validation engine runs the 85% threshold check at the individual employee level before the run is finalized." D2 (vendor claim; refers to UAE Ministerial Resolution No. 340 of 2026 as described by the vendor, I did not verify the resolution)
- Bank connectivity, direct payment, salary cards, exchange houses, payment status tracking: not found.

**Expenses and travel**
- Travel and expense product (link only) D3 nav; employee expense filing and reimbursement requests in ESS D4

**Benefits, insurance and allowances**
- Flexi-basket benefits declaration on mobile D4 (summarised)

**Recruitment and hiring**
- Recruitment product (link only) D3 nav

**Performance, goals and reviews**
- Performance management, compensation planning, succession planning, skills management (links only) D3 nav

**Learning and development**
- Talent development (link only) D3 nav

**Engagement, surveys and recognition**
- Employee engagement ("voice of employee") (link only) D3 nav

**Communication**
- Enterprise social network "Vibex" (link only); Darwinbox on MS Teams (link only) D3 nav

**Helpdesk, requests and workflows**
- Employee helpdesk and HR service management (links only); AI chatbot for payroll query resolution D1

**Assets and IT**
- Not found.

**Reports, analytics and dashboards**
- 200+ pre-built report templates; pivot reports; real-time dashboards D3; "20+ statutory and standard reports" for GCC payroll D1; bulk report downloads D1; People Analytics product (link) D3 nav

**Compliance and government**
- GPSSA (UAE) deduction: "Automatically deduct GOSI (KSA, Bahrain), GPSSA (UAE), and social security contributions ensuring compliance with WPS." D1
- In-house GCC regulatory SMEs D1
- Emiratisation tracking: snippet-only, see section 8.

**Accounting and ERP integrations**
- 80+ open APIs, SCIM/SSO connectors, webhooks; 500+ pre-built connectors; Darwinbox Studio iPaaS D3 (vendor claim)

**Security and admin**
- Role-based access and audit trails; audit trail at every stakeholder action D1, D3

**AI features**
- Darwinbox Super Agent, Cortex, Context Graph, Agent Platform (links only) D3 nav; Flow Assist D3; AI chatbot D1

**Other**
- Multilingual, mobile HRMS (out of scope).

Count: about 50 features read, plus about 14 module names known only from navigation (not counted as features).

### 3.3 HONO

(Only three pages read; UAE-specific features not found.)

**Core HR and employee records**
- Employee Core module (link) H3

**Documents, e-signature and letters**
- Not found.

**Onboarding and offboarding**
- Employee Onboarding, Employee Separation modules (links) H3

**Time off and leave**
- Leave and Attendance module (link) H3; payroll fed by attendance, leave and overtime automatically H3

**Payroll**
- Multi-country engine on one codebase, 25+ countries H3 (vendor claim)
- Real-time tax and statutory calculations H3
- Benefits, deductions and reimbursements handled H3
- One-click reconciliation and approvals H3
- Statutory filings and compliance reporting H3
- Secure bank disbursement files and payslips H3
- Full audit trail and version history H3
- "Zero Touch Payroll": "AI validation before every run" H1 (vendor claim)
- Multi-entity and multi-currency: "manage every entity, region and workforce from one trusted system of record" H1 FAQ

**UAE payments and WPS**
- Not found. UAE appears only as a market in a payroll-run illustration H1.

**Recruitment and hiring**
- Employee Recruitment module (link) H3

**Performance, goals and reviews**
- Performance Management; Succession Planning (links) H3

**Learning and development**
- Learning Management (link) H3

**Engagement, surveys and recognition**
- Employee Pulse (link) H3

**Communication**
- Conversational channel "ERA" in Microsoft Teams, Slack, Claude, voice H2

**Helpdesk, requests and workflows**
- Employee Helpdesk (link) H3; agentic workflows executing multi-step HR processes H2

**Reports, analytics and dashboards**
- Business Intelligence module; "see attrition before it happens" (predictive attrition) H1

**Org chart and positions**
- Manpower Planning module (link) H3

**Security and admin**
- "Permission-aware, fully auditable" ERA H2; API-first, every workflow as a secure documented API H2

**AI features**
- ERA conversational agent: "Apply leave, pull payslips, raise requests and route approvals - all in plain language." H2
- Multi-language conversation, predictive insight, HR ticket deflection H2
- Voice channel H2

Count: about 30 (many are module names only).

### 3.4 SAP SuccessFactors (UAE localisation)

SAP's UAE localisation that I could read is on-premise (ERP HCM / S/4HANA HCM local version). I did not find a SuccessFactors Employee Central Payroll UAE feature page. Global suite capabilities come from a summarised page.

**Core HR and employee records**
- Core HR and Payroll; localised foundation S2 (summarised)
- Country/region-specific fields in Employee Central; UAE contract elements infotype 0016 (titles only, snippet, see section 8)

**Onboarding and offboarding**
- Guided new hire experiences S2 (summarised)

**Time off and leave**
- Integrated time and payroll S2 (summarised)

**Payroll**
- UAE end of service (EOS) gratuity provision and payout: "With the local version United Arab Emirates, you can provision EOS gratuity for employees in your organization and calculate EOS payouts when an employee leaves the company." S1
- Penalty and compensation for resignation or termination without notice, and during probation: "The local version also supports the calculation of penalties and compensation for employees who resign or are terminated without notice." S1
- EOS for UAE public sector, and for federal and Abu Dhabi governments (link titles) S1; "Labor Law Changes 2021 (Private Sector)" note S1
- Global benefits administration S2 (summarised)

**UAE payments and WPS**
- Not found for SuccessFactors; WPS support unconfirmed (same as sibling research).

**Recruitment and hiring**
- Smart talent discovery; AI-driven candidate experiences S2 (summarised)

**Performance, goals and reviews**
- Continuous performance management S2 (summarised)

**Learning and development**
- Unified skills framework; personalised development; skills-driven talent planning S2 (summarised)

**Reports, analytics and dashboards**
- Real-time visibility; harmonised data; actionable workforce insights; cost impact analysis S2 (summarised)

**AI features**
- AI-driven experiences; intelligent automation S2 (summarised)

Count: about 17 (11 of them from a summarised marketing page).

### 3.5 Oracle HCM Cloud (UAE localisation)

**Core HR and employee records**
- Core HR; Skills; Benefits; Advanced HCM Controls; Workforce Modeling; Employee Experience O4 (summarised, names only)
- All global employment models supported in UAE; contract data requires three-tier or two-tier single contract single assignment model O3

**Onboarding and offboarding**
- Not found beyond QuickPay termination payroll (below).

**Time off and leave**
- Absence management integrated with payroll O1; Absence Management, Time and Labor, Workforce Scheduling and Optimization, Workforce Health and Safety O4 (names)

**Payroll**
- Salary processing incl. bonuses, allowances, social allowances O1
- Statutory and voluntary deductions; involuntary deductions O1
- Gratuity accruals for costing O1
- Proration and arrears; retroactive payroll (RetroPay) O1
- Termination payroll with QuickPay O1
- Reconciliation and operational reports O1
- Payslips on paper, online, email; Statement of Earnings O1
- Payment methods incl. EFT and international payments O1
- Payroll workflows and dashboards; HCM Data Loaders for mass loads O1
- Fast Formula for rules without code O1
- UAE gratuity: "Gratuity calculations are triggered only for persons who aren't eligible or registered for social insurance." O2; days per year by contract type (fixed or unlimited) and service duration; unpaid leave reduces service via "Leave Without Pay" balance; if employer terminates after more than one year, "the complete gratuity accrued is paid"; if employee initiates, a payment factor by contract type and period is applied; custom gratuity formula allowed O2
- Employer Social Insurance and Employer Gratuity Calculation Cards O3

**UAE payments and WPS**
- Wage Protection System "SIF & reconciliation reports" O1 (SIF reconciliation is unusual)
- EFT payment methods O1; bank connectivity beyond that not found

**Compliance and government**
- Statutory deductions for GPSSA, ADRBPF and SSSF, private and government sectors O1
- GCC Insurance Protection Extension (IPE) deductions and IPE unified report O1
- GPSSA reports and ADRBPF reports O1
- UAE statutory Forms 1, 2 and 7 reports processed accurately O3
- Social Insurance legislative category, legal authority, one-to-one legal employer to payroll statutory unit O3

**Recruitment, performance, learning, succession, compensation**
- Recruiting; Performance Management; Compensation; Learning; Succession Planning O4 (names only)

**Reports, analytics and dashboards**
- Pre-built and customisable real-time payroll analytics O1

**AI features**
- "AI-embedded" HCM, "governed agentic execution" O5 (vendor claim)

Count: about 36.

### 3.6 Odoo (HR, Payroll, Expenses, Recruitment, Appraisals, Attendances, Time Off; UAE localisation)

**Core HR and employee records**
- Versioned employee data (dated, retroactive payslip uses right version, audit trail) OD1
- Employee app/portal: time off, expenses, appraisals, payslips OD1
- Employee trends report: headcount, turnover, absenteeism, pay evolution OD1
- Budget with total company cost, budget vs actual, salary report OD1
- Employee Nationality drives UAE payslip handling, "different type of handling if they are citizens of a GCC country" OD2
- Contract fields: wage type fixed/hourly, scheduled pay, housing, transportation, other allowance, number of leave days, DEWS flag, daily-salary override for EOS OD2
- Staff directory, org chat, onboarding plans, attendance monitoring (index bullets) OD4 (summarised)

**Documents, e-signature and letters**
- Payslips and certificates filed and shared via Documents; compliant e-signature of offers and contracts (Sign) OD1
- Two payslip printouts: monthly and end-of-service OD2

**Onboarding and offboarding**
- Self-onboarding plans (new hires fill details, upload documents, sign) OD1
- One-click offboarding plan: pro-rated wages, unused PTO payout, termination documents OD1

**Time off and leave**
- Approved leave updates payslip automatically (paid, unpaid, sick, parental) OD1
- Accrual plans, stress days, multi-step approvals, time-off analysis OD4 (summarised)
- UAE sick leave rules: 15 days fully paid, 30 days at 50 percent, 45 days unpaid, with optional certificate; amount = days x gross/30 x percentage OD2
- UAE annual leave remaining balance rule (compensate or recover) OD2
- UAE annual leave provision (internal monthly accrual) OD2
- Unpaid leave deduction = days x gross/30 OD2

**Attendance, shifts and timesheets**
- Kiosk check-in with badge or PIN; work-from-home widget with location; overtime into work entries OD1 (kiosk and devices are out of scope)
- Work entry types, working schedules, planning feeding payslips OD1

**Payroll**
- Zero-touch pay runs; payroll dashboard (to-do for missing bank accounts, contracts to renew) OD1
- Salary structures and types; unlimited work entry types; payslip templates OD1
- Pay run wizard by department, job position or salary structure type OD1
- Custom salary rules and benefits ("mobility budgets, bonuses, meal allowances") OD1
- Inputs: commissions, child support, expense reimbursements, healthcare and pension plans OD1
- Multi-company payroll from one place OD1; 25 localisations OD1
- Salary advances with automatic recovery: issue off-cycle payslip with "United Arab Emirates: Instant Pay" structure and input "Salary Advance"; next regular payslip gets "Advance Recovery"; recovery can be split over two cycles OD2
- Instant Pay structure for off-cycle commissions, bonuses, allowances OD2
- UAE end of service: under 1 year none; 1 to 5 years 21 days per year; over 5 years 30 days per year; daily salary default monthly basic/30 or manual override; triggered by archiving employee with departure reason OD2
- EOS provision monthly accrual (internal, hidden from payslip) OD2
- Out-of-contract days rule OD2
- Manual deductions per payslip OD2
- Employee net cost including employer costs (DEWS, social insurance, medical) OD2
- Payroll journal entries per payslip or per batch; warning if unbalanced OD2
- Pay button creates payment linked to posted entry, single or batch OD2
- Payslip email and portal availability notice OD2
- Multi-currency: not found in payroll docs.
- Car benefits in kind from Fleet on payslip OD1

**UAE payments and WPS**
- WPS report per payslip or batch, exported "in a .sif format or a .xslx"; records EDR, EVP, SCR OD2; "The exported format is based on MoHRE guidelines and is aligned with the formats used by most WPS agents in the United Arab Emirates, including Emirates NBD, Emirates Islamic Bank, First Abu Dhabi Bank (FAB), and Dubai Islamic Bank (DIB), among others." OD2
- Required setup: employer unique ID, salaries bank account with valid IBAN, 9-digit routing code agent, "Send Money" trusted OD2
- Employee identification number and bank account drive WPS OD2
- Variable pay allowance codes (CONVALLOW, HOUALLOW, MEDALLOW, ANNUALPASSALLOW, OVERTIMEALLOW, OTALLOW, LEAVEENCASH) flow into WPS monthly variable pay OD2
- Bank-ready payment file (SEPA named) OD1; bank connectivity, direct payment, exchange houses, salary cards, payment status tracking: not found for UAE.

**Expenses and travel**
- Company cards with receipt matching; spending controls; approvals; OCR/email/scan capture; reimburse on next payslip or by direct transfer; re-invoice to customers; pre-configured categories OD1, OD4

**Benefits, insurance and allowances**
- DEWS (DIFC end-of-service savings): 5.83 percent of basic under 5 years, 8.33 percent over 5 years OD2
- Housing, transportation, other allowance on contract OD2
- Salary configurator letting candidates design their package within budget OD1
- Fleet: assign cars, leases, fuel cards OD1

**Recruitment and hiring**
- AI-powered pipeline, dashboard, calendar integration, activities, tailor-made pipelines, reporting OD4 (summarised)
- Job offers with gross-to-net and total-cost simulation; offers and contracts e-signed; signed offer creates employee record and contract OD1

**Performance, goals and reviews**
- 360 feedback, real-time goals, automated appraisal cycles, bottom-up/top-down/self/manager evaluations, custom surveys, calendar view, exportable answers OD4 (summarised)

**Learning, engagement, communication**
- Not found in pages read (org chat only).

**Helpdesk, requests and workflows**
- "HR stops being the help desk" self-service claim OD1; Studio to add fields, rules and reports OD1

**Assets and IT**
- Fleet cars only OD1

**Reports, analytics and dashboards**
- Employee trends, budget, salary reports OD1

**Compliance and government**
- Social insurance (UAE nationals): company 15 percent in Abu Dhabi, 12.5 percent in other emirates; employee 5 percent OD2 (vendor documentation; not verified against GPSSA)
- Emiratisation, MOHRE quota, labour card, visa, PRO: not found.

**Accounting and ERP integrations**
- Native accounting posting, no export/import OD1
- UAE accounting localisation: chart of accounts aligned to IFRS and FTA; VAT 5 percent, zero-rated, exempt, import, out-of-scope, reverse charge; VAT201-format return exportable to Excel/PDF; corporate tax report; automatic currency rates from the Central Bank of the UAE; Arabic as second invoice language ("Gulf Cooperation Council Format"); tax invoice B2B vs simplified invoice B2C OD3

**Security and admin**
- Roles (expenses) OD4; multi-company OD1

**AI features**
- AI assistant answering payroll questions with payslip line and fix; AI anomaly controls before pay run; AI guidance for missing documents OD1 (vendor claim)

Count: about 75.

## 4. Cross-vendor view of UAE payroll payment features

| Capability | Zoho | Darwinbox | HONO | SAP SF | Oracle | Odoo |
|---|---|---|---|---|---|---|
| WPS SIF file | yes (Z1) | yes (D2) | not found | not confirmed | yes, plus reconciliation reports (O1) | yes, .sif or .xlsx (OD2) |
| Upload/submit SIF to bank from product | no, manual (Z3) | not found | not found | not found | not found | not found |
| Direct bank payment from payroll | no (Z3) | not found | not found | not found | EFT payment method (O1), no UAE bank detail | creates payment entry in accounting (OD2) |
| Pre-run per-employee 85 percent check | not found | yes, vendor claim (D2) | not found | not found | not found | not found |
| EOS/gratuity | yes (Z1) | EOSB benefit (D1) | not found | yes (S1) | yes (O2) | yes (OD2) |
| Final settlement run | yes (Z1, Z3) | not found | not found | EOS payout (S1) | QuickPay (O1) | offboarding plan (OD1) |
| Salary advance with auto-recovery | loans only (Z1) | loans and advances (D1) | not found | not found | not found | yes (OD2) |
| DEWS | not found | not found | not found | not found | not found | yes (OD2) |

## 5. Features rarely seen elsewhere that appear in this set (candidate gaps to test against MubinFlow)

1. Per-employee 85 percent WPS threshold validation before the run is finalised (Darwinbox, vendor claim; relies on a 2026 resolution described only by the vendor).
2. Deduction records must carry lawful-basis documentation at the time of application (Darwinbox, vendor claim).
3. SIF reconciliation reports (Oracle).
4. Sick leave tiers 15/30/45 days at 100/50/0 percent computed into the payslip (Odoo).
5. DEWS (DIFC) deduction support (Odoo).
6. Salary advance with automatic recovery on the next regular payslip, split over cycles (Odoo).
7. Employee net cost including employer costs per payslip (Odoo).
8. Final settlement with receivable and payable dues for many employees at once (Zoho).
9. Selective payments: pay some employees now, the rest later, into different ledgers (Zoho).
10. Salary configurator where candidates choose their own package within budget, and gross-to-net offer simulation (Odoo).
11. Pay run revert/recall before payment recorded (Zoho); delta processing for post-cutoff changes (Darwinbox).
12. Workflow simulator before rollout (Darwinbox); no-code approvals through Email, MS Teams and WhatsApp (Darwinbox).
13. Conversational agent in Teams, Slack, Claude and voice that performs HR actions (HONO).
14. Org scenario planning in a sandbox with cost impact and approvals (Darwinbox).
15. AI anomaly controls before the pay run (Odoo, HONO claims).
16. Cost-to-budget payroll analytics and seasonal trends (Darwinbox).

## 6. Taxonomy headings with nothing found for a vendor (not found, do not infer absence)

All six vendors: direct bank connectivity or payment status tracking for UAE salaries; exchange-house or salary-card payment; MOHRE/Emiratisation quota tracking as a documented feature on pages read; labour-card, visa and PRO service workflows. These may exist on pages I did not open.

## 7. Pages I could not open or found missing

- https://www.sap.com/products/hcm/features.html returned 404.
- https://www.odoo.com/app/attendance returned 404 (Odoo Attendances page not read).
- Domain-restricted searches (darwinbox.com, oracle.com, sap.com) returned no results; unrestricted search worked.
- Not opened (budget): Zoho People module pages (recruitment, onboarding, leave, helpdesk, documents), Zoho Payroll help articles beyond pay runs, Darwinbox time and attendance, recruitment, performance, helpdesk, localisation, travel and expense pages, Darwinbox UAE landing page (explore.darwinbox.com/org/hr-payroll-software-dubai-uae), HONO module pages (core, recruitment, onboarding, leave-attendance, helpdesk, pms, pulse, separation, BI, LMS, succession, manpower), SAP SuccessFactors help portal (help.sap.com SuccessFactors HXM suite, Employee Central Payroll UAE), SAP EOS sub-pages, Oracle HCM module pages and release notes, Odoo time off / attendances / HR docs and the Odoo 19 release notes. No release notes or "what's new" pages were read for any vendor.

## 8. Snippet-only (not verified by opening the page; do not rely on)

- Darwinbox: "Darwinbox supports 100% statutory payroll compliance for all six GCC countries" (https://darwinbox.com/blog/payroll-compliance-uae, snippet). "Nationalization tracking, including Emiratisation and Saudization quotas" (https://darwinbox.com/blog/10-best-payroll-software-uae-gcc-middle-east, snippet from a vendor listicle, tier 3). If true, this is a UAE feature worth verifying.
- HONO: a listicle snippet mentions "payroll, WPS SIF generation, and Emiratisation tracking" (https://www.hono.ai/blog/best-performance-management-software-uae); the snippet is ambiguous about which vendor it describes.
- SAP: Employee Central Payroll "embedded localization for over 40 countries" (SAP Community, tier 2/3 snippet); "Contract Elements (Infotype 0016) - United Arab Emirates" (help.sap.com title only); "Localizations" best-practices page lists United Arab Emirates (snippet); sibling research notes SAP KBA 3672509 about GPSSA/GCC-national gratuity provisions.
- Oracle: third-party implementation blogs mention "UAE HCM Compliance Configuration" covering EOSB and WPS SIF generation (al-fahad.biz, tier 3 snippet).

## 9. Biggest takeaways for the owner's question

- Direct "pay salaries from payroll connected to the bank" was **not found** at any of the six vendors on the pages read. Zoho explicitly says SIF is downloaded and submitted manually. This is a possible differentiator for MubinFlow, but it is an absence of evidence from limited reading, not proof.
- The most UAE-specific, concrete, documented features are in **Odoo** (sick leave tiers, DEWS, EOS, salary advance recovery, WPS EDR/EVP/SCR record structure, bank list) and **Oracle** (GPSSA/ADRBPF/IPE reports, SIF reconciliation). Check each against MubinFlow.
- Darwinbox's continuous-compliance claims (85 percent per-employee check, deduction lawful basis, day-one new-hire payroll) are vendor claims tied to a 2026 resolution I could not verify independently; verify the resolution text from MOHRE before treating it as a requirement.
- HONO and SAP SuccessFactors showed no UAE payroll features on the pages read.

## 10. Counts per vendor (features listed above, lower bounds)

| Vendor | Features listed | Of which full-page read | Of which summarised or index-only |
|---|---|---|---|
| Zoho Payroll UAE + Zoho People | about 78 | about 60 | about 18 |
| Darwinbox | about 50 (plus about 14 module names) | about 42 | about 8 |
| HONO | about 30 (mostly module names) | about 14 | about 16 |
| SAP SuccessFactors | about 17 | about 6 | about 11 |
| Oracle HCM | about 36 | about 27 | about 9 |
| Odoo | about 75 | about 58 | about 17 |

All six are well below the 60 to 300 target except Zoho and Odoo, because module pages were not opened. A second pass on the pages in section 7 would roughly double the HONO, SAP, Oracle and Darwinbox lists.
