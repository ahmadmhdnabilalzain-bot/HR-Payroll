# Keka feature inventory (keka.com), UAE versus global

Retrieved: 2026-11-30 (Firecrawl served cached copies dated 2026-11-28 to 2026-11-30; page "modified" dates are in the sources file).
Companion file: `2026-11-30-keka-sources.md` (every URL, source IDs used below, blocked or empty pages).
British spelling. No marketing spin: claims are Keka's own claims unless tagged otherwise.

## How to read this document

Region tags (which Keka country site the page belongs to):

- **AE** = page on `keka.com/ae/...` (UAE site, `language: en-AE`). Counts as "offered to UAE customers" on Keka's say-so.
- **IN** = India page (page itself says India, or lists India statutory items such as PF, ESI, TDS).
- **US** = page on `keka.com/us/...` or text that is plainly US (50 states, W-2, Form 941).
- **GL** = root-domain page (`keka.com/<slug>`) that does not state a country. Keka serves the root as the India default (the homepage shows a banner "This keka site doesn't match your location ... India website"). A GL tag means "stated as a product capability, region availability not stated". It must NOT be read as "available in the UAE".
- **MEA** = page for Middle East and Africa or GCC without a UAE-specific statement.

Confidence tags:

- **DOC** = Keka product page, read via Firecrawl `query` extraction (a model summarised the page; quoted strings were copied by that model, not by me from raw HTML). Treat the wording as reliable, treat omissions as "not extracted", not "not on the page".
- **DOC-Q** = as DOC, and the line is a quote of Keka's own wording.
- **APP** = app store listing (Google Play).
- **REV** = review or aggregator site.
- **3P** = third party (competitor or listicle), unverified.
- **HELP** = help centre page (only the home page index was read).

Plan/tier column: Keka's public plan names are only visible on the **US** pricing page (Foundation, Growth, Pro, plus PSA Basic/Pro/Advanced and Hire Pro/Advanced). No plan names were stated on any UAE page. "Add-on" and "Pro" for integrations come from the marketplace page. "n/s" = not stated.

Headline finding for the comparison: the UAE site is real and specific for **payroll, compliance, attendance, leave, expense, compensation and ATS**. Keka's UAE-specific claims are listed in section 1. For almost everything else (performance, engagement, learning, helpdesk, PSA, onboarding, document management, workflows) the product exists globally but no UAE-specific wording was found.

---

## 1. UAE-specific claims (what Keka says is built for the UAE)

| # | Claim | Quote (exact) | Region | Source | Conf |
|---|---|---|---|---|---|
| 1.1 | WPS SIF file generation | "Generates bank-ready WPS SIF files" / "Generate salary information files (SIF) and payroll reports required for WPS salary transfers with built-in validations." | AE | S10, S11, S12 | DOC-Q |
| 1.2 | WPS validation of employee salary data | "validating employee salary data against WPS requirements" | AE | S11 | DOC-Q |
| 1.3 | Gratuity and end of service (EOSB) calculation | "Keka calculates end-of-service gratuity based on UAE labor law, nationality, employee tenure, and salary components." | AE | S11, S12 | DOC-Q |
| 1.4 | Gratuity liability tracked through employment | "Gratuity liabilities are tracked throughout employment and applied accurately during final settlements." | AE | S11 | DOC-Q |
| 1.5 | GPSSA pension contributions | "GPSSA employee and employer contributions are automatically calculated based on salary eligibility and statutory contribution rates." | AE | S11, S12 | DOC-Q |
| 1.6 | Emiratisation reporting | "reports live Emiratization ratios to MOHRE against your quota targets" | AE | S10 | DOC-Q |
| 1.7 | Visa/ID document expiry tracking | "tracks Emirates ID, residence visa, work permit, and labour card expiries for your expatriate workforce" | AE | S10 | DOC-Q |
| 1.8 | Mainland and free zone entities | "runs a separate payroll for each mainland and free zone trade licence on one platform" | AE | S10 | DOC-Q |
| 1.9 | Sick leave payout rules | "Apply UAE sick leave policies automatically with configurable payout rules and salary component calculations." | AE | S11 | DOC-Q |
| 1.10 | Annual leave salary advance | "Disburse annual leave salary advances on time" | AE | S11, S12 | DOC-Q |
| 1.11 | Air ticket entitlements | "Track employee air ticket entitlements for annual leave or exits and manage bookings from one centralized dashboard." | AE | S11, S12 | DOC-Q |
| 1.12 | Overtime to UAE law | "Overtime pay is calculated automatically based on working hours, overtime policies, and UAE labor law requirements." | AE | S12 | DOC-Q |
| 1.13 | Ramadan working hours | "applies your leave, overtime, and Ramadan hours automatically." | AE | S10 | DOC-Q |
| 1.14 | Payroll groups by nationality | "Create payroll groups by entity, project, pay type, or nationality" | AE | S11 | DOC-Q |
| 1.15 | Local data hosting claim | "Keep payroll data securely hosted within UAE infrastructure to meet regional data residency and security expectations." | AE | S11 | DOC-Q |
| 1.16 | Named payroll experts and parallel runs | "parallel payroll runs so your first payroll runs accurately"; "named CSMs, periodic health checks, executive reviews, and strict SLAs" | AE | S11 | DOC-Q |
| 1.17 | 120+ biometric devices | "Syncs with 120+ biometric devices in real time" | AE | S10 | DOC-Q |
| 1.18 | Geofenced check-ins, offline kiosks | "geofenced check-ins and offline kiosks" | AE | S10 | DOC-Q |
| 1.19 | 24x7, 12-hour, demand-based shifts | "Rosters 24×7, 12-hour, and demand-based shifts" | AE | S10 | DOC-Q |
| 1.20 | GCC leave compliance | "Ensure compliance in all GCC countries, including payouts for sick, annual leave, and more." | GL (page text targets UAE/GCC) | S33 | DOC-Q |
| 1.21 | GCC labour law alignment (attendance) | "align with GCC labor laws." | AE | S18 | DOC-Q |

Not found anywhere in the UAE pages read: Arabic or RTL interface, GOSI/Mudad/Qiwa (Saudi), PIFSS (Kuwait), AED price, VAT on expenses, Emirates ID scan/OCR, MOHRE work-permit integration (only "reports Emiratization ratios"), named UAE banks for WPS, UAE bank file formats beyond SIF, Dubai/Abu Dhabi data-centre names. See section 15.

**Conflict to flag:** the UAE payroll page claims payroll data is "hosted within UAE infrastructure" (S11), but the UAE security page names only "Microsoft Azure and Amazon AWS" with no region and says nothing about UAE residency (S17). Treat UAE residency as an unverified marketing claim until a contract or DPA/sub-processor list confirms it (`/ae/sub-processors` and `/ae/data-protection-addendum` exist but were not read).

---

## 2. Core HR / HRIS

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Employee profiles | Complete employee records, "a living profile of every employee" | n/s | GL | S20, S21 | DOC |
| Org chart | Teams and reporting lines mapped | n/s | GL | S20 | DOC |
| Multi-entity, multi-location | Several legal entities and sites in one account | Add-on "Payroll for Multiple Legal Entities" (US pricing) | GL, AE (payroll groups by entity) | S20, S11, S16 | DOC |
| Employee lifecycle timeline | Every employee's timeline visible, onboarding to exit | n/s | GL | S20 | DOC |
| Workflows and automations | Automations to keep HR processes consistent | "Workflow Automation" is Hire Advanced tier for hiring (US) | GL | S20, S21 | DOC |
| Audit-ready records | Records, approvals, policies kept audit ready | n/s | GL | S20 | DOC |
| Document generation and filing | Offer letter, contract, policy, relieving letter, promotions, appraisals, transfers, tax documents | n/s | GL | S20 | DOC |
| Visa and Emirates ID document store | "visa and Emirates ID documents in one place" | n/s | AE | S10 | DOC-Q |
| Employee self-service portal | Payslips, leave, documents, personal details | n/s | GL, AE (payslips) | S20, S11 | DOC |
| Manager self-service | Requests routed to responsible manager; team pulse | n/s | GL | S20 | DOC |
| Role-based access and permissions | "Access and permissions"; custom roles (Hire Advanced) | n/s | GL, AE | S21, S16 | DOC |
| Custom reports and dashboards | Reports "that land in your inbox" | Hire: Standard (Pro) vs Custom (Advanced) | GL | S21, S16 | DOC |
| Shared leave/holiday calendar | Shared leave calendar | n/s | AE | S33 | DOC |
| Announcements, employee directory, birthdays/anniversaries | Mobile app features | n/s | GL | S40 | APP |
| Employee profile sync with identity providers | Azure AD sync; Okta, JumpCloud, OneLogin listed | Marketplace: "Free" | GL | S39 | DOC |
| Background verification integrations | Checkr, SpringVerify, cFIRST, InstaVeritas, Hirestar, Certn, Verified First, ClearChecks, KonnectNXT, Helloverify | Several marked "Pro" | GL (many India-focused) | S39 | DOC |
| HR analytics (MEA page) | Headcount growth, attrition by tenure/comp/performance/location/exit reason, attendance trends, pulse scores | n/s | AE | S31 | DOC |
| People analytics | Centralised analytics; "People Analytics" listed under Growth plan (US) | Growth (US) | GL, US | S21, S16 | DOC |
| Keka AI "ask your people data" | Plain-English questions on headcount, attrition, comp, compliance; answers cited to the record | n/s | GL | S22 | DOC |

## 3. Onboarding and offboarding

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Pre-boarding and candidate portal | Branded candidate portal; pre-joining engagement | Hire Pro (US) | GL | S36, S16 | DOC |
| Document collection | Collect documents before day one | Hire Pro | GL | S36, S16 | DOC |
| Task checklists (IT, HR, Finance) | Cross-team onboarding checklists | n/s | GL | S36 | DOC |
| Buddy assignment | New-hire buddy | n/s | GL | S36 | DOC |
| Automated check-ins | Scheduled check-ins with new hires | n/s | GL | S36 | DOC |
| Digital signatures | In-product e-sign of offers; DocuSign, TRUESigner ONE listed | TRUESigner "Pro" | GL | S36, S39 | DOC |
| Policy acknowledgements | New hires acknowledge policies | n/s | GL | S36 | DOC |
| Compliance tracking at onboarding | "Compliance Ready" | n/s | GL | S36 | DOC |
| Role- and department-specific workflows | Onboarding variants | n/s | GL | S36 | DOC |
| AI onboarding assistant | Answers onboarding questions, surfaces pending tasks | n/s | GL | S22 | DOC |
| Offboarding / exit | "Joining or leaving, every step has a checklist"; final settlement with gratuity (UAE) | n/s | GL, AE (gratuity at exit) | S21, S11 | DOC |
| Air ticket on exit | Air ticket entitlement on exits | n/s | AE | S11 | DOC-Q |

Gap: no UAE page on exit clearance, labour-card cancellation, visa cancellation, or Emirates ID cancellation workflows was found.

## 4. Time off and leave

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Leave types, accruals, carry forward | Configurable policies | n/s | GL, AE | S33, S19 | DOC |
| Leave policies by team/role/location | Different policies per group | n/s | GL | S33, S19 | DOC |
| Approval workflows and unified inbox | Approve or reject several requests at once | n/s | AE | S33, S18 | DOC |
| Leave balances visible to employees | Real-time | n/s | GL | S19 | DOC |
| Compensatory offs, WFH, on-duty requests | Mobile app dashboard | n/s | GL | S40 | APP |
| Slack and MS Teams integration | Leave actions in chat | Marketplace "Free" | GL | S33, S39 | DOC |
| Google Calendar out-of-office sync | Auto update | n/s | GL | S33 | DOC |
| Leave to payroll sync | Leave data flows to payroll | n/s | AE | S33, S18 | DOC |
| GCC leave payouts | Sick and annual leave payouts "in all GCC countries" | n/s | GL (UAE/GCC text) | S33 | DOC-Q |
| Sick leave payout rules (UAE) | See 1.9 | n/s | AE | S11 | DOC-Q |
| Annual leave salary advance (UAE) | See 1.10 | n/s | AE | S11 | DOC-Q |
| Public holiday and state leave policy library | India-state compliance content (leave policy by state, holiday lists) | free content | IN | S05 sitemap | DOC (index only) |

## 5. Attendance, time tracking, shifts, geo

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Web, mobile and device clock-in | Clock in on mobile, web, "integrated devices" | n/s | GL, AE | S19, S31b | DOC |
| GPS and geo-fencing | "Capture attendance ... with GPS and geo-fencing"; works "even through network issues" | n/s | AE | S31b | DOC-Q |
| Selfie and location on remote clock-in | Location tag and selfie | n/s | GL | S40 | APP |
| Biometric device sync | "120+ biometric devices" (UAE); "200 biometric devices" (older listicle) | n/s | AE (120+) | S10, S15 | DOC-Q |
| Kiosk mode (offline) | "offline kiosks"; "Kiosk and biometric devices integration for blue-collar employees" | n/s | AE | S10, S18 | DOC |
| Shift scheduling | Regular, flexible, hourly shifts; add and swap shifts | "Advanced Shift Scheduler" add-on under Growth (US) | AE, US | S18, S16 | DOC |
| Shift roster and rotation | Shift roster, rotation, multiple shifts | Add-on | US | S16 | DOC |
| 24x7, 12-hour, demand-based rosters | See 1.19 | n/s | AE | S10 | DOC-Q |
| Attendance rules per group | Unique rules per group | n/s | AE | S18 | DOC |
| Regularisation, WFH, overtime and remote clock-in approvals | Central approval inbox | n/s | AE | S18 | DOC |
| Overtime and deviation calculation | Policy-driven | n/s | GL, AE | S19, S12 | DOC |
| Timesheets against projects/tasks | Time logging with policy rules | PSA Basic (US) | GL | S19, S16 | DOC |
| AI attendance anomaly flags | "flags attendance irregularities, like a missed clock-out, before they reach payroll" | n/s | GL | S22 | DOC |
| Attendance to payroll sync | Real-time | n/s | AE | S11 | DOC |
| Automatic distance calculation | Travel distance for fuel claims | Add-on (US) | US | S16 | DOC |
| Attendance clock-ins converted to mileage | Travel records from clock-ins | n/s | AE | S14 | DOC |
| Mobile app: attendance logs, "multiple irregularities" alerts | App reviewers report false alerts | n/s | GL | S40 | APP |

## 6. Payroll (global, India statutory, UAE)

### 6a. UAE payroll (AE pages)

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| WPS SIF export | See 1.1 | n/s | AE | S11, S12 | DOC-Q |
| GPSSA | See 1.5 | n/s | AE | S11, S12 | DOC-Q |
| Gratuity and EOSB | See 1.3 | n/s | AE | S11, S12 | DOC-Q |
| Overtime pay to UAE law | See 1.12 | n/s | AE | S12 | DOC-Q |
| Pre-approval compliance checks | "Automated checks identify missing statutory deductions, incorrect salary components, or policy conflicts before payroll approval." | n/s | AE | S12 | DOC-Q |
| Audit-ready payroll records | Payroll history, employee records, compliance reports retained | n/s | AE | S12 | DOC-Q |
| Auto statutory updates | "updating statutory rules, deductions, and labor law policies automatically" | n/s | AE | S12 | DOC-Q |
| Payroll groups | By entity, project, pay type, nationality | n/s | AE | S11 | DOC-Q |
| Multi-entity payroll dashboard | Status, payouts, compliance records across entities | n/s | AE | S12 | DOC |
| Payslips, payroll history for employees | ESS | n/s | AE | S11 | DOC |
| AI payroll error checks | "Catch incorrect hours, missing deductions, and outliers before you run payroll" | n/s | AE | S11 | DOC-Q |
| ERP and accounting integration | "Sync payroll with ERPs and accounting systems" (no named ERP on the payroll page) | n/s | AE | S11 | DOC |
| Payroll analytics | Cost compare, forecast, scenario planning, benchmark (no UAE wording) | n/s | AE | S13 | DOC |
| Expense reimbursement in payroll | Approved claims sync to payroll or off-cycle | n/s | AE | S11, S14 | DOC |
| Payroll analytics: planned vs actual comp cost | Budget forecasting | n/s | AE | S11 | DOC |
| Local payroll specialists | Named CSMs, SLAs | n/s | AE | S11 | DOC-Q |
| `/ae/payroll-processing` | Page loads but extraction returned no body text (title: "WPS-Ready Payroll Processing Software for UAE") | n/s | AE | S10b | gap |

### 6b. India statutory payroll (India page only)

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| PF with ECR-ready reports | Provident fund | n/s | IN | S27 | DOC |
| ESI computation and reporting | Employee state insurance | n/s | IN | S27 | DOC |
| Professional tax across states | State PT | n/s | IN | S27 | DOC |
| TDS and quarterly returns | Income tax at source | n/s | IN | S27 | DOC |
| Form 130 / Form 16 and income-tax reports | Year-end tax forms | n/s | IN | S27 | DOC |
| Labour Welfare Fund | State LWF | n/s | IN | S27 | DOC |
| India compliance library | Shops and establishment acts, minimum wages by state, public holidays, forms (PF, ESI, gratuity, PT registration), POSH | free content | IN | S05, S07 | DOC (index only) |
| EPFO compliance page | `keka.com/epfo-compliance` | n/s | IN | S07 | not read |

### 6c. Global and US payroll (not UAE)

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| US payroll with federal/state/local tax filing | "Foundation plan runs core HR, time off, attendance and payroll with federal and state tax filing" | Foundation | US | S16 | DOC-Q |
| Direct deposit, weekly/biweekly/monthly/on-demand pay | "Keka includes direct deposit, weekly, biweekly, monthly and on-demand pay schedules" | Foundation | US | S16 | DOC-Q |
| US payroll in all 50 states | Multi-state withholding, SUI | n/s | US | S25 | DOC |
| W-2/941 | Referenced in FAQ context | n/s | US | S16 | DOC |
| Payroll for multiple legal entities | Add-on | Growth add-on | US | S16 | DOC |
| Global payroll for subsidiaries, EOR | Listed on India payroll page; no country list found | n/s | GL | S27 | DOC |
| Maker-checker validation, approval before processing, role-based access | Payroll controls | n/s | IN | S27 | DOC |
| Off-cycle runs, corrections without re-running cycle | Generic | n/s | IN | S27 | DOC |
| Pay structures: components, allowances, deductions, bonuses | Generic | n/s | IN | S27 | DOC |
| Multi-entity structure view | Generic | n/s | IN | S27 | DOC |
| Payroll in Philippines, Saudi, Kuwait, Oman, Bahrain, Qatar | Country sites exist (`/ph`, `/sa`, `/kw`, `/om`, `/bh`, `/qa`) with `payroll-software`, `payroll-processing`, `payroll-compliance`, `payroll-analytics`, `expense-management-software`, `compensation-planning-software` pages | n/s | per country | S05, S06, S07 | listed only; not read |
| Loans and salary advances | `keka.com/employee-loans-salary-advances` | n/s | GL | S07 | listed only; not read |
| Employee finances | `keka.com/employee-finances` | n/s | GL | S07 | listed only; not read |
| Payslip generator and salary calculators | Free tools | free | GL, US | S05 | listed only |
| Jify (on-demand salary access), Hofy, fi money, Zaggle | Marketplace financial-wellness/benefit tie-ins | Jify "Pro" | IN-leaning | S39 | DOC |

## 7. Expenses and travel

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Expense claims with policy rules | By band, department, location, leadership level | n/s | AE, GL | S14, S26 | DOC |
| Multi-level approvals | By role, department, expense type | n/s | AE | S14 | DOC |
| Category spend locks | Per category | n/s | AE | S14 | DOC |
| Policy breach detection | Before approval | n/s | AE | S14 | DOC |
| Mileage and field expenses | Predefined mileage rates | n/s | AE | S14 | DOC |
| Travel advances and settlements | Advances routed by entity/cost centre/limit | n/s | AE | S14 | DOC |
| Receipt scanning, OCR | "AI-powered mobile scanning" | n/s | AE | S14 | DOC |
| Mobility (ride) expense reconciliation | Ride platforms | n/s | AE | S14 | DOC |
| Payroll-native reimbursement, off-cycle payout | Sync | n/s | AE | S14 | DOC |
| Accounting integrations | SAP, QuickBooks, Xero; "mapped GL codes" | n/s | AE | S14, S26 | DOC |
| Bulk approve on mobile | Managers | n/s | AE | S14 | DOC |
| Keka Traveldesk (MyBiz) | Travel booking | Marketplace "Pro" | IN-leaning | S39 | DOC |
| Zaggle flexi benefits, Plum insurance | Benefits tie-ins | Free; Plum "Keka API access required" | IN | S39 | DOC |

Not found: AED, VAT, corporate cards, per diem by country, Arabic receipts.

## 8. Performance, OKR, 360, one-on-ones

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Goals and OKRs | AI-recommended goals | n/s | GL | S24 | DOC |
| Review cycles | Simple, complex or fully custom; templates | n/s | GL | S24 | DOC |
| Continuous feedback | `keka.com/continuous-feedback` | n/s | GL | S07 | listed only |
| 360-degree reviews | Page exists; "360 degree review" | n/s | GL | S15, S06 | listed only |
| One-on-ones | Agendas, action items captured; MS Teams/Zoom check-ins | n/s | GL, AE page exists | S24, S39 | DOC |
| Career paths and growth plans | Curated paths | n/s | GL | S24 | DOC |
| Calibration: 9-box grid, bell curve | Rating normalisation | n/s | GL | S24 | DOC |
| Skills management | `keka.com/skills-management-software` | n/s | GL | S06 | listed only |
| AI performance conversations | Meeting set-up, agenda, empathetic feedback | n/s | GL | S24 | DOC |
| AI "goals drifting" flag | Marked COMING SOON on Keka AI page | n/s | GL | S23 | DOC-Q |
| Compensation planning | Budgets, pay bands, benchmarks by role/level/geography/industry, pay-gap checks, total rewards statement, per-department cycles, import own survey data, approved changes flow to payroll | n/s | AE | S28 | DOC |
| Bonus, variable pay and incentive planning | Modelling and allocation | n/s | AE | S28 | DOC |

Review-site complaint (category page, not Keka-only): "Rigid performance review templates and inflexible workflows" (S42).

## 9. Recruitment and ATS (Keka Hire)

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Requisition management and approvals | Raise and approve requisitions | Hire Pro | AE, US | S29, S16 | DOC |
| Custom hiring stages | Per job | Hire Pro | US | S16 | DOC |
| AI job descriptions | Role-aware | Hire Pro | GL, US | S35, S16 | DOC |
| Internal job board, employee referrals, social referrals | Referral database | Hire Pro | US | S16 | DOC |
| Basic career portal | Candidate profiles and CV upload | Hire Pro | US | S16 | DOC |
| Career portal customisation | Role-specific career pages | Hire Advanced | US | S16 | DOC |
| Resume parsing | Extract contact, skills, experience | Hire Pro | US | S16 | DOC |
| Chrome sourcing extension | Pull LinkedIn profiles | Hire Pro | US | S16 | DOC |
| Interview scheduling | Calendar integration; AI panel scheduling across time zones | Hire Pro | AE, GL | S29, S35 | DOC |
| Candidate tags, talent pools | Up to five pools (Pro), unlimited (Advanced) | Pro / Advanced | US | S16 | DOC |
| Interview scorecards | Structured | Hire Pro | AE, US | S29, S16 | DOC |
| Candidate Kanban | Pipeline board | n/s | AE | S29 | DOC |
| Tech assessment | Pre-employment tests; Mettl, HackerEarth, Xobin integrations | Hire Advanced (integrations) | AE, US | S29, S16, S39 | DOC |
| Candidate CV-JD match score | AI ranking | Hire Advanced | US | S16 | DOC |
| AI screening interview | Structured AI-led interview with transcripts and scores; Screeners AI listed "Pro" | n/s | GL | S35, S39 | DOC |
| AI follow-ups and pipeline-risk alerts | Nudges interviewers | n/s | GL | S35 | DOC |
| Candidate experience survey | Candidate rates process | Hire Pro | US | S16 | DOC |
| Email templates | Customisable | Hire Pro | US | S16 | DOC |
| Standard and custom hiring reports | Dashboards | Pro / Advanced | US | S16 | DOC |
| Hiring analytics | Funnel, offer acceptance, 90-day performance, early attrition | n/s | GL | S35 | DOC |
| Headcount planning | Tied to org structure | n/s | GL | S35 | DOC |
| Internal mobility suggestions | "Your next candidate might already be on your payroll" | n/s | GL | S35 | DOC |
| Offer letters and approval | Templates, auto salary breakup, documents and payslips requested before offer | Hire Pro | AE, US | S34b, S16 | DOC |
| Job-board integrations | LinkedIn, Naukri, Indeed, Glassdoor, Monster, Dice, XING, TotalJobs, CareerBuilder, Craigslist, Bayt, Dr.Job | Hire Advanced; marketplace "Free" | GL; Bayt is the only Gulf-oriented board named | S16, S39 | DOC |
| Video interviews | Zoom, Google Meet, Teams | Hire Advanced | US | S16 | DOC |
| Email and calendar integration | Gmail, Outlook, Google Calendar, Outlook 365 | Hire Advanced | US | S16 | DOC |
| Talent sourcing | `keka.com/talent-sourcing`, `screening-interviews`, `candidate-experience-software`, `opportunity-management-software` | n/s | GL | S06, S07 | listed only |

Gap: UAE ATS page contains no UAE-specific statements, and no Emirates ID / visa / labour-card pre-hire steps.

## 10. Engagement, recognition, surveys

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Peer and values-based recognition, awards | Rewards and Recognition | Add-on ("Rewards and Recognition" on US pricing) | GL | S32, S16 | DOC |
| Pulse surveys | `keka.com/pulse-surveys`; pulse scores by theme | n/s | GL | S32, S31 | DOC |
| Recognition insights, communication and inclusion | Listed headings | n/s | GL | S32 | DOC |
| Employee wellness | `keka.com/us/employee-wellness-software` | n/s | US | S05 | listed only |
| AI engagement signals | Marked COMING SOON | n/s | GL | S23 | DOC-Q |
| Empuls, Raha Insure, Onsurity | Marketplace partners | Free | GL | S39 | DOC |

## 11. Learning (Keka Learn)

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Course creation, upload, AI-generated content | Quizzes, videos, flashcards | Add-on "Learning Management" | GL | S37, S16 | DOC |
| AI course recommendations from skill gaps | Performance-triggered paths | Add-on | GL | S37 | DOC |
| Compliance course library | Auto-assign by role and location, renewals, audit-ready reports | Add-on | GL | S37 | DOC |
| Third-party LMS content | Udemy, VioletLMS, Abara, Disprz, Skills Caravan | Free | GL | S39 | DOC |

## 12. Helpdesk, documents, letters, workflows

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| HR helpdesk and ticketing | Routing, auto-classification, escalation, multi-department | Add-on ("Helpdesk" under Growth, US) | GL, US text | S25, S16 | DOC |
| SLA management and dashboards | First-response and resolution SLAs per category | Add-on | GL | S25 | DOC |
| 50+ pre-built request types | Catalogue | Add-on | GL | S25 | DOC |
| AI helpdesk agent | Policy-grounded answers; completes tasks (apply leave, get documents) | n/s | GL | S25, S23 | DOC |
| Document management and letters | `keka.com/employee-document-management`, `/ae/employee-document-management` | n/s | GL, AE | S06, S10 | listed; body not read |
| E-signature | See section 3 | Marketplace | GL | S39 | DOC |
| Approval workflows and unified inbox | Mobile and web | n/s | GL, AE | S18, S33 | DOC |
| Workflow automation | Triggers on approvals | Hire Advanced for hiring | GL | S19 | DOC |
| Custom fields, roles | Custom roles listed under Hire Advanced; project custom fields in PSA | Advanced | US | S16 | DOC |

## 13. Project operations (PSA), timesheets, billing

All US pricing page (S16) and global PSA page (S38), plan names Basic / Pro / Advanced. No UAE page for PSA was found (the UAE homepage lists "Project operations" and the `keka.com/psa-software` link, which is the root/US-flavoured page: meta says "PSA from Keka for US teams").

| Feature | Plan | Region | Conf |
|---|---|---|---|
| Time tracking vs projects, task timer, approval chains, timesheet attachments, mobile timesheets | Basic | GL/US | DOC |
| Project management, dashboard, rate cards, activity logs, custom fields | Basic | GL/US | DOC |
| Work breakdown structure: phases, milestones, task lists/boards, estimates, templates, comments, custom status, bulk import | Basic | GL/US | DOC |
| Client portfolio, client holiday calendars, multi-currency rate cards | Basic | GL/US | DOC |
| 30+ project reports | Basic | GL/US | DOC |
| Resource planning, utilisation, skill-based allocation, resource analytics, shadow resource | Pro | GL/US | DOC |
| Invoicing: T&M, milestone, retainer; credit notes; payments tracking; multi-entity billing; project expenses | Pro | GL/US | DOC |
| Revenue intelligence by client, project, geography; cost and margin charts | Pro | GL/US | DOC |
| Lightweight CRM, opportunity stages, sales pipeline reports, auto-create project from won deal, estimates | Pro | GL/US | DOC |
| Project health, surveys, historic health report | Advanced | GL/US | DOC |
| Client portal, CSAT, approvals via quick links, invoice reminders | Advanced, "Coming Soon" | GL/US | DOC-Q |
| Smart resource allocation, revenue and resource forecasting | Advanced | GL/US | DOC |
| Payroll-from-timesheets: QuickBooks, Gusto, Paylocity, Paychecks, Paycom, ADP | Advanced | US | DOC |
| Integrations: Salesforce, QuickBooks; Jira, HubSpot, Google Calendar "Coming Soon" | Advanced | GL | DOC-Q |
| Org structure mapping, WBS and financial baselines, advanced approval flows, billable utilisation targets, custom project roles | Advanced | GL/US | DOC |
| Pages listed only: resource-management-software, project-management-software, project-billing-software, psa-analytics, deal-management-software | n/s | GL | listed only |

## 14. Keka AI

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Keka Copilot | Chat assistant in Keka Web: apply leave, approve requests, pull reports | n/s | GL | S23 | DOC |
| Keka Embedded AI | JD drafting, payroll anomalies, compliance gaps inside workflows | n/s | GL, AE (payroll error checks) | S23, S11 | DOC |
| Keka MCP server | "Securely connect Keka with Claude, ChatGPT and other AI assistants" | n/s | GL | S23 | DOC-Q |
| AI hiring (screen and score) | See section 9 | n/s | GL | S23, S35 | DOC |
| AI HRIS Q&A | Cited answers | n/s | GL | S23 | DOC |
| AI onboarding, helpdesk, attendance, payroll | See sections 3, 5, 6, 12 | n/s | GL | S23 | DOC |
| AI performance and engagement | COMING SOON | n/s | GL | S23 | DOC-Q |
| AI availability by language or region | Not stated; the page header says "Join the waitlist" | n/s | GL | S23 | DOC-Q (meta) |

## 15. Mobile app

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Keka HR app (Android) | 4.3 rating, 38.7K reviews, 1M+ downloads, updated 26 Nov 2026 (as shown) | n/s | GL | S40 | APP |
| Languages | "six languages: English, Telugu, Tamil, Hindi, Kannada, Japanese". No Arabic. | n/s | GL | S40 | APP |
| Dashboard, holidays, leave, comp-offs, WFH, on-duty | See sections 4, 5 | n/s | GL | S40 | APP |
| Remote clock-in with location and selfie | | n/s | GL | S40 | APP |
| Unified inbox for approvals | | n/s | GL | S40 | APP |
| Payslips and salary info | | n/s | GL | S40 | APP |
| Helpdesk tickets, directory, announcements | | n/s | GL | S40 | APP |
| Dark mode, themes | | n/s | GL | S40 | APP |
| Reported problems (recent reviews shown) | "frequently turn blank and fail to load" after login; false "Multiple Irregularities" and "Leave Deduction" messages | n/s | GL | S40 | APP (two reviews only) |

Apple App Store listing was not read.

## 16. Integrations and API

| Feature | Description | Plan | Region | Source | Conf |
|---|---|---|---|---|---|
| Marketplace | "100+ integrations"; roughly 85 apps named (HR, BGV, job boards, LMS, SSO, accounting, benefits, e-sign) | Each app marked Free or Pro | mostly GL/IN/US; Gulf-specific: Bayt only | S39 | DOC |
| Accounting and ERP | Zoho Books, Tally, QuickBooks, Xero, SAP, NetSuite | n/s | GL | S39, S14 | DOC |
| SSO and identity | Okta, JumpCloud, OneLogin, Azure AD, Google | Free | GL | S39 | DOC |
| Collaboration | Slack, MS Teams, Zoom, Google Meet, Outlook | Free | GL | S39 | DOC |
| API and webhooks | "API & Webhooks" is a paid add-on under Growth (US pricing) | Add-on | GL | S16 | DOC |
| Public API docs | `developers.keka.com` is a ReadMe-hosted site ("Keka API"); the home page body gave no endpoint list to the extractor | n/s | GL | S41 | gap |
| "Keka API access required" | Stated for cFIRST, InstaVeritas, Plum, Dr.Job, eLearnPOSH | needs API add-on | GL | S39 | DOC-Q |
| Open API statement | "Keka's open API lets you connect any tool in your stack" | n/s | GL | S39 | DOC-Q |
| Salesforce, Jira | PSA integrations | PSA Advanced | GL | S16, S38 | DOC |
| Not found | WPS-bank integrations by bank name, UAE accounting (Zoho Books UAE, Tally Prime UAE), Emirates NBD/ADCB/Mashreq feeds, MOHRE portal, Mudad/Qiwa/GOSI | | AE | | not found |

## 17. Security, privacy, compliance certifications

| Feature | Description | Region | Source | Conf |
|---|---|---|---|---|
| SOC 2 and ISO 27001 | Homepage and UAE payroll pages state "SOC2", "ISO 27001", "GDPR" badges. The UAE security page words it as hosting providers holding SOC 2 Type II and ISO 27001: "Keka products are hosted with cloud infrastructure providers with SOC 2 Type II and ISO 27001 certifications". Ambiguous whether Keka itself is certified; ask for the report. | GL, AE | S08, S11, S17 | DOC-Q |
| GDPR compliance | Stated | GL, AE | S08, S17 | DOC |
| Hosting | Microsoft Azure and Amazon AWS, no region named on the security page | AE | S17 | DOC-Q |
| Encryption in transit | TLS 1.2/1.3 (older TLS accepted "1.0 or above") | AE | S17 | DOC-Q |
| WAF, network firewall, DDoS defence | Stated | AE | S17 | DOC |
| Secure SDLC | Static code analysis, OWASP-aligned secure coding | AE | S17 | DOC |
| Penetration tests | "3rd party penetration testing firms several times a year" | AE | S17 | DOC-Q |
| Availability | "consistently above 99.9%"; RPO 5 seconds and RTO 1 hour same region; 45-day point-in-time restore; cross-region RPO 12 hours | AE | S17 | DOC-Q |
| 24x7x365 monitoring, DR, failover | Stated | AE | S17 | DOC |
| SSO and MFA | Not on the security page (SSO exists via marketplace connectors) | AE | S17, S39 | gap |
| Sub-processors, DPA, SLA pages | `/ae/sub-processors`, `/ae/data-protection-addendum`, `/ae/service-level-agreement` exist; not read | AE | S06 | not read |
| UAE PDPL statement | Not found | AE | | not found |
| Audit trail | "Lack of detailed audit trails or change logs" is a complaint in a G2 category list (S42); Keka states "Audit ready" (S20) | GL | S20, S42 | DOC / REV |

## 18. Admin, configuration, localisation, support

| Feature | Description | Region | Source | Conf |
|---|---|---|---|---|
| Configuration in plain language | "configures policies, workflows, and approvals in plain language, without IT help" | GL | S08 | DOC-Q |
| Migration tools and guided onboarding | "Set up in days, not months" | GL | S08, S25 | DOC |
| Local payroll specialists, named CSMs | UAE | AE | S11 | DOC-Q |
| Managed services | `keka.com/managed-services` | GL | S06 | listed only |
| Localisation | Homepage: "Every employee gets the platform in their own language". No language list on web pages read. Android app: six languages, no Arabic. UAE pages: no Arabic or RTL statement. | GL, AE | S08, S40 | DOC-Q / APP |
| Help centre | Admin Help Center sections: Getting Started, Core HR, Leave & Attendance, Performance, Payroll, Employee Engagement, Keka Learn, PSA, Keka Hire, HelpDesk, Expenses & Travel, Billing Portal, Keka AI, API, Troubleshooting, IT Admin, Feature updates. Plus Video Academy, webinars, handbooks, release notes. Only the index was read. | GL | S43 | HELP |
| Customer base claims | "12,500+ companies" (homepage body) vs "10,000+" (meta) vs "8500+" (older UAE listicle) | GL | S08, S15 | DOC (inconsistent) |
| Support channels | `/ae/support` exists; not read. US phone +1-940-236-3676 on US pricing | AE, US | S06, S16 | partial |

---

## 19. Pricing (public figures only)

| Item | Exact quote | Currency | Region | Source | Conf |
|---|---|---|---|---|---|
| Keka HRMS (Dubai listicle) | "Keka HR offers affordable pricing starting at just $199/month for up to 50 employees. Additional employees can be added for $4/month per additional employee." | USD | AE page (listicle, not a pricing page; date unclear) | S15 | DOC-Q |
| US generic benchmark | "Most US companies pay between $5 and $30 per employee per month for HR software" (industry statement, not a Keka price) | USD | US | S16 | DOC-Q |
| India price list (third party) | "Rs 60 per employee, per month (min. 50 employees) ... minimum billing cycle is quarterly, with payment required upfront" (Scribd copy of a Keka price PDF; unverified) | INR | IN | search snippet | 3P |
| Competitor claim about Keka | "Keka prices its HRMS and payroll product in three tiers. Each tier has a monthly base fee that covers up to 100 employees" (Kredily, a competitor) | n/s | IN | search snippet | 3P, unverified |
| Competitor claim (greytHR) | A greytHR page headed "Keka alternatives in UAE & GCC" quotes plan figures for a product it names; the snippet figures (USD 60/month for 10 employees, USD 3 per extra) may be about greytHR itself, not Keka. Not used. | USD | | search snippet | not reliable |
| `keka.com/pricing`, `/ae/pricing` | Both pages load but the price tables are rendered client-side; extraction returned no figures. No AED price found. | | IN, AE | S09 | gap |
| US plan structure | Foundation, Growth (add-ons: Payroll for Multiple Legal Entities, Advanced Shift Scheduler, Automatic Distance Calculation, API & Webhooks, Helpdesk, Learning Management, Rewards and Recognition, People Analytics). Hire: Pro, Advanced. PSA: Basic, Pro, Advanced. No dollar figures were extracted from the US page. | | US | S16 | DOC |

There is no verified public AED price for Keka UAE.

## 20. Explicit statements of limits, "coming soon", or third-party dependence

- PSA Advanced: CSAT and Client Portal "Coming Soon"; Jira, HubSpot and Google Calendar integrations "Coming Soon" (S16).
- Keka AI: performance and engagement agents "COMING SOON"; page offers a waitlist (S23).
- Eight or more marketplace apps are "Pro" tier; several need "Keka API access" (S39), and API & Webhooks is a paid add-on in the US plan structure (S16).
- WPS submission: Keka generates the SIF file; submission happens "through approved banking channels" (S11). Keka does not claim to push files to a bank or the MOHRE/CBUAE system itself.
- Compensation benchmarks: "Import your own survey data or third-party benchmarking sources if you have existing partnerships" (S28). Keka does not state it owns UAE market pay data.
- Time and attendance for blue-collar staff relies on "Kiosk and biometric devices integration" (S18); the biometric hardware is third-party.
- No page read states a user limit, record limit or SLA number for UAE customers other than uptime (S17).

## 21. Review and aggregator evidence

| Evidence | Detail | Source | Conf |
|---|---|---|---|
| G2 Core HR category listing | Keka 4.4 out of 5 from 2,533 reviews (category page; the Keka product page itself returned the category page instead). | S42 | REV |
| G2 "challenges" list on that category page | Five cross-product complaints: edit own personal/job info, "Errors or delays in attendance and log tracking", "Limited role-based visibility and approval transparency", "Rigid performance review templates and inflexible workflows", "Lack of detailed audit trails or change logs". These are category-wide and cannot be attributed to Keka alone. | S42 | REV |
| Google Play | 4.3, 38.7K reviews; two sampled complaints (blank screen, false irregularity alerts) | S40 | APP |
| Capterra | Product URL guessed returned 404; not read | S44 | blocked |
| Software Advice, Trustpilot, TrustRadius, Gartner, Apple App Store, AmbitionBox | Not read | | not done |
| UAE user reviews | None found | | not found |

---

## 22. Counts and honest gaps

See the final message and the sources file for page counts. Short version:

- Distinct feature or capability rows in this document: counted in the sources file footer.
- The user's complaint ("few features") is not supported by the evidence: Keka documents a broad suite (core HR, payroll, time, hiring, performance, learning, engagement, helpdesk, expenses, compensation, PSA, AI). What is thin for UAE is **depth evidence**, not module count: only payroll, compliance, attendance, leave, expense, compensation, ATS and analytics have UAE pages, and several UAE pages (ATS, analytics, expenses, time) contain no UAE-specific statements.
- Product pages were summarised by a model (Firecrawl `query`), not read as raw HTML, so absence in this file is weak evidence of absence on the page.
- Not done: help-centre article-level reading (only the home index), release notes content, API reference, Apple App Store, Software Advice/Capterra/Trustpilot, per-country Gulf pages other than UAE, customer stories, the 6 000-odd compliance and glossary pages (India/US SEO content, not product features), `/ae/sub-processors`, `/ae/support`.
- Three background research agents were started (API docs, help centre, review sites); their results are delivered to the main conversation and were not available when this file was written.

---

## 23. Added 30 Nov 2026: API reference, review sites and help-centre index (folded in)

Sources: `2026-11-30-keka-api-and-reviews.md` (Firecrawl agent runs on the API reference and review sites) and `2026-11-30-keka-helpcentre-firecrawl-raw.json.txt` (98 help articles; titles, scope tags and short descriptions only, bodies not read). These replace the "not done" items in section 22. Articles are cited by id: `help.keka.com/hc/en-us/articles/<id>`.

### 23.1 New facts

| # | Fact | Source | Region tag |
|---|---|---|---|
| 23.1 | A two-factor sign-in article exists: "2 Factor Authentication on keka" (id 39946899604497). Section 17 said MFA was not stated; it is documented in the help centre. | help article | Global |
| 23.2 | Help articles tagged UAE/GCC: End of Service Gratuity in GCC (399467425340); gratuity on 365 days (412089365401); gratuity for 5-day and 6-day weeks (470582152334); DEWS contributions for DIFC (399468389153); GCC social insurance (399466953423, 412080499713); annual leave advance (399467733774); sick leave payment (399467882521); air ticket benefits (399467135529), multi-year claims (418642680605), last claim date (479543039038); duty resumption after extended leave (517066827248). | help articles | UAE/GCC |
| 23.3 | Global articles: weekly overtime approval chain (499843197125); early-leaving penalisation, release note and set-up (499838679429, 499838807612); penalisation policies (399467472325); geo-location client alerts (499709458642); kiosk and biometric integration (399466949330 and others); bulk regularisation (399466110327); instant comp-off (480246816110); approval chain at expense category level (399466014575); expense advances (399467791668); currency conversion (399467780354); helpdesk (categories, tickets, SLA reports, mobile). | help articles | Global |
| 23.4 | No help article found for WPS, SIF, GPSSA or Emiratisation. | help index | n/a |
| 23.5 | API reference: 98 request entries in 15 groups (the payroll group has salary components, pay groups, pay cycles, pay register, pay batches, payments, full and final). OAuth 2.0 style token, 50 requests per minute per endpoint. The API is an add-on that needs a subscription. No webhook group found. | apidocs.keka.com | Global |
| 23.6 | The G2 page lists Arabic among supported languages (29 Middle East reviews). The Android app listing names English, Telugu, Tamil, Hindi, Kannada and Japanese. Keka UAE pages name no Arabic or right-to-left output. | G2; Google Play | n/a |
| 23.7 | Ratings snapshots: G2 4.4 (2,533 reviews), Capterra 4.4 (93), Software Advice 4.4 (162), TrustRadius 7.1 of 10 (37). Repeated complaints: limited customisation, reporting limits, lag, support response, mobile bugs. No independent UAE customer review found. | review sites | n/a |
| 23.8 | Review sites quote from $20 per user per month; a UAE listicle quotes $199 per month for 50 employees. They conflict and neither is a Keka pricing page. Not used anywhere in the sales sheet. | G2, Capterra, GetApp; section 19 | n/a |
| 23.9 | Importing past leave balances through initial leave adjustments exists (help article 399467175582). A payroll-history import was not found. | help article | Global |

### 23.10 Re-check of the "Keka: Not documented" cells in the sales sheet (compare_rows.py, final state of 30 Nov)

| Sheet row (old or current) | Old Keka cell | Finding after folding this evidence | Result in the sheet |
|---|---|---|---|
| Second check before a full account number shows (old lead 4) | no MFA stated | The two-factor sign-in article 23.1 exists, so "no MFA stated" was wrong. Two-factor sign-in is not a check before revealing a bank account number, and Bayzat documents re-authentication for payments and sensitive data changes (inventory 13.5). | Restored as a table row: Keka Not documented (two-factor sign-in named), Bayzat Partial (re-authentication named) |
| Arabic reports and figure explanations (old lead 9, now a low table row) | no Arabic output stated | G2 lists Arabic as supported; the mobile app lists none; UAE pages name none. | Not documented, worded exactly that way (Arabic reports and figure explanations) |
| Bank statement matching | partial, reports | Payroll "reconciliation reports" and ride-expense reconciliation exist (research notes 29 Nov, lines 620 to 623); no statement import or match found in any Keka file. The gap table lists Keka for BP-05 from those same reports. | Restored: Keka Not documented, payroll reconciliation reports named |
| Short-day flag; no-show flag | AI flags; attendance rules | Early-leaving penalisation, regularisation and attendance rules are documented (23.3). | Rows removed |
| Warnings suggested from attendance | not documented | Penalisation policies deduct pay; written cautions not found. | Kept, Keka cell names penalisation (warnings from attendance) |
| Licence register for regulated roles | course renewals | Compliance course library with renewals (Keka Learn, add-on); a register of licences held for regulated jobs was not found. The gap table LD-02 lists Keka for training tracking. | Restored as a sector-option row: Keka Not documented, course library named |
| Structure sandbox | scenario planning on payroll cost | The gap table CH-15 cites FB 5.14 (Darwinbox), SB 4.10 (Zoho, HONO, Darwinbox) and F2:271 (HONO); none is Keka. Keka documents scenario planning on payroll cost only. | Restored: Keka Not documented, scenario planning named |
| Settlement lines by exit route; notice days from attendance | not documented | Help article 399467425340 says gratuity is payable on "resignation, retirement, or termination"; Bayzat 2.12 enforces notice for resignations and terminations. Neither names probation, dismissal, closure or insolvency lines, nor counts notice days served from attendance (the Keka API lists notice periods only). | Restored: both Not documented, the nearest items named in each cell |
| DEWS, air tickets, annual-leave advance, duty resumption | listed partly | Documented (23.2). | They-have section, each as its own row |
| Sick-leave pay | not in sheet | Documented (23.2); ours exists (LV-04). | No row |
| Overtime approval chain, expense approval chains, helpdesk | not in sheet | Documented (23.3); ours exists. | No row (dropped list in evidence-map.md) |
| API | not in sheet | A paid add-on, 98 requests, no webhooks found (23.5). | Noted in the integrations row |
| Prices | $199 per 50 employees | Conflicts with $20 per user (23.8). | Removed from the sheet; the price question answers "This sheet does not compare prices." |
| Gratuity liability figures | partial | Keka documents gratuity liability tracked through employment (1.4). | Removed |
| Period lock on closed periods | not in sheet | Keka payroll page: "Disburse and close the cycle" (research notes line 622) is a payroll close; no ledger period lock found. | Restored: Keka Not documented, payroll close named |
