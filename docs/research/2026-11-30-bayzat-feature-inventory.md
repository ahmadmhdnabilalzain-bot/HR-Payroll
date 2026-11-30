# Bayzat feature inventory (exhaustive, sourced)

Retrieved 2026-11-30 via Firecrawl. Companion file: `2026-11-30-bayzat-sources.md` (every URL, what was found, blocked pages, coverage gaps).

**Method note (read this).** The bayzat.com pages were read with Firecrawl's `query` format, which returns an extraction of the full page, including FAQ answers. A few pages (home, features, hr-software) were also read as full markdown. Extraction can omit items; treat the lists as "stated on the page", not as a guarantee that nothing else is stated. Nothing here was verified by using the product.

**Columns.** Tier: "n/s" means no plan, tier or add-on is stated on that source. Confidence: DP = Bayzat product page; HC = Bayzat help-centre article; REV = third-party review only; APP = app-store listing. Source paths are on https://www.bayzat.com unless a full host is given.

**Quotation accuracy.** Strings in quotation marks taken from `query` extractions are near-wording, not guaranteed verbatim. I verified verbatim, with Firecrawl `directQuote`, only: the /payroll gratuity, SIF, 100-template and 130-currency sentences; the Studio-bundle pricing sentence; the "Integration availability depends on your Bayzat plan" sentence; and the AWS Marketplace listing (full markdown).

**Headline findings.**
- Bayzat publishes no price list and no named plan tiers on its public site. `/pricing` returns 404. The home-page FAQ says pricing is "based on your company size, modules needed, and specific requirements", with a "Core HR and Payroll bundle" and "modular pricing" (see section 18). Only verified public price: $7.35 under the column "Cost/12 months" for a 12-month contract on AWS Marketplace, on a per-seat basis; the unit (per seat per month vs per seat per 12 months) is ambiguous on the page (section 18).
- The public product surface is large, not small: roughly 25 product pages under Core HR, Talent, Payroll, Finance, Insurance Benefits, Studio (automation) and AI, plus a "Bayzat Apps" marketplace.

## 1. Core HR and people records

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 1.1 | Digital employee records / employee database | Complete digital employee records and org charts in one HR system | n/s | /hr-software (FAQ) | DP |
| 1.2 | Document repository | Central store for passports, visas, work permits, Emirates ID, contracts, certificates, licences, medical/health cards, bank details, emergency contacts, performance reviews, disciplinary records, custom documents | n/s | /employee-records | DP |
| 1.3 | Bulk document upload | Bulk upload during onboarding, or individual upload | n/s | /employee-records | DP |
| 1.4 | Document categorisation and search | Categorise by type; search by employee name, document type or upload date | n/s | /employee-records | DP |
| 1.5 | Document access permissions | Access-permission control; role-based access | n/s | /employee-records | DP |
| 1.6 | Document expiry reminders | Automatic expiry tracking; email alerts at configurable intervals (90, 60, 30, 7 days) | n/s | /employee-records | DP |
| 1.7 | Anniversary alerts | Automated alerts flag expiring documents and upcoming anniversaries | n/s | /hr-software | DP |
| 1.8 | Custom documents (dependants, insurance cards) | Dependant records and health insurance cards stored as custom documents | n/s | /hr-software | DP |
| 1.9 | Company records | Trade licences, insurance policies etc. with renewal/expiry reminders | n/s | /employee-records | DP |
| 1.10 | Company assets | Movable and immovable assets (laptops, phones, SIMs, vehicles): tracking, assignment, requests | n/s | /employee-records | DP |
| 1.11 | Audit trails and backups | Complete audit trails; automatic data backups | n/s | /employee-records | DP |
| 1.12 | Employee upload of own documents | Via mobile app or web portal | n/s | /employee-records | DP |
| 1.13 | Org chart / directory | Org charts in the employee database; employees can view org chart and directory; separate "Organization Chart" app in Bayzat Apps | n/s | /hr-software; / (nav) | DP |
| 1.14 | Multi-entity, department, cost-centre support | "support for multiple entities, departments, or cost centers" (stated on the payroll page) | n/s | /payroll | DP |
| 1.15 | Knowledge Hub for policies | Central hub for policies, procedures, resources with AI search | n/s | /employee-records | DP |
| 1.16 | HR letters and certificates | Employees request salary certificates, NOCs and custom letters in the app; customisable templates; auto-approval workflows; automated digital signing | n/s | /hr-software; /hr-letter-requests | DP |
| 1.17 | Letter template upload and approval | Upload data to build a ready-made template; admin approval of custom templates; employee sees approved/rejected; signed letters downloadable | n/s | /hr-letter-requests | DP |
| 1.18 | Muqeem integration (KSA) | KSA employee data and exit/re-entry requirements | n/s | /time-off | DP |

## 2. Onboarding and offboarding

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 2.1 | Onboarding task management | Centralised tasks with real-time tracking and notifications; examples: visa processing, health insurance endorsement, compliance training, IT equipment | n/s | /onboarding-offboarding | DP |
| 2.2 | Document collection automation | Automated collection (verification before day one per hiring page) | n/s | /onboarding-offboarding; /applicant-tracking-system | DP |
| 2.3 | Visa processing automation | Listed as automated | n/s | /onboarding-offboarding | DP |
| 2.4 | IT setup automation | Listed as automated | n/s | /onboarding-offboarding | DP |
| 2.5 | Customisable onboarding policies and workflows | Ready to use, customisable (payroll, leave, attendance) | n/s | /onboarding-offboarding | DP |
| 2.6 | Onboarding workflows | Welcome announcement, prompt HR to collect documents, notify line manager to schedule welcome meeting | n/s | /onboarding-offboarding | DP |
| 2.7 | New-hire self-service | Upload documents, complete forms, update details, track progress | n/s | /onboarding-offboarding | DP |
| 2.8 | End-of-probation review automation | Automated during onboarding | n/s | /onboarding-offboarding | DP |
| 2.9 | Offboarding: IT licence deactivation, exit surveys | Listed under offboarding | n/s | /onboarding-offboarding | DP |
| 2.10 | Onboarding checklists and policy introductions | Digital checklists, progress tracking, digital policy introductions | n/s | /applicant-tracking-system | DP |
| 2.11 | End-of-service gratuity and final settlement | Gratuity per UAE Labour Law (21 days basic per year for first 5 years, 30 after), tenure/salary history/contract terms, final-settlement report, edge-case flags | n/s | /payroll | DP |
| 2.12 | Notice-period enforcement | Workflows enforce notice periods for resignations and terminations; audit trails | n/s | /hr-software (FAQ) | DP |

## 3. Time off (leave)

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 3.1 | Custom leave types | Vacation, sick, maternity, unpaid, annual, compassionate, Hajj etc. | n/s | /time-off | DP |
| 3.2 | Accrual, carry-over, encashment, eligibility rules | Configurable by role or tenure | n/s | /time-off | DP |
| 3.3 | Policy templates per country, branch or contract | Multiple templates | n/s | /time-off | DP |
| 3.4 | UAE and KSA labour-law alignment | Entitlements, sick-leave pay stages, maternity/paternity, public holidays (Gregorian and Islamic calendar) | n/s | /time-off | DP |
| 3.5 | Probation-based restrictions | By leave type | n/s | /time-off | DP |
| 3.6 | Custom deduction rates and balance calculations | Customisable | n/s | /time-off | DP |
| 3.7 | Employee leave requests | Web or mobile: request, balances, history, real-time status | n/s | /time-off | DP |
| 3.8 | Request editing and approver tagging | Stated | n/s | /time-off | DP |
| 3.9 | Multi-level approvals | By role, department or location; escalations; in-app commenting; approve on any device | n/s | /time-off | DP |
| 3.10 | Team calendars | Shared; filter by department, team, location, person; overlap detection | n/s | /time-off | DP |
| 3.11 | Google and Outlook calendar sync | Stated | n/s | /time-off | DP |
| 3.12 | Company holiday integration | Stated | n/s | /time-off | DP |
| 3.13 | Notifications | Push and email for status, balance changes, teammate leave | n/s | /time-off | DP |
| 3.14 | Unpaid leave to payroll sync | Adjusts next salary; payslip shows unpaid-leave deduction breakdown | n/s | /time-off | DP |
| 3.15 | Leave salary / encashment | Leave salary encashment; End of Service compliance | n/s | /time-off | DP |
| 3.16 | Manager exceptions | Exception handling for senior staff or shift workers | n/s | /time-off | DP |
| 3.17 | Bayzat Insights leave dashboard | Track, filter, manage all leave requests; trends, absenteeism, overlaps | n/s | /time-off | DP |
| 3.18 | Leave audit logs | Automated audit logs and compliance tracking for UAE/KSA | n/s | /time-off | DP |
| 3.19 | Natural-language custom reports | Custom reports from AI prompts | n/s | /time-off | DP |
| 3.20 | Local data residency options | Stated on the leave page | n/s | /time-off | DP |

## 4. Attendance, time and shifts

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 4.1 | Mobile check-in with GPS / geofencing | One-tap check-in; location verification | n/s | /attendance | DP |
| 4.2 | Facial recognition with liveness detection | AI face verification, image comparison, selfies | n/s | /attendance; /hr-software | DP |
| 4.3 | Biometric device integration | Fingerprint scanners, facial-recognition devices, entrance systems | n/s | /attendance | DP |
| 4.4 | Shared kiosks | Stated | n/s | /attendance | DP |
| 4.5 | Break management | Stated | n/s | /attendance | DP |
| 4.6 | Overtime rules | Rates (standard, weekend, public holiday, late-night); start thresholds (8h daily, 48h weekly or policy); per group/department/contract | n/s | /attendance | DP |
| 4.7 | Attendance rules and penalties | Grace periods, late arrivals, missed punches, penalties, deductions | n/s | /attendance | DP |
| 4.8 | Regularisation requests | Employee submits missed clock-in/out; manager approval; managers can add/edit entries; audit trail | n/s | /attendance | DP |
| 4.9 | Clock-out reminders | Automatic reminders | n/s | /attendance | DP |
| 4.10 | Attendance to payroll sync | Real time; overtime pay, absence deductions, partial-day adjustments, payslip attendance breakdown | n/s | /attendance | DP |
| 4.11 | Remote, field, multi-location, hybrid support | Stated | n/s | /attendance | DP |
| 4.12 | Attendance reports | Prebuilt (absenteeism, lateness, overtime); custom by department/role/location; AI reports | n/s | /attendance | DP |
| 4.13 | Event-driven attendance workflows | Regularisation, overtime notifications, policy-violation escalation, penalty calculation, payroll adjustment triggers | n/s | /attendance | DP |
| 4.14 | Shift scheduler | Create/edit/delete on desktop or mobile; drafts; one-click publish | n/s | /shift-scheduler | DP |
| 4.15 | Split shifts, part-time, extended hours, multi-site | Stated | n/s | /shift-scheduler | DP |
| 4.16 | Recurring and one-off shifts; duplicate previous week | Stated | n/s | /shift-scheduler | DP |
| 4.17 | Drag-and-drop shift calendar | Day/week/month coverage view | n/s | /shift-scheduler | DP |
| 4.18 | Conflict validation | Overlaps, approved leave, simultaneous locations, max daily/weekly hours; blocks saving | n/s | /shift-scheduler | DP |
| 4.19 | Skills/availability-based assignment | Stated | n/s | /shift-scheduler | DP |
| 4.20 | Shift notifications | Push, email, in-app on create/modify/cancel | n/s | /shift-scheduler | DP |
| 4.21 | Shift change requests | Employees see colleagues and request changes | n/s | /shift-scheduler | DP |
| 4.22 | Leave flagging on shifts | Shifts auto-flagged when employee takes leave | n/s | /shift-scheduler | DP |
| 4.23 | Branch filter, multi-location dashboard | Stated | n/s | /shift-scheduler | DP |
| 4.24 | AI shift reporting | Coverage gaps, overtime, patterns, shortage forecasting | n/s | /shift-scheduler | DP |
| 4.25 | Timesheets | Employees add tasks with descriptions and time spent against work timings; admins and managers view timesheets per employee and compare billable vs non-billable hours | n/s | /timesheets | DP |
| 4.26 | Maximum two shifts per day per employee (split shifts) | "Split shifts: Ability to create max upto 2 shifts per day per employee" (May 2024). Marketing says "split shifts" without this cap | n/s | Feature release-2024 (help centre) | HC |
| 4.27 | Bulk shift deletion; check-in/out from multiple offices | July 2024 | n/s | Feature release-2024 | HC |

## 5. Payroll and WPS

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 5.1 | Payroll calculation | Salary structure set once; overtime, deductions, part-time, commission roles, multiple allowances; itemised payslips; summary dashboard; one-click approval | n/s | /payroll | DP |
| 5.2 | WPS / SIF file generation | SIF in the format required by MOHRE and Central Bank; validated before submission; MOL numbers verified in real time | n/s | /payroll; /payroll-processing | DP |
| 5.3 | GOSI and EOSB automation | "Automate WPS, GOSI, and EOSB" | n/s | /payroll | DP |
| 5.4 | 100+ payroll templates | "over 100 customized payroll templates; download and set up payroll files and SIF files" | n/s | /payroll | DP |
| 5.5 | Custom payroll cycles | Define monthly date range | n/s | /payroll | DP |
| 5.6 | Custom pay items | Leave salary, bonuses, encashments, air tickets, loan deductions; recurring or one-off; "unlimited pay items" | n/s | /payroll | DP |
| 5.7 | Multi-currency payroll | 130+ currencies with live rates; pay in contract currency; consolidated to a reporting currency | n/s | /payroll | DP |
| 5.8 | Loans | Digital applications, eligibility, approvals; disbursement and repayment through payroll | n/s | /payroll | DP |
| 5.9 | Work expenses into payroll | Approved expenses added to salary or paid in advance | n/s | /payroll | DP |
| 5.10 | Accounting integration | Journal entries (payroll expense, payables, withholdings, government contributions) across chart of accounts; QuickBooks and Xero named | n/s | /payroll | DP |
| 5.11 | Payslips in app | 24/7 payslips, history, PDF download; Arabic and English | n/s | /payroll | DP |
| 5.12 | AI payroll reports | Salary trends, allowances, deductions, overtime, compliance risk, anomalies, forecasts | n/s | /payroll | DP |
| 5.13 | Payroll security | Encrypted, role-based access, audit-ready controls | n/s | /payroll | DP |
| 5.14 | One-click salary payment claim | "Pay employee salaries with a single click" (payroll-processing page; mechanism not described) | n/s | /payroll-processing | DP |
| 5.15 | WPS submission to MOHRE via Lulu Exchange | Blog table: "Auto-generates SIF files and submits to MOHRE via Lulu Exchange"; "SIF file generation, MOHRE submission, and salary disbursement via Lulu Exchange. No manual uploads required." Product page /payroll only says it generates a SIF in the required format. Single source for submission | n/s | /blog/payroll-software-bayzat/ (2026-05-25) | Blog only |
| 5.16 | DEWS (DIFC) contributions | Blog table: "Tracks and files DIFC Employee Workplace Savings contributions". Not on any product page | n/s | /blog/payroll-software-bayzat/ | Blog only, single source |
| 5.17 | Emiratisation tracking | Blog table: "Monitors UAE national headcount ratios and compliance thresholds". Not on any product page; no NAFIS integration stated | n/s | /blog/payroll-software-bayzat/ | Blog only, single source |
| 5.18 | Nitaqat awareness (KSA) | Blog: "The platform also supports Nitaqat awareness for companies managing Saudisation compliance" (depth unknown) | n/s | /blog/payroll-software-bayzat/ | Blog only, single source |
| 5.19 | KSA GOSI contributions filing | Blog: "Calculates and files employer and employee GOSI contributions" (product page says calculates and deducts) | n/s | /blog/payroll-software-bayzat/; /ar/ksa | Blog / DP |
| 5.20 | Air ticket allowance encashment automation | Dec 2024 release | n/s | Feature release-2024 | HC |
| 5.21 | Pay remote employees in non-AED currencies | Oct 2024 release; "Supporting additional banking formats" Aug 2024 | n/s | Feature release-2024 | HC |
| 5.22 | Vendor bills management; platform subscription management | Jul 2024 and Jun 2024 releases (Finance module) | n/s | Feature release-2024 | HC |
| 5.23 | Social Security contribution setting | Payroll checklist: "Configure the Social Security contribution". GPSSA is not named on any page I read; UAE national pension handling is not documented beyond this setting (and a Bayzat salary-calculator page showing 12.5% employer / 5% employee for UAE nationals, seen only in a search snippet) | n/s | /articles/37199572061457; search snippet for /hr-tools/salary-calculator | HC / snippet |

## 6. Talent: hiring, performance, surveys

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 6.1 | Applicant tracking | Post jobs, manage applications, screen resumes, communicate with candidates | n/s | /applicant-tracking-system | DP |
| 6.2 | AI CV analysis and ranking | Skills/experience/location matching; ranking; criteria trainable | n/s | /applicant-tracking-system | DP |
| 6.3 | AI job-post generation | Optimised descriptions | n/s | /applicant-tracking-system | DP |
| 6.4 | One-way video interview screening | AI response analysis, soft-skill evaluation, ranking | n/s | /applicant-tracking-system | DP |
| 6.5 | Skill assessments | Stated | n/s | /applicant-tracking-system | DP |
| 6.6 | Custom hiring workflows | Stages, roles, automated notifications | n/s | /applicant-tracking-system | DP |
| 6.7 | Calendar integration and interview scheduling | Smart calendar integrations, automated scheduling | n/s | /applicant-tracking-system | DP |
| 6.8 | Job-board integrations | "50+ major job boards including LinkedIn, Monster, Indeed, NaukriGulf" | n/s | /applicant-tracking-system | DP |
| 6.9 | Hiring analytics | Time-to-hire, source effectiveness, conversion; automated reports | n/s | /applicant-tracking-system | DP |
| 6.10 | High-volume recruitment | Bulk actions on thousands of applications | n/s | /applicant-tracking-system | DP |
| 6.11 | Arabic in ATS | "Fully available in Arabic" | n/s | /applicant-tracking-system | DP |
| 6.12 | Goals and KPIs | SMART goals, AI suggestions, milestones, progress %, carry-forward, completion analytics | n/s | /performance-management | DP |
| 6.13 | 360-degree feedback | Manager, peer, direct-report, self; structured and open forms | n/s | /performance-management | DP |
| 6.14 | Continuous feedback, recognition, catch-ups | Instant feedback, recognition, one-to-ones with notes and actions | n/s | /performance-management | DP |
| 6.15 | AI-assisted reviews | Sentiment analysis, bias detection, predictive development analytics | n/s | /performance-management | DP |
| 6.16 | Review workflows | Reminders, escalations for overdue evaluations, calibration support | n/s | /performance-management | DP |
| 6.17 | Performance analytics | Goal completion, trends, 360 scores, top performers, skill gaps, rating distribution | n/s | /performance-management | DP |
| 6.18 | Performance on mobile | Goals, feedback, self-assessments, 1:1 notes, dashboards | n/s | /performance-management | DP |
| 6.19 | Employee surveys | Templates (engagement, onboarding, pulse, exit, training, performance), custom questions, participant filters, reminders, mobile response | n/s | /employee-survey | DP |
| 6.20 | Survey analytics | Real-time response tracking, drill-down by department/location/demographic, AI theme extraction, export, Arabic and English | n/s | /employee-survey | DP |

## 7. Expenses, finance and payments

Note: the finance products (cards, AP, cross-border) are partly delivered with partners (Mastercard cards; JP Morgan accounts). Whether each is live for every customer or by region is not stated.

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 7.1 | Work expenses | Employees log expenses in the app with receipt photos; custom approval chains; any number of admins/managers can action; approved expenses added to payroll for month end | n/s | /work-expenses | DP |
| 7.2 | Receipt OCR | "Auto-read receipts using OCR technology" | n/s | /work-expenses | DP |
| 7.3 | Corporate cards | Unlimited virtual and physical Mastercard cards; prepaid; daily/monthly limits; online and international spend controls; pause/unfreeze/cancel from web or app | n/s | /corporate-cards; /finance | DP |
| 7.4 | Real-time card spend tracking | Transactions appear as card is used; out-of-policy transactions rejected with a reason | n/s | /corporate-cards | DP |
| 7.5 | Card spend recovery through payroll | Out-of-policy spend recovered on next payroll run | n/s | /corporate-cards; /finance | DP |
| 7.6 | Accounts payable | Automated invoice handling, customisable approval workflows, electronic payment processing, document management, real-time reporting | n/s | /accounts-payable | DP |
| 7.7 | Supplier invoice capture and reconciliation | Capture, approval flows, accounting reconciliation | n/s | /finance | DP |
| 7.8 | Global accounts | "30 global accounts in major currencies"; "Global AED Account (with JP Morgan)"; low flat fees; rapid settlement | n/s | /accounts-payable | DP |
| 7.9 | Cross-border payments | Multi-currency business accounts powered by J.P Morgan Bank; host-to-host direct payments to vendors/employees; conversion history; beneficiary management; same-day settlements; 130+ countries | n/s | /cross-border-payments; /finance | DP |
| 7.10 | Global payroll payouts | Multi-currency salary payments with visibility of rates, fees and funding sources | n/s | /cross-border-payments | DP |
| 7.11 | Accounting integrations (AP) | Sync payments, expenses, financial data with accounting software and ERPs; automate journal entries, cost allocations, reconciliations | n/s | /accounts-payable | DP |
| 7.12 | Unified spend view | Cards, invoices, expenses, payroll in one view; routing down the org chart; audit-ready tracking (owner, approver, timestamp) | n/s | /finance | DP |
| 7.13 | Accounts receivable | Listed on /features ("Accounts Receivable automation") but the linked page /accounts-receivable returns 404 | n/s | /features; /accounts-receivable (404) | DP (listing only) |

## 8. Insurance and employee benefits

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 8.1 | Group health insurance broking | Compare policies from leading UAE insurers; Bayzat partners with providers | n/s | /health-insurance | DP |
| 8.2 | Online member additions/deletions | Online additions and deletions for medical cover | n/s | /health-insurance | DP |
| 8.3 | Insurance document OCR | OCR to extract information from documents | n/s | /health-insurance | DP |
| 8.4 | Medical certificate download | From the HR platform | n/s | /health-insurance | DP |
| 8.5 | Online claims submission | Via the app; dedicated team member guides claims | n/s | /health-insurance | DP |
| 8.6 | Policy analytics | Policy details, financial standing, upcoming expiries, pending requests, key contacts | n/s | /health-insurance | DP |
| 8.7 | Telemedicine | Doctor online with prescription in under 5 minutes | n/s | /health-insurance | DP |
| 8.8 | Pharmacy delivery | Medicines delivered in under 60 minutes | n/s | /health-insurance; /individual-health-insurance | DP |
| 8.9 | Mental health support | Free support from licensed professionals; confidential conversations | n/s | /health-insurance; /employee-benefits | DP |
| 8.10 | Symptom and clinic search | Search symptoms, find eligible clinics, understand policy benefits | n/s | /health-insurance; /employee-benefits | DP |
| 8.11 | Fitness challenges | Create company-wide competitions | n/s | /employee-benefits | DP |
| 8.12 | Perks by Bayzat | Offers on personal insurance, health and fitness, food, lifestyle, beauty, pets | n/s | /employee-benefits | DP |
| 8.13 | Individual / family health insurance | Compare, buy and save on personal plans from UAE providers | n/s | /individual-health-insurance | DP |
| 8.14 | Motor insurance | Compare UAE providers, quotes, claims, dedicated account manager; instalment plans of 6, 9 or 12 months (meta description) | n/s | /car-insurance | DP |
| 8.16 | Insurer panel and plan comparison | 19 insurer entries named (Orient, RAK National, MetLife, Sukoon, Bupa, Integra Global x2, Allianz, Noor Takaful, Aetna/Al Ain Ahlia, DNIRC, Cigna/Zurich, LIVA, Gulf Insurance Group, Takaful Emarat, Daman, ADNIC, Watania, Salama); page text says "20 medical insurance companies"; plan search by customised filters; emirate pages (Dubai, Abu Dhabi, RAK, Sharjah, UAQ, Ajman, Fujairah) | n/s | /health-insurance/insurance-companies; /sitemap | DP |
| 8.17 | Group insurance application and family plans | /health-insurance/group/group-insurance-application and /health-insurance/family exist in the sitemap (not read) | n/s | /sitemap | DP (URL only) |
| 8.18 | Aggregate market insights | Public insights pages: payroll (top reimbursements, average payroll by company size), insurance (average spend by company size, top claim-rejection reasons), HR; built from Bayzat customer data | n/s | /insights-payroll; /insights-insurance | DP |
| 8.19 | Insurance billing | Help article "Billing": insurance statements, overdue payments, payment history | n/s | Billing article (search snippet) | HC (snippet) |
| 8.15 | Insurance data in self-service | Digital insurance cards, dependants, claim status, in-network hospitals (stated in the HR FAQ) | n/s | /hr-software (FAQ) | DP |

## 9. Approvals, workflows, integrations and Bayzat Studio

Bayzat markets "Bayzat Studio" as four products: Workflows, Service Desk, Integrations and Apps (/bayzat-studio).

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 9.1 | No-code workflows | Event-driven workflows triggered by onboarding, salary updates, leave requests; criteria and branching logic; approvals, notifications, reminders | n/s | /workflows; /bayzat-studio | DP |
| 9.2 | Workflow audit trail | Event logs and monitoring with a clear audit trail | n/s | /workflows | DP |
| 9.3 | Workflow efficiency analysis, task progress monitoring | Stated | n/s | /workflows | DP |
| 9.4 | Service desk / employee ticketing | Customisable request types (personal information updates, attendance adjustments, remote work, business travel approvals, salary certificates); custom approval flows triggered by events in Bayzat or third-party systems; real-time status | n/s | /employee-ticketing | DP |
| 9.5 | Task manager | Tasks, task lists, automated task lists, onboarding/offboarding task automation, event planning tasks | n/s | /task-manager | DP |
| 9.6 | Integrations catalogue | "90+" (Studio page) or "80+ integrations and growing" (integrations page); categories FINANCE, AI, HR, PRODUCTIVITY, CRM, ERP, COMPLIANCE, HEALTH | n/s | /bayzat-studio; /integrations | DP |
| 9.7 | Named integrations | Xero, QuickBooks, Tally, Lulu Exchange, SAB, Transfermate (integrations page); GOSI and Muqeem (Studio page); biometric systems; ERPs (SAP, Oracle, Microsoft Dynamics named in HR FAQ) | n/s | /integrations; /bayzat-studio; /hr-software (FAQ) | DP |
| 9.8 | SSO | Microsoft SSO, Google SSO (workflows FAQ on home page); Google Workspace, Azure AD, Okta (HR FAQ) | n/s | /; /hr-software (FAQ) | DP |
| 9.9 | Bank connections | "connects with banks across the UAE and GCC for direct salary transfers and WPS file submissions" | n/s | /hr-software (FAQ) | DP |
| 9.10 | AI app builder (Bayzat Apps) | Describe an app in plain language; built on live employee data; customise fields, workflows, approvals | n/s | /bayzat-apps | DP |
| 9.11 | Bayzat Marketplace | Ready-to-deploy apps (tax and EOS calculators, visa tracking) | n/s | /bayzat-apps | DP |
| 9.12 | Solution Engineering team | Custom app design, architecture, integrations, deployment by Bayzat staff | n/s (likely paid; not stated) | /bayzat-apps | DP |
| 9.13 | Apps in nav menu | Learning Management System, Tax Calculator, Leave Salary, Timesheet Billing, Organization Chart, Events (pages exist; contents in section 11) | n/s | / (nav) | DP |
| 9.14 | Public API / developer docs | None found. Searches of bayzat.com and apitracker.io located no developer portal or API reference; help-centre Studio category lists an "Outgoing Integration Action" for workflows (see 19.10) | n/a | see sources | Not found |

## 10. Bayzat AI

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 10.1 | Knowledge Hub | Upload, edit, share files; permissions; AI answers from company IP; "trained to receive and answer questions in 60 languages" | n/s | /ai-knowledge-hub | DP |
| 10.2 | AI Reporting | Natural-language questions; line/pie views; exports; ad hoc reports; scheduled reports; permission-based access | n/s | /ai-reporting | DP |
| 10.3 | Saved dashboards | "Save and Build Dashboards That Work for You (Coming Soon)" (not yet shipped per the page) | n/s | /ai-reporting | DP |
| 10.4 | AI Assistant | 24/7 support on policies, leave, health; platform how-to help | n/s | /ai-assistant | DP |
| 10.5 | Writing assistant | Drafts documents, emails, reports, policies, HR templates, SOPs | n/s | /ai-assistant | DP |
| 10.6 | Health insurance policy assistant | Explains coverage, provider networks, policy terms | n/s | /ai-assistant | DP |
| 10.7 | Nutritionist chat | "Chat with a Nutritionist feature" | n/s | /ai-assistant | DP |
| 10.8 | AI inside modules | CV ranking, video-interview analysis, review bias detection, survey theme analysis, shift/payroll/attendance anomaly reports (see sections 4, 5, 6) | n/s | various | DP |

## 11. Bayzat Apps marketplace (delivered through the "Bayzat Studio bundle")

Each app page states, in near-identical wording, that the app comes with the Bayzat Studio bundle, "priced to your company size and the tier you choose" (verbatim wording confirmed on the LMS page; see section 18). Marketplace list on the app pages: Learning Management, Leave Salary Report, Probation Form, Violation Management, Events, Organization Chart, Timesheet Billing, Multi-Country Tax Calculators, Workflow Configurator, Client Onboarding, Visa Application Tracker, "Build your own". Only 6 have their own public page; the other 5 are named only.

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 11.1 | Learning Management System | Courses from video/articles/Knowledge Hub pages/assessments; learning paths; assignment by department, individual or group with deadlines; auto-created task per learner; assessments with pass marks; branded PDF certificates, shareable to the Bayzat Newsfeed; compliance audit trail; CSV/PDF export; English and Arabic with RTL | Studio bundle | /learning-management-system-software | DP |
| 11.2 | Multi-country payroll tax calculator | Income tax and social insurance per country from live payroll data; configurable brackets, allowances, caps, taxable/exempt pay items; per-employee breakdown; submits adjustments to payroll cycle; blocks closed cycles; audit trail; CSV export; multi-currency with configurable FX; disability allowances and manual overrides; "If a country is not available yet, Bayzat builds it on Studio" | Studio bundle | /payroll-tax-calculator-software | DP |
| 11.3 | Leave salary report | Bilingual (English/Arabic) leave-salary settlement from payroll data; branded PDF; saved to employee record with audit entry; HR-role access | Studio bundle | /leave-salary-report-software | DP |
| 11.4 | Timesheet billing | Billable hours from Bayzat timesheets; rates by project/client/activity/employee/department; project-to-client mapping; employee cost optionally from payroll; approve/reject/reopen individually or in bulk; rounding rules; locked approved figures; utilisation and profitability; USD reporting with dated FX; currencies USD, AED, SAR, GBP, INR, EUR | Studio bundle | /timesheet-billing-software | DP |
| 11.5 | Organisation chart | Interactive hierarchy or department view; name search; auto-updates from directory; export | Studio bundle | /organization-chart-software | DP |
| 11.6 | Employee events | Create events with schedule, capacity, location; join in one tap; waitlist; per-event discussion; attendance tracked against directory; "My Events"; English/Arabic RTL | Studio bundle | /employee-events-software | DP |
| 11.7 | Probation Form, Violation Management, Workflow Configurator, Client Onboarding, Visa Application Tracker | Named in marketplace list only; no detail page fetched | Studio bundle | /payroll-tax-calculator-software (list) | DP (name only) |
| 11.8 | Newsfeed | LMS certificates can be shared "to the Bayzat Newsfeed" (company feed exists; no dedicated page found) | n/s | /learning-management-system-software | DP (mention only) |

## 12. Mobile app

App-store listing detail is in section 16 (rows 16.30, 16.37, 16.38) and section 19 (reviews). From the website:

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 12.1 | Employee mobile app | iOS ("Bayzat Benefits", App Store id1057593226) and Android (com.bayzat.benefits) apps linked from the site footer | n/s | / (footer) | DP |
| 12.2 | App functions per site | Check-in/out, shifts, payslips, time off, letters, documents, reimbursements, claims, doctor bookings, goals, survey push notifications | n/s | /employee-benefits; /employee-self-service; /performance-management | DP |
| 12.3 | Manager approvals on mobile | Approve or decline on any device | n/s | /time-off | DP |

## 13. Security, privacy and administration

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 13.1 | Certifications | ISO/IEC 27001:2022 and SOC 2 Type 2; summaries of the certificate and audit report "available upon request and under NDA" | n/s | /security | DP |
| 13.2 | Uptime statement | "99.9% uptime guarantee", automatic failover, multi-zone redundancy, real-time backup, DR testing | n/s | /security | DP |
| 13.3 | Penetration testing | Quarterly penetration tests and continuous vulnerability scanning by independent firms | n/s | /security | DP |
| 13.4 | Encryption | In transit and at rest ("end-to-end", "bank-grade") | n/s | /security | DP |
| 13.5 | MFA and re-authentication | One-time code by phone or email; re-authentication for payments and sensitive employee data changes | n/s | /security | DP |
| 13.6 | RBAC and approval flows | Granular role-based permissions; configurable approval workflows | n/s | /security | DP |
| 13.7 | Audit trails | Every action logged and timestamped | n/s | /security | DP |
| 13.8 | Data residency | "Tier-1 data centers located as required by local regulations"; UAE and KSA requirements named; no named cloud provider found. The blog adds "UAE-hosted data. Your employee and payroll data stays inside the UAE" (single source; the product page does not say UAE-only) | n/s | /security; /blog/payroll-software-bayzat/ | DP / Blog |
| 13.9 | SSO | Microsoft and Google SSO (KSA page, home FAQ); Okta named in HR FAQ | n/s | /ar/ksa; /; /hr-software | DP |
| 13.10 | Configurable alerts and thresholds | Doc expiry intervals 90/60/30/7 days; overtime thresholds; grace periods (see sections 1, 4) | n/s | various | DP |

## 14. Arabic, KSA and multi-country

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 14.1 | Arabic interface | "Full Arabic interface alongside English"; RTL across the product (LMS page) | n/s | /ar/ksa; /learning-management-system-software | DP |
| 14.2 | Arabic surveys, payslips, ATS | Arabic and English on surveys, payslips; ATS "fully available in Arabic" | n/s | /employee-survey; /payroll; /applicant-tracking-system | DP |
| 14.3 | KSA GOSI | Automated social-insurance calculation by employee status, deducted in payroll | n/s | /ar/ksa | DP |
| 14.4 | KSA WPS and Mudad | WPS file auto-generated; salaries paid via Mudad from Bayzat | n/s | /ar/ksa | DP |
| 14.5 | KSA Muqeem | Iqama and visa status, expiry, renewals | n/s | /ar/ksa; /time-off | DP |
| 14.6 | KSA end of service | EOS per Saudi Labour Law and social-insurance rules | n/s | /ar/ksa | DP |
| 14.7 | Saudisation / localisation support | KSA page: "Vision 2030 support (nationalization/Saudization, compliant operations)" in marketing; no Nitaqat or Qiwa feature on the KSA page. The English blog separately says "supports Nitaqat awareness" (row 5.18, single source). No Qiwa found anywhere | n/s | /ar/ksa; /blog/payroll-software-bayzat/ | DP / Blog |
| 14.8 | Multi-country operation | Customers operate across UAE, KSA, Qatar, Kuwait, five countries (case-study quotes); offices stated as KSA, UAE, Jordan | n/s | /ar/ksa; /hr-software | DP |

## 15. Support, implementation and services

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 15.1 | Support channels | Live chat, email, phone, help centre (FAQ); webchat reply "within 15 minutes" promise (customer-service page) | n/s | /; /customer-service | DP |
| 15.2 | Customer success manager | Proactive check-ins, training, named account managers on the page | n/s | /; /customer-service | DP |
| 15.3 | Implementation | "Most companies are fully live within 2-4 weeks"; data migration, configuration, training by Bayzat team | n/s | / (FAQ) | DP |
| 15.4 | Support languages | English and Arabic | n/s | / (FAQ) | DP |
| 15.5 | Help centre | bayzathelp.zendesk.com/hc/en-gb (see sources) | n/s | /customer-service | DP |
| 15.6 | Insurance claims advocacy | "Dedicated member of our team to guide through the insurance claim process" | n/s | /health-insurance | DP |

## 16. Additional features found in the help centre, release notes and app-store notes

Source host: https://bayzathelp.zendesk.com/hc/en-gb (Bayzat's own Zendesk help centre). The help centre has 19 top-level categories (Who are we, Implementation and Onboarding, Insurance, Newsfeed, Insights, Studio, Employee Records, Company, Company Expenses, Company Surveys, Attendance, Time Off, Payroll, Performance Management, Knowledge Hub, General Settings, Employee Benefits, ATS, Partnerships). Category pages list article titles; I read 10 articles in full (extracted). Titles alone are evidence that a feature exists, but I have not read those articles.

| # | Feature | What the source says | Tier | Source | Conf |
|---|---|---|---|---|---|
| 16.1 | Custom roles | "Custom Roles feature allows admins to create roles from scratch by selecting from a wide range of permission policies" (released Jan 2025) | n/s | /articles/33671021000465-Feature-release-2025 | HC |
| 16.2 | Employee structures (groups) | "Organize employees into groups to easily manage their permissions" (Mar 2025) | n/s | same | HC |
| 16.3 | Attendance regularisation tickets | Employees raise tickets to edit attendance records (Mar 2025) | n/s | same; /articles/35470926025105 | HC |
| 16.4 | AI Reports (Mar 2025) and AI Dashboards (Jul 2025) | AI-generated reports; dashboards of multiple AI insights. Limits: dashboard unusable if the related module is not enabled; "Pre-built dashboards can only have new insights added. Existing insights can't be modified." | n/s | same; /articles/36749794201617 | HC |
| 16.5 | Leave encashment request | Employees request payment for unused paid leave (Jun 2025); also a leave-encashment ticket type | n/s | same | HC |
| 16.6 | Custom employee tickets | Aug 2025 | n/s | same | HC |
| 16.7 | Facial recognition enhancement | Oct 2025: "helps prevent proxy attendance" | n/s | same | HC |
| 16.8 | Bayzat PRO and HR management services | Apr 2025: "Hyper-localized HR solutions tailored for the UAE market" (a services offering; PRO = government-relations service). No detail read | n/s | same | HC |
| 16.9 | Hourly-rate overtime | "All Hours Worked" extra-hours rule (Settings > Time > Work Timings); Fixed Hourly Rate overtime policy (hours worked x rate); auto-calculated Time and Pay Adjustments approved by line manager or super admin | n/s | /articles/40241982073361 | HC |
| 16.10 | Bulk employee upload and update | Excel template; bulk update profile, work timing/office/workweek, biometric user IDs, trade licence, hire/departure dates, line managers; error report download | n/s | /articles/36824533837841 | HC |
| 16.11 | Payroll settings | Payroll components (allowances, variable pay, additions, deductions); social security contribution; company bank details; auto-generate payslips at month end (on/off); employees may download payslips (on/off); employees may edit bank/exchange-house details (on/off); daily wage calculation for proration, leave encashment, unpaid-leave deduction | n/s | /articles/37199572061457 | HC |
| 16.12 | Payroll approval flow | Settings > Approval Flow > Payroll Transactions | n/s | /articles/37199572061457 | HC |
| 16.13 | Payroll close and reports | Close payroll when unpaid total is AED 0.00 per currency tab; reports: Payroll, Leave Salary, Attendance Adjustments, Expenses, Loans, Air Tickets, Manual Adjustments | n/s | /articles/37199572061457 | HC |
| 16.14 | Air ticket requests and policies | Air ticket request flow reviewed into payroll; Air Ticket Policies in Company settings | n/s | /articles/37199572061457; /articles/48547299043857 | HC |
| 16.15 | Policies assignable per employee | Leave policy, leave salary policy, leave encashment policy, loan policy, days-in-lieu, attendance deduction policy, air ticket policy | n/s | /articles/48547299043857 | HC |
| 16.16 | Custom fields on employee profile | "Custom Fields ... Additional Data" | n/s | /articles/48547299043857 | HC |
| 16.17 | Dependants on employee profile | Add dependants | n/s | /articles/48547299043857 | HC |
| 16.18 | Work profile fields | Biometric device user ID, workweek, residency-visa issue location, trade licence, MOL personal number, work timing, office, additional check-in/out offices, reports-to | n/s | /articles/48547299043857 | HC |
| 16.19 | Multiple workweeks, multiple office locations, departments, projects/clients | General-settings articles | n/s | General settings category | HC (title only) |
| 16.20 | Payroll payment channels | Payroll category sections: Lulu Exchange, Transfermate, Saudi Awwal Bank (SAB), Mudad, "Bayzat Payment Solution", Accounting Integration | n/s | Payroll category | HC (title only) |
| 16.21 | Timesheets | "How to record and view daily tasks using Timesheets"; "Static Attendance" settings | n/s | Attendance category | HC (title only) |
| 16.22 | Hourly leave policy; working-day vs calendar-day policies; probation restriction; accrual policies | Time-off article titles | n/s | Time Off category | HC (title only) |
| 16.23 | 360 reviews | Peer nominations; configurable rating scale; AI survey generation prompts; scoring and calibration | n/s | Performance category | HC |
| 16.24 | 360 scoring and calibration | Section weights, reviewer-group weights (self, peer, line manager) totalling 100%; minimum responses; redistribute or exclude missing groups; HR adjusts scores, "Adjusted" flag, activity history; visible to HR until published; only Super Admin or Performance Manager | n/s | /articles/53272867703441 | HC |
| 16.25 | Catch-ups | Record, view as manager, link to performance and goals | n/s | Performance category | HC (title only) |
| 16.26 | Hiring Management details | Career page and brand, hiring plan and jobs, CRM and candidate management, AI Note Taker and feedback, interview scheduling, offer management, HRMS onboarding handoff | n/s | ATS category | HC (title only) |
| 16.27 | Newsfeed and dashboard | Company announcements, posts with target audience, scheduled posts, employee newsfeed; dashboard shows upcoming events and document expiries | n/s | Newsfeed category | HC |
| 16.28 | Insights reports | AI Dashboards, AI Reports, scheduled automated report delivery, report request checklist, monthly usage report | n/s | Insights category | HC |
| 16.29 | Knowledge Hub spaces | Spaces with permissions, sharing with employees, cross-links, comments | n/s | Knowledge Hub category | HC |
| 16.30 | Wellness Hub | Wellness points from steps, distance and heart rate via Apple Health (iOS listing); "Perks by Bayzat" | n/s | iOS listing; Benefits category | APP / HC |
| 16.31 | Insurance operations in app | eCards, upload insurance card, add/remove members, pre-authorisation guide, online doctor (UAE and KSA variants), prescription refill, pharmacy, book doctor appointments, health insurance assistant | n/s | Insurance category | HC (title only) |
| 16.32 | Trade accounts | "Trade Accounts" section under Company Expenses (Accounts Payable) | n/s | Company Expenses category | HC (title only) |
| 16.33 | Company documents | Store and track company documents | n/s | Company category | HC (title only) |
| 16.34 | Workflow building blocks | Events and event types, criteria, actions, "Outgoing Integration Action" (call external systems) | n/s | Studio category | HC (title only) |
| 16.35 | MFA activation | Activate, log in with, deactivate multi-factor authentication articles | n/s | Implementation category | HC |
| 16.36 | Partner services marketplace | Help-centre Partnerships category: Corporate Services, Accounting Services, Cloud Software Solutions, HR Consulting; partners named Gotsdone, Mazeed, Taqnyat (communications API), Scope Solutions, Scaliify | n/s | Partnerships category | HC (title only) |
| 16.37 | Mobile app change log | v18.1.0: "My Adjustments", admins manage pay adjustments including recurring from the app, attendance records show edited check-ins, more work locations for Saudi Arabia; v18.2.0: new attendance manager screens, Loan Requests; v18.3.x: Wellness Hub, Timesheets, Letter Requests, Business Card, Expense Cards | n/s | apps.apple.com listing | APP |
| 16.38 | Mobile languages | English and Arabic | n/s | apps.apple.com listing | APP |
| 16.39 | Leave approval hierarchy setup; leave salary (2024) | Jan 2024 releases | n/s | Feature release-2024 | HC |
| 16.40 | ATS integration with the HR platform (Feb 2024) and Bayzat AI launch (Feb 2024) | Releases | n/s | Feature release-2024 | HC |
| 16.41 | Digital business card | "create and share your digital business card, complete with a QR code or URL... save your information as a vCard" (Jun 2024) | n/s | Feature release-2024 | HC |
| 16.42 | Knowledge Hub granular permissions | "access at the folder, sub-folder, page or file levels" (Dec 2024) | n/s | Feature release-2024 | HC |
| 16.43 | Insurance AI Assistant; task tool; automation of repetitive tasks | Jul, Nov, Sep 2024 releases | n/s | Feature release-2024 | HC |
| 16.44 | Announcement deletion; employee IDs in performance report | May and Mar 2024 | n/s | Feature release-2024 | HC |

## 17. Integrations list (from /integrations/all, 80+ stated)

Finance and payments: Xero, QuickBooks, Tally, Lulu Exchange, SAB, TransferMate. AI: OpenAI, Google Gemini, Anthropic, Grok, Mistral, Perplexity. HR and attendance: ZKTeco, eSSL, BioMax, Identix, Mantra, Realtime Biometrics, Suprema, Matrix, SecuGen, Workable, BambooHR. Productivity: Slack, Microsoft Teams, Gmail, Outlook, Discord, Zoom, Webex, Azure, BigQuery, Google Drive, Dropbox, Box, Airbase, Google Sheets, Google Workspace Admin, Google Docs, Asana, Line, ClickUp, Monday.com, Miro, Jira, Linear, Google Tasks, Trello, Notion, Calendly, Google Calendar, Zoho Calendar, Telegram, WhatsApp Business Cloud, Twilio, Freshdesk, Zendesk, Zoho Desk, Toggl, Clockify. CRM: Salesforce, Zoho CRM, Freshworks CRM, HubSpot. ERP: SAP, NetSuite, Workday, Microsoft Dynamics, ERPNext. Compliance (Saudi Arabia): GOSI, Mudad, Muqeem. Health: Sukoon, Salama, Medgulf, NAS, 800 Pharmacy, Trudoc, Apple Health, Google Health Connect, Garmin Connect.

Page statements: "Bayzat offers native integrations with core systems like accounting platforms, biometric attendance devices and government portals, and lets you build custom connections to other tools using Bayzat Studio apps and workflows." and "Integration availability depends on your Bayzat plan, so speak to the Bayzat team for specifics." (https://www.bayzat.com/integrations/all). So plan tiers exist but are not published.

## 18. Plans and pricing (public figures only)

Bayzat publishes no price list. What exists, quoted exactly:

| Item | Exact statement | Source | Tier of evidence |
|---|---|---|---|
| Price page | https://www.bayzat.com/pricing returns HTTP 404 ("Oops, the page you are looking for does not seem to be here."), retrieved 2026-11-30 | /pricing | Bayzat site |
| Home-page FAQ on cost | "Bayzat offers flexible pricing based on your company size, modules needed, and specific requirements." "Some companies start with our Core HR and Payroll bundle". "We also offer modular pricing, so you only pay for the features you need and can add modules like Benefits, Talent Management, or Finance as you grow. To get an accurate quote tailored to your business needs, book a free consultation with our team." | https://www.bayzat.com/ (FAQ) | Bayzat site |
| Apps and Studio | Verbatim (directQuote): "The LMS comes with the Bayzat Studio bundle, which is priced to your company size and the tier you choose, so you only pay for what you need. Book a short demo and our team will give you an accurate quote for your headcount." and "That one bundle unlocks every app in the marketplace, plus Bayzat Studio to customise how they work." | https://www.bayzat.com/learning-management-system-software (same wording on the other app pages) | Bayzat site |
| Integrations | "Integration availability depends on your Bayzat plan, so speak to the Bayzat team for specifics." | https://www.bayzat.com/integrations/all | Bayzat site |
| AI features | "Bayzat's AI Assistant and Knowledge Hub are built into the core product, not sold as add-ons." | https://www.bayzat.com/blog/payroll-software-bayzat/ (published 2026-05-25) | Bayzat blog |
| AWS Marketplace | Product "Bayzat Work-Life Platform". Contract options: 12, 24 ("save up to 55%") and 36 months ("save up to 73%"). The only price rendered: table "12-month contract", dimension "Bayzat Platform", column "Cost/12 months", value "$7.35". The page text says "You buy the Bayzat Platform on a per-user basis under a contract commitment. Pricing scales with the number of Seats". Biometric integration costs "are billed separately". Figures for 24 and 36 months were not rendered. | https://aws.amazon.com/marketplace/pp/prodview-7dxp2uti4ahqy | Primary (vendor listing on AWS) |
| Interpretation of $7.35 | The column header says "Cost/12 months" but the description says per seat; a competitor (greytHR) reads it as $7.35 per employee per month for 12 months, $6.60 for 24 and $5.90 for 36. I could verify only the $7.35 figure and the per-seat basis; the 24/36-month figures are secondary and unverified | greytHR blog (below) | Secondary, competitor-authored |
| Capterra | Page scraped 2026-11-30 shows "Contact vendor for pricing". A search-result snippet for the same URL says "Starting price $8.00 Per User, Per Month". The two conflict; the scrape is the more direct read, the snippet is unverified | https://www.capterra.com/p/166098/Bayzat/ | Review site |
| Third-party estimates | "AED 55 to AED 95+ per employee per month" (OVI blog, 2026-06-29, estimate, source not given); "quote-based... no published rates" (SaaSrat, verified 2026-06-09); "3 unnamed tiers on request, not published ... No trial, no free plan, demo-only" (greytHR, a direct competitor, 2026-09-28) | OVI, SaaSrat, greytHR pages | Secondary |
| Plan names | None published. Only evidence of tiers: "the tier you choose" (app pages), "depends on your Bayzat plan" (integrations), greytHR's "3 unnamed tiers". The names "Business" and "Enterprise" do not appear on any Bayzat page I read | various | Not found |

Implication for comparison: any claim about "what Bayzat's Basic plan includes" cannot be sourced. The only sourced facts are that pricing is per seat, by module, quote-based, tiered, with devices and insurance billed separately.

## 19. Explicit "does not do" or "needs a third party" statements

| # | Statement | Source | Who says it | Confidence |
|---|---|---|---|---|
| 19.1 | Biometric device integration costs "including third-party services, equipment, or related expenses, are billed separately" and are not in the per-seat fee | AWS Marketplace listing | Bayzat (listing) | Primary |
| 19.2 | Insurance is brokered: Bayzat "partners with leading medical insurance providers"; cover is carried by insurers (Sukoon, Salama, Medgulf, NAS named in integrations) | /health-insurance; /integrations/all | Bayzat | Primary |
| 19.3 | Corporate cards are Mastercard; global accounts are "powered by J.P Morgan Bank"; salary payments route through Lulu Exchange, Transfermate, Saudi Awwal Bank, Mudad | /corporate-cards; /cross-border-payments; payroll help category | Bayzat | Primary |
| 19.4 | Accounting is done by integration, not in Bayzat: "creates journal entries"; QuickBooks, Xero, Tally named. No general ledger or accounts receivable page (the AR link is a 404) | /payroll; /features | Bayzat | Primary |
| 19.5 | Custom apps beyond the marketplace: "Bayzat Solution Engineering team for custom app design"; "Team scopes custom builds with you for bigger needs"; "If a country is not available yet, Bayzat builds it on Studio" | /bayzat-apps; /payroll-tax-calculator-software | Bayzat | Primary |
| 19.6 | AI Dashboards: "If the related module is not enabled, you won't be able to use the dashboard"; pre-built dashboards cannot have existing insights modified; "Save and Build Dashboards ... (Coming Soon)" | help article; /ai-reporting | Bayzat | Primary |
| 19.7 | 360 scoring: only Super Admin or Performance Manager; draft visible to HR only until published; scores only after cycle launch | /articles/53272867703441 | Bayzat | Primary |
| 19.8 | Bulk upload is Excel-template based with strict rules (no added rows/columns, values only, date format) | /articles/36824533837841 | Bayzat | Primary |
| 19.9 | Statutory coverage is UAE and KSA. Bayzat pages name UAE, KSA, and customers in Qatar and Kuwait, but only UAE (WPS, EOSB, DEWS, Emiratisation tracking) and KSA (GOSI, Mudad, Muqeem, EOS) statutory features are documented | /ar/ksa; blog | Bayzat (by omission); greytHR says "statutory coverage stops at UAE/KSA" | Primary (omission) plus competitor claim |
| 19.10 | No published public API or developer documentation found. Searches of bayzat.com and apitracker.io returned none ("We don't yet have enough API information for Bayzat"). Studio workflows have an "Outgoing Integration Action" (help-centre title) and integrations are by Bayzat build | searches; apitracker.io/a/bayzat | Absence of evidence | Not found (not proof of absence) |
| 19.11 | greytHR (competitor) claims: "no Nitaqat/Nafis in-product tracking; no documented Qiwa/Muqeem API; ... lifecycle gaps (no digital letters, no offer workflow); thin review footprint; no GDPR/PDPL claim; direct-sales-only distribution; no trial" | greytHR blog 2026-09-28 | Competitor | Weak. Contradicted in part by Bayzat's own pages: letter requests (/hr-letter-requests), Offer Management (ATS help category), Muqeem integration (/integrations/all), "Emiratisation Tracking" row on the blog payroll page. Treat as unverified |
| 19.11a | G2 (https://www.g2.com/products/bayzat-bayzat/reviews, 14 reviews, 4.6, pricing shown as "Contact Us") missing-feature remarks, verbatim: Carolyn A., People and Culture Manager, 2021-05-04: "Not being able to flick from one employee to the next without re-searching each time, also its lack of recruitment and performance management integration is a drawback Employee letter templates are not integrated"; Verified User in Financial Services, 2021-03-06: "No accounting system integrations, but do let us download in custom formats so we can upload it."; Bilal A., Accountant, 2021-06-07: "A bit stiff on the changes one can do to the platform, there should be some flexibility on basic things, like the kind of reports u can generate etc."; Abdulla J., Ops Manager, 2021-04-08: "Wish there were more customization options when it came to emails and notifications." Also hayley m., 2024-10-14: "Turn around time sometimes on requests for information"; Maria P., 2023-06-08: pricing "may not be suitable for ... smaller companies or startups". These 2021 remarks predate the ATS (Feb 2024 release), performance module, accounting integrations and letter requests now documented, so they are stale on those points | G2 | Reviewers | Review only, mostly dated |
| 19.12 | Capterra review (Ahmed M., CEO, 2026-08-24): "customer support response times can occasionally be slow during peak end-of-month hours. Also, some advanced custom reporting options could be improved to offer more flexibility" | Capterra | Reviewer | Review only (1 review) |
| 19.13 | Google Play reviews (3.5 stars, 935 reviews, 100K+ downloads): check-in screen stuck loading after an update; "chat support ... agent answering you after 5 hrs"; telemedicine "charged three times just to be able to talk to a doctor once"; "app crashes when I try to download" sick certificate | play.google.com listing | Reviewers | APP / review only |
| 19.14 | iOS reviews (4.6 stars, 35 ratings): "Worst Customer Service", "Unreliable app" | apps.apple.com listing | Reviewers | APP / review only |
| 19.15 | G2 via AWS Marketplace (14 reviews, 4.6): dislikes: "Turn around time sometimes on requests for information" (2024); "pricing structure may not be suitable for ... smaller companies or startups" (2023) | AWS Marketplace page | Reviewers | Review only |
| 19.16 | SaaSrat: "UAE and GCC focus only", "Pricing opacity", "Implementation cycles ... 4-12 weeks", "Learning curve for advanced features and occasional support delays" (Bayzat's own FAQ says 2-4 weeks) | saasrat.com | Aggregator | Secondary |
| 19.17 | Public statements that conflict: integrations "90+" (Studio page, blog) vs "80+" (integrations page); implementation "2-4 weeks" (Bayzat) vs "4-12 weeks" (SaaSrat) | various | | |

## 20. Counts and coverage

See the bottom of `2026-11-30-bayzat-sources.md` for pages read and gaps. Distinct-feature counts are in the final report and at the end of this file.

## 21. Totals

- Table rows in sections 1 to 16: 253 (counted with grep on this file).
- Rows that duplicate another row, are pointers, or are "not found" or listing-only entries: about 22 (9.13, 9.14, 10.8, 11.8, 12.2, 12.3, 13.10, 15.5, 7.13, 1.18, 5.19, 8.17, 16.4, 16.20, 16.27 to 16.29 and similar). Distinct features and capabilities documented: about 230.
- Of those, about 35 are known only from help-centre article titles (marked "title only"), 5 from marketplace-list names (11.7), and 4 from a single blog post (5.15 to 5.18). A reader should treat those as "exists, depth unknown" or "single source".
- Named integrations in section 17: 100+ names (page says 80+; other Bayzat pages say 90+).
- Public price points verified: one ($7.35, AWS Marketplace, 12-month contract, per seat). Plan names verified: none.

## 22. Reader's note: "a simple product with few features" (my interpretation, not a source statement)

Evidence from Bayzat's own site: the product page tree has about 40 product pages across Core HR, Talent, Payroll, Finance (cards, AP, cross-border), Insurance (group, individual, motor), Studio (workflows, apps, integrations, service desk, task manager) and AI (Knowledge Hub, reporting, assistant), plus 11 marketplace apps. The help centre has 19 categories. The mobile app is at version 18.3.x. Marketing claims are not usage evidence: I did not use the product, and several modules (video interviews, AI app builder, nutritionist chat) are described only in marketing copy. The honest reading is that Bayzat's breadth is large, its depth in places is unknown, its price and plan structure are undisclosed, and its reviews are few (Capterra 2, G2 14, iOS 35 ratings, Google Play 935 reviews at 3.5 stars). The sitemap page lists far fewer pages than the live navigation (it omits Studio, AI and apps pages), so it is stale and cannot be used as a completeness check.

