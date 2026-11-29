# Competitor features, batch A: Keka, Bayzat, ZenHR, GulfHR, Paylite, Yomly (Nov 2026)

**Status:** research only. No product code touched. Retrieved 2026-11-29.

**The owner's question:** "Is there any FEATURE a competitor has and we don't?" This document is the input to answer it. It lists features only (what the vendor's own pages, help centre or release notes say the software does). It deliberately leaves out being a web demo, mobile apps, attendance devices, pricing, company size and certifications. Comparing against MubinFlow's own feature list is a separate step and is not done here.

## How to read this (method and evidence quality)

- Tier 1 = vendor product page, help centre or release notes. Tier 2 = review site or reputable secondary. Tier 3 = blog. Unless a line says otherwise, a feature is Tier 1.
- Most pages were read through the Firecrawl scrape tool in "query" mode: the tool fetched the full page and returned an extraction of its features, with quoted sentences. Quotes marked "quote" are as returned by that tool; they were not re-checked against raw HTML. The home pages of Bayzat, GulfHR, Keka and Yomly were read as raw markdown. So treat quotes as high-confidence but not character-exact.
- "vendor claim" = marketing wording with no description of how it works. Most "AI" items are vendor claims.
- "title only" = the help-centre article title is visible but the article body was not opened. Titles prove a documented capability exists; they do not show depth.
- "not found" = looked for it on the pages read; nothing seen. It is not proof the vendor lacks it.
- No feature in this document comes from a search snippet alone. Where a search snippet pointed me to a page, I scraped the page. (Snippet-only items: none listed.)
- Verification pass: key sentences (Keka UAE page, Bayzat payroll page, ZenHR UAE page, Lulu help articles, Paylite WPS page, Keka payroll-processing section) were re-pulled with the extractor in verbatim mode or as raw markdown and match the quotes given. Not yet re-pulled verbatim: Bayzat hr-software bank sentence, Bayzat payroll-processing MOL sentence, ZenHR DoPay line, Paylite home-page "EIF" line, Yomly payroll quotes.
- Page content from the web was treated as data. No page tried to instruct the agent.

URL keys are given at the top of each vendor section. A key like `[B-pay]` expands to the URL in that list.

## Summary: counts and headline findings

Feature counts below are the number of bullet lines in each vendor's section (a bullet can hold several closely related capabilities).

| Vendor | Feature bullets | Main source depth |
|---|---|---|
| Bayzat | 104 positive (111 bullets incl. not-found notes) | 33 product pages, 17 help-centre index pages, 6 help articles read with content (Lulu wire, Lulu FAQs, MyPay, payment solution, 2025 release list; Lulu documentation and payment FAQ bodies returned empty) |
| ZenHR | 75 positive (81 bullets incl. not-found notes) | 7 module pages, UAE page, AI page, marketplace page, release-notes blog, help-centre home |
| Paylite | 54 positive (61 bullets incl. not-found notes) | 12 pages (home, 6 platform pages, UAE hr-software page, WPS page, GP integration, 2 blog pages) |
| Yomly | 41 positive (49 bullets incl. not-found notes) | 9 product pages, help-centre Help and Release-notes indexes |
| Keka | 66 positive (70 bullets incl. not-found notes) | UAE pages, global pages, help-centre section indexes |
| GulfHR | 26 positive (33 bullets incl. not-found notes) | single-page marketing site, plus 2 thin review-site listings |

Features that stand out as possibly absent from a typical UAE HR/payroll product (to check against MubinFlow's list, not yet checked):

1. Salary payment rails from payroll (the closest match to "pay salaries directly from payroll, connected to the bank"): Bayzat payroll through Lulu Exchange (read in full): wire/cash/cheque funding, an MPN reference, "Confirm Funds Released", payment status on a Transactions page, same-day release before 12:00, payout as cash, direct bank account or a FAB "MyPay card" salary card. Also Bayzat Transfermate global payroll (titles) and Bayzat Payment Solution (vendor payments, two global AED and USD accounts). ZenHR marketplace "DoPay" (pay into accounts and cards, including people without a bank account, with earned-wage access). Paylite "multi-bank payroll transfers" but file-based only. Keka and Yomly: files only (Yomly's managed service "manages salary transfers").
2. Corporate cards (Bayzat): virtual and physical Mastercard with limits and recovery of out-of-policy spend through payroll. Digital signage for office screens (ZenHR "ZenTV", title only). Microsoft GP posting of salary and provisions (Paylite).
3. Emiratisation reporting and visa/permit expiry (Keka UAE page): "reports live Emiratization ratios to MOHRE against your quota targets."
4. DEWS (DIFC) contributions and GCC social insurance (Keka help centre, title only).
5. Messaging-channel self-service (Paylite "WhatsApp ESS").
6. Natural-language report builders and AI app builders (Bayzat AI Reporting, Bayzat Studio Apps).
7. AI connectors to general assistants (ZenHR Claude and ChatGPT connectors; Keka MCP server).
8. EIF file generation (Paylite) in addition to SIF.
9. Managed payroll service as a product (Yomly).
10. Loans, advances, leave-salary, air tickets, letters from templates, 360 reviews, 9-box, shift scheduling, expense claims: widespread, so likely table stakes.

---

## 1. Bayzat (UAE and KSA; bayzat.com)

Retrieved 2026-11-29. Real depth, wide product (HR, payroll, finance, insurance, AI).

URL keys (all Tier 1 unless noted):
`[B-home]` https://www.bayzat.com/ , `[B-feat]` /features , `[B-pay]` /payroll , `[B-pp]` /payroll-processing , `[B-hr]` /hr-software , `[B-rec]` /employee-records , `[B-leave]` /time-off , `[B-att]` /attendance , `[B-shift]` /shift-scheduler , `[B-onb]` /onboarding-offboarding , `[B-ess]` /employee-self-service , `[B-ats]` /applicant-tracking-system , `[B-perf]` /performance-management , `[B-surv]` /employee-survey , `[B-exp]` /work-expenses , `[B-ap]` /accounts-payable , `[B-card]` /corporate-cards , `[B-xb]` /cross-border-payments , `[B-ben]` /employee-benefits , `[B-ins]` /health-insurance , `[B-wf]` /workflows , `[B-int]` /integrations , `[B-ai-a]` /ai-assistant , `[B-ai-r]` /ai-reporting , `[B-ai-k]` /ai-knowledge-hub , `[B-tick]` /employee-ticketing , `[B-task]` /task-manager , `[B-apps]` /bayzat-apps , `[B-lms]` /learning-management-system-software , `[B-org]` /organization-chart-software , `[B-ls]` /leave-salary-report-software , `[B-tax]` /payroll-tax-calculator-software (all on https://www.bayzat.com). Help centre `[B-help]` = https://bayzathelp.zendesk.com/hc/en-gb (category and section index pages; titles only unless a key below says the article was read). Read in full: `[B-lulu]` = .../sections/14244069610897-Payroll-Processing-with-Lulu-Exchange (index) ; `[B-lulu-wire]` = .../articles/14244450802193-Payroll-Processing-via-Wire-Transfers ; `[B-lulu-faq]` = .../articles/14244508224657-Lulu-Payroll-Processing-FAQs ; `[B-mypay]` = .../articles/14244563639825-MyPay-Card ; `[B-pay-sol]` = .../articles/26245559240081-Bayzat-payment-solution ; `[B-rel25]` = .../articles/33671021000465-Feature-release-2025 (all under https://bayzathelp.zendesk.com/hc/en-gb).

### Core HR and employee records
- Digital employee records with centralized secure storage, role-based access, MFA. `[B-rec]`
- Document management with expiry reminders for passports, visas, contracts; also tracks Emirates ID, work permits, labour contracts. Quote: "The platform tracks critical compliance documents including Emirates ID, work permits, visa expiration dates, and labor contracts, sending automated reminders before expiration." `[B-hr]`
- Company records and company assets (add, remove, manage assets); company document storage and tracking. `[B-rec]` `[B-help]` (title only)
- Bulk update of employee records; employee invitations (resend, delete, search); employee permissions; configurable company and employee document types. `[B-help]` (titles only)
- Employee Structures; multiple workweeks; multiple office locations; custom departments; projects and clients; custom roles and permission assignment. `[B-help]` (titles only)
- Muqeem integration for KSA employee data and exit/re-entry. `[B-leave]` `[B-help]` (title)
- Bayzat Newsfeed: posts with target audience, scheduled posts, upcoming events, document expiries. `[B-help]` (titles only)
- Employee events app. `[B-apps]` (listed by name)
- Probation Form app and Violation Management app. `[B-apps]` (listed by name only)

### Org chart and positions
- Interactive org chart app from the employee directory: reporting-line and department views, search, export, per-person view of manager, reports and team. `[B-org]`
- Employee Structures (company hierarchy setup). `[B-help]` (title only)

### Documents, e-signature and letters
- Letter and certificate requests from the app: "Employees can generate salary certificates, NOCs, and custom HR letters directly from the Bayzat app." `[B-hr]`
- Letter request workflow for admin and employee. `[B-rec]` `[B-help]` (title)
- E-signature: not found.

### Onboarding and offboarding
- Onboarding and offboarding automation with digital checklists and task automation. `[B-onb]` `[B-ats]`
- Employee Onboarding Checklist (help article). `[B-help]` (title only)
- Offboarding with enforced notice periods and final settlement (see payroll). `[B-hr]`
- Client Onboarding app and Visa Application Tracker app (listed by name only). `[B-apps]`

### Time off and leave
- Custom leave types (vacation, sick, maternity, unpaid, annual, compassionate, Hajj). `[B-leave]`
- Configurable accrual, carryover limits, encashment, tenure/role eligibility, probation restrictions per type. `[B-leave]`
- Multiple policy templates per country, branch or contract. `[B-leave]`
- Hourly leave policy; working-day vs calendar-day policies. `[B-help]` (titles only)
- Overlapping-leave detection, shared team calendars, company holidays, Google and Outlook calendar sync. `[B-leave]`
- Multi-level approvals by role/department/location with escalations and approver tagging. `[B-leave]`
- Unpaid leave syncs to payroll; leave salary encashment; EOS compliance. `[B-leave]`

### Attendance, shifts and timesheets
- Mobile check-in with geofencing, selfie facial recognition with liveness detection, shared kiosks, break management. `[B-att]`
- Regularization requests with audit trail; grace periods; penalties and deductions. `[B-att]`
- Overtime rules by scenario: "standard overtime, weekend overtime, public holiday overtime, late-night shift premiums"; different rules per group. `[B-att]`
- Hourly-rate compensation for overtime policy. `[B-help]` (title only)
- Shift scheduler: recurring and one-off shifts, duplicate last week, drag and drop, split shifts, multi-site, conflict validation (overlap, approved leave, max hours), shift-change requests. `[B-shift]`
- Timesheets (record daily tasks, clients, projects); Static Attendance setting. `[B-help]` (titles only)
- Timesheet Billing app. `[B-apps]` (listed by name only)
- Biometric devices integration. `[B-att]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- Salary structure once, net pay each cycle; custom pay items (leave salary, bonuses, encashments, air tickets, loan deductions). Quote: "Add and manage custom pay items like leave salary, bonuses, encashments, air tickets, and loan deductions." `[B-pay]`
- Custom payroll cycles: "define the monthly date range you want to run your payroll cycles on." `[B-pay]`
- Over 100 payroll templates plus SIF files. `[B-pay]`
- Loans: "Employees can easily apply for personal loans directly through Bayzat. Eligibility, requests, and approvals are fully digital, with disbursements and repayments automatically managed through payroll." `[B-pay]`
- Overtime computed from attendance and synced to payroll. `[B-pay]`
- Gratuity per UAE law (re-verified verbatim). Quote: "Bayzat calculates gratuity according to UAE Labour Law: 21 days of basic salary per year for the first 5 years, then 30 days per year after." `[B-pay]`
- Final settlement report: "The final settlement report shows the complete breakdown, ensuring transparency with departing employees and compliance with MOHRE audits." Expat allowances "in their home currency if needed"; "unlimited pay items" (allowances, deductions, overtime, bonuses, reimbursements). `[B-pay]`
- Final settlement. Quote: "When an employee leaves, Bayzat generates a final settlement automatically—base gratuity, accrued leave payout, outstanding bonuses, and loan deductions." `[B-pay]`
- Approved work expenses added to salary or paid ahead of the cycle. `[B-pay]`
- Multi-entity / cost-centre handling; cost distribution across the chart of accounts. `[B-pay]`
- Multi-currency: "supports over 130 currencies with real-time exchange rates", pays in contract currency, converts for bank transfers. `[B-pay]`
- Daily Wage Calculator (settings section). `[B-help]` (title only)
- Leave Salary Report app (branded PDF, English or Arabic). `[B-ls]`
- Multi-country tax calculators app (UAE tax and social insurance plus configurable other countries). `[B-tax]`
- Payroll checklist article; Monthly Payroll Settings; Setting up Payroll. `[B-help]` (titles only)
- Off-cycle payments: not stated. Quote from the extractor: "'Off-cycle' is not explicitly named as a standalone feature on the page."

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- SIF generation. Quote: "Once you complete payroll, Bayzat generates a compliant SIF (Salary Information File) in the exact format required by MOHRE and the Central Bank." `[B-pay]`
- MOL-number check. Quote: "Ensure WPS compliance by verifying MOL numbers in real time. Convert your payroll tables to SIF files and pay employee salaries with a single click." `[B-pp]`
- Bank connectivity. Quote: "Bayzat connects with banks across the UAE and GCC for direct salary transfers and WPS file submissions." `[B-hr]`
- Exchange-house payroll through Lulu Exchange (article bodies read). Bayzat help section "Payroll Processing with Lulu Exchange" has articles: Documentation for Lulu payroll processing; Upload trade license for payroll processing; Payroll Processing via Cash Deposit; via Check Deposit; via Wire Transfers; Lulu Payroll Processing FAQs; MyPay Card. `[B-lulu]`
  - Wire flow quote: "Make the wire transfer of funds for the total amount to be paid. An MPN number (reference ID) will be generated and visible on the platform." Then: "click on Confirm Funds Released", enter the Transaction ID from the bank statement as proof of payment. `[B-lulu-wire]`
  - Payment status quote: "You can view your payment status on the Transactions page and you will be notified when salaries are processed." Cut-off: "Salaries will be released the same day if funds appear in Lulu bank account before 12:00 pm." `[B-lulu-wire]`
  - Three payout channels quote: "Cash payout" (employee collects at a Lulu branch with Emirates ID), "Direct bank account", and "MyPay card (issued by First Abu Dhabi Bank)". `[B-lulu-faq]` This covers exchange houses, salary cards and payment status tracking in one product.
  - Registers employees "without labor card details"; one transaction can pay several trade licences if registered as a group; onshore and free-zone variants. `[B-lulu-faq]`
  - Pricing detail (free for 12 months for new Lulu customers, then capped at AED 5 per employee) is in the article; recorded here only as evidence the flow is a commercial partner product, not a pricing claim.
- Transfermate global payroll: help section "Transfermate" ("Global payroll processing via Transfermate"); help article "Updating employee 'paid via' as Transfermate". `[B-help]` payroll category (titles only)
- Bayzat Payment Solution (read). The article describes it as accounts-payable payments, enabled by Transfermate. Quote: "This solution allows you to process payments directly from the platform." Key features as listed: pay vendor invoices from the platform, automated tracking and approval workflows, "Multi-Factor Authentication", "minimal flat fees and better exchange rates", "rapid settlement". Quote: "Once onboarded, Bayzat configures two Global accounts (AED and USD)." Related articles (titles): Whitelisting your Bank account; Top-up AED Global Bank account; payment solution FAQs (body not extracted). `[B-pay-sol]` Correction to an earlier draft: this is vendor payments, not salary transfers by itself.
- Saudi Awwal Bank (SAB) and Mudad (KSA) payroll sections. `[B-help]` (titles only)
- Host-to-host direct payments and multi-currency accounts. Heading quote: "Secure, Host-to-Host Direct Payments". `[B-xb]` (heading only; the page says payroll and vendor payments, mechanics not described)
- Salary payment status tracking and fund confirmation exist for the Lulu route (above). For bank WPS file submission, payment status and reconciliation: not stated. Payroll accounting sync mentions "payroll journal entries, reconciliation, and reporting" (accounting side). `[B-pay]`

### Expenses and travel
- Expense claims with auto-read receipts, customizable approvals, payroll integration. `[B-exp]`
- Corporate cards: virtual and physical Mastercard, limits set in advance, real-time transactions, pause/unfreeze/cancel, a card per person; recovery of out-of-policy spend automatically on payroll (meta description). `[B-card]`
- Expense transactions (admin and employee guide); creating approval flows for expenses. `[B-help]` (titles only)
- Accounts payable: automated invoice handling, approval workflows, electronic payment processing, document management, global AED account, reporting. `[B-ap]`
- Accounts receivable (listed in feature list). `[B-feat]` (name only)
- Air ticket requests and salary-certificate/travel-approval tickets. `[B-ess]` `[B-tick]`

### Benefits, insurance and allowances
- Group health insurance: online additions and deletions, OCR, online claims, real-time reporting. `[B-ins]`
- Individual health insurance and motor insurance (navigation entries). `[B-home]`
- Benefits in the app: claims, doctor bookings, online doctor consultation, pharmacy delivery "in less than 60 minutes", mental-health support. `[B-ben]` `[B-ins]`
- Wellness Hub and Perks by Bayzat. `[B-help]` (titles only)

### Recruitment and hiring
- AI-powered ATS: AI job posting, resume parsing and ranking, skill assessments, one-way video interviews, bulk actions. `[B-ats]`
- 50+ job boards (LinkedIn, Monster, Indeed, NaukriGulf). `[B-ats]`
- Hiring analytics (time to hire, source effectiveness, conversion). `[B-ats]`
- Arabic availability. `[B-ats]`

### Performance, goals and reviews
- Goal setting and tracking, continuous feedback, 360-degree feedback, AI-assisted reviews. `[B-perf]`
- 360 reviews: peer nominations, scoring and calibration, AI survey generation, review cycles; configurable rating scale; goal-based cycles. `[B-help]` (titles only)
- Catch-ups (1:1 records, linked to goals and performance). `[B-help]` (titles only)

### Learning and development
- Learning Management app: course catalogue, learning paths, assessments with pass marks, PDF certificates, assign by team/department/individual, deadlines, auto-created tasks, audit trail, CSV/PDF export, bilingual with right-to-left. `[B-lms]`
- Knowledge Hub documents turned into course content. `[B-lms]`

### Engagement, surveys and recognition
- Surveys: onboarding, pulse, engagement, exit, training-effectiveness; templates; AI sentiment analysis; automated scheduling and reminders; multi-language. `[B-surv]`
- Share certificates to the Newsfeed. `[B-lms]`
- Recognition, rewards: not found.

### Communication (chat, announcements, intranet, video)
- Newsfeed posts and announcements with audiences and scheduling. `[B-help]` (titles only)
- Chat: AI Assistant "Team Collaboration" is a heading only; intercompany or employee chat not found. `[B-ai-a]`
- Video: not found.

### Helpdesk, requests and workflows
- Employee ticketing / service desk: custom request types, flexible approval flows, real-time tracking, notifications. `[B-tick]`
- Task manager: task lists, workflows, onboarding and offboarding, event-triggered tasks, corporate event planning. `[B-task]`
- Event-driven workflows: events, criteria, actions, event logs, outgoing integration action. `[B-wf]` `[B-help]` (titles)
- Workflow Configurator app. `[B-apps]` (name only)

### Assets and IT
- Company assets add/remove/manage. `[B-help]` (titles only)

### Reports, analytics and dashboards (including custom reports and workflow builders)
- AI Reporting: natural-language report requests, ad hoc reports, presentation-ready exports; "Save and Build Dashboards That Work for You (Coming Soon)". `[B-ai-r]`
- AI dashboards and AI reports; scheduled automated report delivery; monthly usage report. `[B-help]` Insights (titles only)
- Pre-built attendance and leave dashboards; custom reports by department, role or location. `[B-att]` `[B-leave]`

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- WPS, GOSI, EOSB automation "to stay compliant with UAE and KSA labour laws". `[B-pay]`
- Visa and permit expiry reminders (see records). `[B-hr]`
- Notice-period enforcement and contracts "that align with Ministry of Labour requirements". `[B-hr]`
- Visa Application Tracker app (name only). `[B-apps]`
- PRO services: release-list item "Bayzat PRO & HR Management services" (April 2025; name only, no description read). `[B-rel25]`
- Emiratisation: not found. GPSSA: not found.

### Accounting and ERP integrations
- Xero, QuickBooks, Tally. `[B-int]`
- ERPs: SAP, Oracle, Microsoft Dynamics. Quote: "We integrate with leading ERP systems like SAP, Oracle, and Microsoft Dynamics." `[B-hr]`
- Accounting integration section (journal entries). `[B-help]` (title only)

### Security and admin (roles, SSO, audit)
- Role-based access, MFA, custom roles. `[B-rec]` `[B-help]`
- Microsoft SSO and Google SSO. Source: FAQ on home page. `[B-home]`
- Audit trails and automated audit logs; local data residency options. `[B-hr]` `[B-leave]`

### AI features
- Knowledge Hub: AI policy and HR answers, multi-language, personalized content generation. `[B-ai-k]`
- AI Assistant: writing assistant, health-insurance policy assistant, "chat with a nutritionist". `[B-ai-a]`
- Bayzat Studio Apps: "Describe what you need in plain language and AI builds it" (custom HR apps connected to Bayzat data). `[B-apps]` (meta description)
- AI Reporting and AI dashboards (above); AI shift reporting; AI sentiment analysis (above). vendor claim

### Other
- Studio apps marketplace list: Learning Management, Leave Salary Report, Probation Form, Violation Management, Events, Organization Chart, Timesheet Billing, Multi-Country Tax Calculators, Workflow Configurator, Client Onboarding, Visa Application Tracker, "Build your own". `[B-apps]`
- 2025 feature release list (article read, items are names only): January Custom Roles; March Attendance Regularization, AI Reports, Employee Structures; April "Bayzat PRO & HR Management services"; June Leave Encashment; July AI Dashboards; August Custom Employee Tickets; October Facial recognition. `[B-rel25]`
- Bayzat Partnerships (help category, title only). `[B-help]`
- Pages not opened: `/bayzat-studio`, `/security`, `/timesheet-billing-software`, `/employee-events-software`, `/individual-health-insurance`, `/car-insurance`, most help articles (bodies).

---

## 2. ZenHR (MENA, KSA-first; zenhr.com)

Retrieved 2026-11-29. Has an explicit UAE page.

URL keys (Tier 1, https://www.zenhr.com unless noted; `[Z-rn]` = https://blog.zenhr.com/en/new-zenhr-features-security-updates-for-2026 (Tier 1 release-note blog); `[Z-rn2]` = https://blog.zenhr.com/en/tag/whats-new-in-zenhr ; `[Z-help]` = https://help.zenhr.com/en/support/home): `[Z-home]` /en , `[Z-pay]` /en/modules/payroll , `[Z-att]` /en/modules/attendance-and-time-tracking , `[Z-ess]` /en/modules/employee-self-service , `[Z-emp]` /en/modules/employee-management , `[Z-perf]` /en/modules/performance-and-evaluation , `[Z-rep]` /en/modules/reporting-and-analytics , `[Z-ats]` /en/modules/applicant-tracking-system , `[Z-uae]` /en/hr-software-uae , `[Z-ai]` /en/ai-hr-software , `[Z-mkt]` /en/marketplace-integration .

### Core HR and employee records
- Centralized HR database with lifecycle tracking; custom fields; organizational hierarchy/structure. `[Z-uae]` `[Z-emp]`
- Disciplinary actions; employee suspension. `[Z-emp]`
- Document management with expiry alerts; roles and permissions. `[Z-emp]`
- Salary scale (grades aligned with payroll). `[Z-emp]` `[Z-pay]`

### Org chart and positions
- Organizational structure; organizational hierarchy. `[Z-emp]` `[Z-uae]`
- AI-powered succession planning. `[Z-emp]` (vendor claim)

### Documents, e-signature and letters
- HR letter templates with e-signatures and full history. Quote: "HR letters & templates with e-signatures and full history." `[Z-emp]`
- HR letters and document center in self-service. `[Z-ess]`
- Release note (1 July 2026): employees request HR letters from "My Requests" on web and mobile, with approval flow (search snippet quoted this; blog post read, title and heading level only). `[Z-rn]`

### Onboarding and offboarding
- Customizable new-hire onboarding with tracking and reminders; HR task management and checklists. `[Z-emp]`
- Offboarding with final settlement management. `[Z-emp]`

### Time off and leave
- Leave management (listed under time and attendance); "Who's Off" calendar; vacation in-advance salary (see payroll). `[Z-att]` `[Z-ess]`
- Leave and attendance intelligence (AI). `[Z-att]` vendor claim

### Attendance, shifts and timesheets
- Geolocation clock-ins across locations; web clock; GPS tracking. `[Z-att]`
- Biometric and QR integration; contactless QR code attendance; ZKTeco integration. `[Z-att]` `[Z-mkt]`
- Shift management for all schedule types including overnight; roster shift planning. `[Z-att]` `[Z-uae]`
- Missing-punch workflows with approvals. `[Z-att]` `[Z-ess]`
- Automated overtime and time-off rules; overtime requests in self-service. `[Z-att]` `[Z-pay]`
- Anomaly detection (tardiness, absences); Recommendations page; Recommended Disciplinary Actions. `[Z-att]`
- Timesheets, bulk approve timesheets with notes and audit trail; timesheets and project management in payroll. `[Z-att]` `[Z-pay]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- Automated gross-to-net and statutory reports; multi-country rules (UAE, Egypt, Jordan, Iraq, Kuwait). `[Z-pay]`
- Multi-currency, cost centers, multiple branches, multiple payroll. Quote: "Built to scale: multi-currency, cost centers, multiple branches, and multiple payroll." `[Z-pay]`
- Loan management. Quote: "Manage employee loans with accuracy and ease through ZenHR's Loan Management feature." `[Z-pay]`
- Overtime requests via self-service. `[Z-pay]`
- Vacation in-advance salary. Quote: "Easily process early salary payments for employees going on vacation, whether for the current month or multiple months ahead." `[Z-pay]`
- Vacation encashments; service termination benefit encashments; air tickets; business travel; company expenses; provisions calculator; salary package templates. `[Z-pay]`
- End of service and final settlement. Quote: "ZenHR automates gratuity calculations, final settlements, and deductions based on your country's labor laws, including notice periods, unused leave, and service duration." `[Z-pay]`
- Employees' financial requests; health insurance deduction handling. `[Z-pay]`
- Gross-up salary calculator (Egypt localization). `[Z-pay]`
- Payroll journal entries export to accounting systems. `[Z-pay]`

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- WPS file generation and submission. Quote: "Stay ahead of compliance with automated Wage Protection System (WPS) file generation and submission... every payroll cycle meets MOHRE standards." `[Z-uae]`
- SIF/bank formats. Quote: "ZenHR HR software supports generating UAE WPS payroll files (SIF/format for banks)..." `[Z-uae]`
- Bank salary transfer templates. Quote: "generate country-specific WPS files and export salary transfer reports in the required formats for your bank." `[Z-pay]`
- DoPay integration. Quote: "Pay employees through DoPay accounts and cards, including those without a bank account, and offer early access to earned wages." (marketplace listing, KSA-oriented) `[Z-mkt]`
- Mudad and Muqeem (KSA) native integration. `[Z-home]` `[Z-mkt]`
- Direct payment from payroll to bank, exchange houses, payment status tracking, reconciliation: not found.

### Expenses and travel
- Business trip requests; air ticket requests; company expenses; Almatar travel integration. `[Z-ess]` `[Z-pay]` `[Z-mkt]`

### Benefits, insurance and allowances
- Health insurance in payroll; Tameeni and Amanleek insurance integrations (KSA); Altibbi virtual healthcare. `[Z-pay]` `[Z-mkt]` `[Z-ess]`

### Recruitment and hiring (ZenATS)
- AI CV parser, AI matching with match percentages, AI writing assistant (job descriptions, emails). `[Z-ats]`
- LinkedIn Jobs posting and Apply Connect (Easy Apply); screening from LinkedIn profiles. `[Z-ats]`
- Career page builder (Arabic and English). `[Z-ats]`
- Boolean search, talent pool, candidate tags, referral system, social-media parsing, Google Maps office location. `[Z-ats]`
- Zoom video interviews (panel, screen share); SMS reminders; email templates and delivery status; automated stage emails. `[Z-ats]`
- Testello assessments; invite hiring managers and agencies; candidate timeline and comments. `[Z-ats]`
- Public vacancies and social sharing; one-time CV data migration; company document center. `[Z-ats]`
- Recruitment analytics (time to hire, fill rate). `[Z-ats]`
- Intelligent offer-letter generation. `[Z-uae]` `[Z-ai]`

### Performance, goals and reviews
- OKRs; competency evaluations; custom evaluation templates and cycles; automated review cycles; self-evaluations. `[Z-perf]`
- Evaluation follow-up workflow (tasks, development goals, check-ins); evaluation stages overview; general factors; 360-degree feedback (UAE page). `[Z-perf]` `[Z-uae]`
- Bell-curve rating distribution and calibration recommendations (AI page). `[Z-ai]` vendor claim

### Learning and development
- Lumofy (skills-based learning) and Classera/LeadXera (training management) integrations. `[Z-mkt]`
- In-app training: onboarding or training tasks in task management only. `[Z-ess]`

### Engagement, surveys and recognition
- Not found (apart from OKRs).

### Communication (chat, announcements, intranet, video)
- Slack and Zoom integrations only. `[Z-mkt]`
- Intercompany chat, announcements: not found.

### Helpdesk, requests and workflows
- Requests and approvals: "Centralized, automated workflow for all HR requests"; approval cycles; approval override. `[Z-ess]`
- Task management (assign, track onboarding or training tasks). `[Z-ess]` `[Z-emp]`

### Assets and IT
- Asset management ("assign, track, and recover property"). `[Z-emp]`

### Reports, analytics and dashboards (including custom reports and workflow builders)
- Analytic dashboards with customizable widgets; custom report builder (filter, sort, choose fields); pre-built templates; localized compliance reports (GOSI, WPS, tax, insurance). `[Z-rep]`
- Workflow builder: not found (approval cycles only).

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- "Fully compliant with MOHRE and UAE WPS"; WPS reports "in the format required by MOHRE". `[Z-uae]`
- Saudization compliance tracking (via Claude connector description). `[Z-mkt]`
- GOSI (KSA) native; Muqeem. `[Z-mkt]`
- Gratuity by contract type. Quote: "Accurate end-of-service (gratuity) calculations based on contract type, tenure, and reason for termination." `[Z-uae]`
- Workweeks and currencies. Quote: "Support for multiple workweeks, holidays, and currencies across free-zone and mainland companies." `[Z-uae]`
- Emiratisation, GPSSA, labour card, PRO: not found on the UAE page.

### Accounting and ERP integrations
- SAP S/4HANA, SAP Business One, SAP ByDesign, Oracle NetSuite, Microsoft Dynamics 365 F&O, Odoo, QuickBooks, Xero. `[Z-mkt]`

### Security and admin (roles, SSO, audit)
- User roles and permissions; activity audit trail (timesheet notes); enterprise security. `[Z-emp]` `[Z-ai]`
- Two-factor authentication recommended; SOC 2 Type II renewal (release-note items, names only). `[Z-rn]`
- SSO: not found.

### AI features
- Workforce analysis, turnover intelligence, executive summaries, board-ready presentations, scenario modeling, hiring recommendations. `[Z-ai]` vendor claim
- Off-cycle spending visibility and payroll anomaly alerts. `[Z-ai]` vendor claim
- Leave analytics, absenteeism detection, coverage forecasting, policy compliance checks. `[Z-ai]` vendor claim
- AI candidate screening and ranking; AI job description generation. `[Z-ai]`
- Claude and ChatGPT connectors: "Connect ZenHR to Claude and instantly ask questions about your workforce, generate HR reports, track Saudization compliance." `[Z-mkt]`

### Other
- Ejari (KSA tenancy) integration; Slack integration. `[Z-mkt]`
- ZenTV: "Manage Your Office Screens Directly From ZenHR" (blog post 21 September 2026; title only, post body not opened). This is digital signage and the only item of its kind in this set. `[Z-rn2]`
- ZenHR x Foodics integration (blog post 6 October 2024; title only). `[Z-rn2]`
- Release notes (blog post "New ZenHR Features & Security Updates for 2026", items dated 1 July 2026): HR Letters enhancements; Business Travel Management enhancements; Asset Management Permissions; Competency-Based Assessments; Account Security and SOC 2 renewal; two-factor authentication recommended. Item names only. `[Z-rn]`
- Help centre exists (Freshdesk, https://help.zenhr.com/en/support/home): folders ZenHR, ZenATS, Labor Laws; popular articles: Other Financial Integration; How To Use ZenHR As An Employee - Web; How to Assign User Roles; How To Generate HR Letters?. Titles only. `[Z-help]`
- Not opened: `/en/mobile`, ZenHR pricing, case studies, FAQs page, help-centre article bodies.

---

## 3. Paylite (Paylite HRMS, GCC; the working domain is paylitehr.com)

Retrieved 2026-11-29. `paylite.ae` did not resolve (DNS failure); the real site is paylitehr.com.

URL keys (Tier 1, https://www.paylitehr.com): `[P-home]` / , `[P-hr]` /hr-software.html , `[P-pay]` /platform/payroll-hub/ , `[P-core]` /platform/core-hr/ , `[P-ta]` /platform/time-attendance/ , `[P-ess]` /platform/employee-portal/ , `[P-tal]` /platform/talent-management/ , `[P-hire]` /platform/workforce-planning-hiring/ . Tier 3 (blog on vendor site): `[P-let]` /best-hr-letter-management-system/ , `[P-lv]` /best-leave-management-software/ . `[P-wps]` = https://www.paylitehr.com/wps.html (re-read as raw markdown; an earlier extraction wrongly returned no features). GP integration page = https://www.paylitehr.com/gp-integration.html.

### Core HR and employee records
- Central employee database; transfers and contracts; salary progression; configurable HR workflows. `[P-hr]`
- Skill profiles; education and professional profiles. `[P-core]`
- Document alerts for passport, visa, work permit, driving licence expiry; custom document alerts; document templates. `[P-core]`
- Issued-asset tracking (laptops, ID cards). `[P-hr]` `[P-core]`
- Air ticket management. `[P-core]`
- Communication & events, surveys. `[P-core]`

### Org chart and positions
- "Manage departments, positions, and reporting relationships." `[P-hr]`

### Documents, e-signature and letters
- Letter management: template management, automatic data population, template customization, approval workflows, document storage, access controls (Tier 3). `[P-let]`
- Self-service letters such as experience or salary certificates. `[P-ess]`
- E-signature: not found.

### Onboarding and offboarding
- Proactive onboarding with welcome message, joining information, "My Tasks and Training", company calendar. `[P-hire]`
- Offboarding: "Seamless Resignation Management", automated clearance, simplified settlement, exit interviews, settlement sign-offs. `[P-hire]`

### Time off and leave
- Types: annual, sick, maternity, parental, Hajj, emergency, compensatory, configurable. Automated balances and accruals; multi-level approvals; multi-company and multi-location. `[P-lv]` (Tier 3)
- Absence requests; leave history. `[P-ess]`

### Attendance, shifts and timesheets
- Shift management and patterns; attendance regularization; overtime and comp-off; WFH and outdoor duty; public holidays; policies. `[P-ta]`
- Geolocation tracking; biometric and RFID integration; mobile check-in. `[P-ta]` `[P-hr]`
- Odd-punch/missed-punch adjustment requests; late-in and early-out requests. `[P-ess]` `[P-ta]`
- Timesheets: clients, projects, tasks, project budget management, approval flows, log on behalf, billed hours. `[P-ta]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- One-click payroll; configurable components; payroll review and approval. `[P-pay]`
- Advances. Quote: "Paylite automatically tracks advance details, repayments, and deductions within its payroll system." `[P-pay]`
- Loans and advances applications. `[P-hr]` `[P-ess]`
- Variable pay. Quote: "Effortlessly manage variable pay components like commissions, bonuses, and overtime." `[P-pay]`
- Gratuity, EOSB, full and final settlement; pension calculations; "Pension for Nationals". `[P-home]` `[P-hr]`
- Salary history; payroll reports; leave and attendance integration. `[P-hr]`
- AI-powered salary reconciliation; payroll anomaly identification. `[P-pay]` `[P-hr]` vendor claim
- Benefits management; data-driven insights for financial planning. `[P-pay]`
- Multi-country payroll: UAE, KSA, Qatar (SIF), Kuwait (bank-integrated), Oman (PASI), Bahrain (GOSI), Egypt, Jordan (SSC), Lebanon (NSSF). `[P-home]`
- Multi-entity: stated on `/wps.html` ("multi-company, multi-branch, and multi-country payroll"). Off-cycle, multi-currency: not found.

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- Quote: "Automated WPS, SIF, and EIF file generation." `[P-home]` (EIF is a file type we have not seen elsewhere in this set.)
- Quote: "Supports multi-bank payroll transfers." `[P-home]`
- Quote: "Paylite automatically generates WPS-compliant payroll files, eliminating manual data entry." `[P-pay]`
- Bank connectivity: file-based only. `/wps.html` (read raw) quote: "Paylite HRMS generates WPS-compliant bank transfer files that can be used with approved banking systems for salary processing and employee payments." and "generating bank-compliant salary transfer files after payroll completion". `https://www.paylitehr.com/wps.html`
- Exchange houses, salary cards, status tracking: not found. ("20+ out-of-the-box integrations (ERP, banking, ...)" is a generic claim.) `[P-hr]`
- `/wps.html` FAQ also states: multi-company, multi-branch, multi-country payroll; bilingual Arabic and English payslips and reports; calculations for overtime, allowances, deductions, commissions, bonuses, leave salary and end-of-service. (This answers the multi-entity item below.)

### Expenses and travel
- Reimbursement requests; air ticket requests; "Expense" referenced only as reimbursement. `[P-ess]` `[P-core]`

### Benefits, insurance and allowances
- Benefits management in payroll (listed). `[P-pay]`

### Recruitment and hiring
- Workforce planning: headcount planning and budgeting, identify staffing requirements. `[P-hire]` `[P-hr]`
- AI-powered JD creator, job posting, resume management, AI CV parsing, AI shortlisting, interview scheduling, centralized interview feedback, reference tracking, offer letters. `[P-hire]` `[P-hr]`

### Performance, goals and reviews
- PMS form builder, appraisal initiation, 1-on-1 feedback, 360, KPI management, goal setting, competency, performance reviews, 9-box grid, continuous feedback, AI-generated appraisal recommendations, department-level insights. `[P-tal]` `[P-hr]`
- Succession planning; identify high-potential employees; personalized development plans. `[P-tal]`

### Learning and development
- Course management, training allocation, learning paths, training attendance with reminders, integrated assessments, certificate upload, training reports. `[P-tal]`

### Engagement, surveys and recognition
- Employee surveys and feedback; rewards and recognitions; employee wellbeing; communications and events. `[P-tal]`

### Communication (chat, announcements, intranet, video)
- HR announcements and notifications; communication and events; WhatsApp self-service. `[P-ess]` `[P-hr]`
- Quote (name only): "WhatsApp ESS" under Employee Self-Service. `[P-hr]`
- Chat, video: not found.

### Helpdesk, requests and workflows
- Configurable HR workflows; multi-level workflows with auto approvals; request status tracking; "Automate approvals, notifications, data transfers, payroll generation, overtime calculations...". `[P-ess]` `[P-pay]`

### Assets and IT
- Asset details and allocation management. `[P-core]`

### Reports, analytics and dashboards (including custom reports and workflow builders)
- HR reports and analytics; advanced reporting; payroll reports; attendance reports (daily punch, daily attendance sheet, overtime hours, request statuses); recruitment analytics; talent analytics; AI analytics. `[P-core]` `[P-ta]` `[P-hr]`
- Custom report builder: not found. Customizable form builder (PMS forms) yes.

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- "MoHRE Payroll Compliance Engine"; "Fully aligned with MoHRE requirements." `[P-home]` `[P-hr]`
- Pension calculations for UAE nationals (GPSSA by implication; GPSSA not named). `[P-hr]`
- Visa and work-permit expiry alerts. `[P-core]`
- Emiratisation tracking, labour card, PRO: not found.

### Accounting and ERP integrations
- ERP/accounting integrations, "export to SAP for posting salary and accrual data". `[P-pay]`
- 20+ integrations (ERP, banking, biometric, BI, workflow, LMS, ATS, GCC compliance systems), names not given. `[P-hr]`

### Security and admin (roles, SSO, audit)
- Security policies, multi-level approvals, data encryption, user access control (role-based access, activity tracking). `[P-home]` `[P-ess]`

### AI features
- AI job description generation; AI CV parsing; AI resume screening; candidate shortlisting; AI appraisal recommendations; department performance insights; salary reconciliation; payroll anomaly identification. `[P-hr]` vendor claim

### Other
- Multi-country support with per-country compliance (see payroll). `[P-home]`
- Microsoft GP integration (read): posting of salary, indemnity and air ticket accruals; data sets listed: regular payroll journal, leave provisions, gratuity provisions, air ticket provisions, cost-centre records, earnings and deductions breakup, advance and loan details, reimbursement details, end-of-service benefits, provisions reversal; real-time API or manual export/import. `https://www.paylitehr.com/gp-integration.html`
- Snippet-only (page not opened): a free Nitaqat (Saudization) calculator tool at https://www.paylitehr.com/nitaqat-calculator.html. KSA tool, listed for completeness.
- Help centre or release notes: searched site-wide (two searches), none found; only blog posts and the pages above were returned. Other blog posts were not opened.

---

## 4. Yomly (UAE enterprise; yomly.com)

Retrieved 2026-11-29.

URL keys (Tier 1): `[Y-home]` https://yomly.com/ , `[Y-pay]` /payroll-software/ , `[Y-hr]` /hr-software/ , `[Y-perf]` /employee-performance-management-software/ , `[Y-rep]` /hr-reporting-data-dashboards/ , `[Y-shift]` /employee-shift-scheduling-software/ , `[Y-ben]` /employee-benefits-management-software/ , `[Y-exp]` /expense-claim-management-software/ , `[Y-mp]` /fully-managed-payroll-services-uae/ , `[Y-plat]` /our-platform/ , `[Y-help]` https://help.yomly.com/hc/en-gb/categories/5770143799836-Help (article titles) , `[Y-rn]` https://help.yomly.com/hc/en-gb/categories/5127833882780-Release-notes (titles). Release notes bodies and FAQ articles were not opened.

### Core HR and employee records
- Employee database; secure document and data management; compensation management; employee engagement (module name). `[Y-hr]`
- Customizable workflows; multilingual interface. `[Y-hr]`
- Custom data container linked to an employee profile; Employee Contacts report; employment anniversary notifications; portal logo setting. `[Y-help]` (titles only)
- Audience groups (assign employees to groups; limit letter types to audiences). `[Y-help]` (titles only)

### Org chart and positions
- Organisation management: teams, sub-organisation units, addresses feature. `[Y-help]` (titles only)

### Documents, e-signature and letters
- Letter and document requests; default letter-template tags; limit letter request types to audiences; letter request on mobile (May 2026 release). `[Y-hr]` `[Y-help]` `[Y-rn]` (titles)
- Document management; e-signature: not found.

### Onboarding and offboarding
- "Faster, Paperless Onboarding"; onboarding and offboarding module. `[Y-hr]`

### Time off and leave
- Leave management; custom leave status; GL code per leave type; unpaid leave only after annual balance used; maximum occurrences, notice period, maximum duration per leave type. `[Y-help]` (titles only)
- Leave push notifications on mobile (Oct 2026); calendar visibility improvements (Aug 2026); Google Calendar integration. `[Y-rn]` `[Y-help]` (titles)

### Attendance, shifts and timesheets
- Time and attendance with attendance rules, grace period, BioTime integration, clocking report. `[Y-help]` (titles only)
- Shift scheduling: rota creation, consecutive shift warnings, shift assignment approvals, overtime calculation and lieu days, shift exceptions, shift insights dashboard, bulk Excel import of schedules, mobile approvals. `[Y-shift]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- Multiple pay cycles per department, region or contract type; custom salary structures per employee; overtime and bonus automation. `[Y-pay]`
- Multi-currency: "multi-country, multi-currency salaries." `[Y-pay]`
- Gratuity and EOS: "calculates gratuity and end-of-service benefits based on UAE labor law." `[Y-pay]`
- General ledger and JV codes; ERP/accounting link. `[Y-pay]`
- Payroll approval process; payslips; reporting dashboards. `[Y-pay]`
- Import pay run adjustments; leave encashment and EOS leave-encashment recovery settings; add a currency option; company code; reports from pay runs. `[Y-help]` (titles only)
- Payslips on mobile; payslip push notifications (Oct 2026). `[Y-rn]` (title)
- Loans and advances: not found. Off-cycle: not found.

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- Quote: "Yomly generates WPS-compliant SIF files required by the UAE Ministry of Labour." `[Y-pay]`
- Quote: "The system also generates accurate WPS files for your specific local banks." `[Y-pay]`
- Quote: "ensures format accuracy for direct bank submission" (file submission by the customer). `[Y-pay]`
- Managed service: "manages salary transfers" and "prepares and validates WPS files". `[Y-mp]`
- Bank API connectivity, exchange houses, status tracking: not found.

### Expenses and travel
- Expense claim types, multi-level approval, FX rates handling, cost-centre assignment, HR and payroll integration, fraud controls; AI receipt scanning (Nov 2026 release title). `[Y-exp]` `[Y-rn]`
- Configure expense types; multiple items per claim; expense request on mobile. `[Y-help]` (titles only)
- Airfare destinations (air tickets as a benefit). `[Y-help]` (titles only)

### Benefits, insurance and allowances
- Configurable benefits of all types: employee offers, medical and group life, end-of-service, grading, eligibility rules, benefits dashboard. `[Y-ben]`

### Recruitment and hiring
- Recruitment tools mentioned; ATS appears only in the FAQ and report list. `[Y-rep]`
- Detail: not found.

### Performance, goals and reviews
- Goals/KPI/targets (SMART), reviews, self-assessment, manager feedback, 360-degree, goal templates by role, review cycles with reminders. `[Y-perf]`
- Employee surveys. `[Y-perf]`

### Learning and development
- Not found.

### Engagement, surveys and recognition
- Surveys (listed under performance); employee engagement module name. `[Y-perf]` `[Y-hr]`

### Communication (chat, announcements, intranet, video)
- Not found.

### Helpdesk, requests and workflows
- Customizable HR approval workflows; workflow engine for goal updates, reviews, approvals, reminders. `[Y-hr]` `[Y-perf]`

### Assets and IT
- Not found.

### Reports, analytics and dashboards (including custom reports and workflow builders)
- Next-Generation Reporting: report designer, branded reports, reusable report library, export to Excel/CSV/Word/PDF/PowerPoint, scheduled email delivery, notifications when ready. `[Y-rep]`
- Dashboards by department/location/role; mobile access to key reports. `[Y-rep]`
- Data dump and custom report export (help titles). `[Y-help]`

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- WPS and "UAE labour law compliance". `[Y-pay]`
- Emiratisation, MOHRE reports, visa tracking: not found.

### Accounting and ERP integrations
- GL and JV codes; ERP or accounting integration (names not given). `[Y-pay]` `[Y-home]`

### Security and admin (roles, SSO, audit)
- Google SSO and Azure Active Directory SSO instructions; MFA (July 2026 release); audience-based permissions. `[Y-help]` `[Y-rn]` (titles only)

### AI features
- AI receipt scanning (title only). `[Y-rn]`
- No other AI features found.

### Other
- Managed payroll as a service: monthly payroll processing, inputs validation and reconciliation, approvals governance, WPS and statutory compliance, EOSB and final settlements, payslip support, multi-entity support, audit-ready records, dedicated payroll specialists. `[Y-mp]`
- Navigation improvements (Mar 2026 release title). `[Y-rn]`

---

## 5. Keka (India-first; UAE and global pages exist)

Retrieved 2026-11-29. Keka's default site is India-centred (PF, ESI, TDS). It has a UAE edition (https://www.keka.com/ae) and a UAE help section. India-only items are not listed below as features; they are noted once. The Firecrawl fetch sometimes returns different regional variants for the same path (for example `/payroll-processing` returned a page that mentioned WPS; `/timekeeping` returned the Philippines edition; `/global-payroll-software` returned the US edition); the extractor's quotes are as served.

URL keys (Tier 1, https://www.keka.com unless noted): `[K-ae]` /ae , `[K-aepay]` /ae/payroll-software , `[K-aewfm]` /ae/workforce-management-software , `[K-pp]` /payroll-processing , `[K-pay]` /payroll-software (India) , `[K-gp]` /global-payroll-software (US page) , `[K-hr]` /hr-software , `[K-hris]` /hris , `[K-tk]` /timekeeping (PH page) , `[K-exp]` /expense-management-software , `[K-ob]` /employee-onboarding-software , `[K-hd]` /helpdesk , `[K-hire]` /hiring-software , `[K-perf]` /performance-management-software , `[K-lms]` /learning-management-system , `[K-eng]` /employee-engagement-software , `[K-rr]` /rewards-and-recognition , `[K-ai]` /keka-ai , `[K-an]` /hr-analytics-software , `[K-mkt]` /marketplace , `[K-home]` / , Tier 3 (vendor blog) `[K-uaeguide]` /best-payroll-software-in-the-uae . Help centre `[K-help]` = https://help.keka.com/hc/en-us (section index pages, titles only); `[K-helpAE]` = .../sections/39928140951185-AE-Payroll ; `[K-helpLoan]` = .../sections/39013095228049-Loans-Advances .

### Core HR and employee records
- Complete employee profiles, real-time updates everywhere, multi-entity and multi-location, built-in compliance, workflows and automations, audit ready, org chart, people analytics. `[K-hris]`
- Help sections: Organization and Employees; Onboarding and Probation; Background Verification; Roles and Privileges; Documents; Assets; Employee Exits; Notifications. `[K-help]` (titles only)
- Emirates ID, residence visa, work permit and labour card expiry tracking for expatriates. Quote: "Keka tracks Emirates ID, residence visa, work permit, and labour card expiries for your expatriate workforce." `[K-ae]`

### Org chart and positions
- Org chart (HRIS). `[K-hris]`

### Documents, e-signature and letters
- Offers and signatures; candidate portal. `[K-ob]`
- Docusign, TRUESigner ONE and OfferX integrations. `[K-mkt]`
- Letters from templates: HR templates exist as a resource only; in-product letter generation not found. `[K-home]`

### Onboarding and offboarding
- Onboarding with candidate portal, compliance-ready paperwork, employee profile creation; checklists "joining or leaving"; preboarding; background verification; probation. `[K-ob]` `[K-hr]` `[K-help]` (titles)
- Employee exits section. `[K-help]` (title only)

### Time off and leave
- Leave types, accruals, carry forward; manager approvals from one tab; balances update automatically; leave year-end processing; leave advance policies. `[K-tk]` `[K-aewfm]` `[K-help]` (titles)

### Attendance, shifts and timesheets
- Attendance for field and remote staff via biometric, web, mobile; GPS-checked mobile logs, offline logging; fixed, rotating, flexible, split and multiple shifts; shift swaps. `[K-tk]` (PH edition) `[K-aewfm]`
- UAE: "120+ biometric devices, geofenced check-ins, offline kiosks, 24x7, 12-hour, and demand-based shifts." `[K-ae]`
- Overtime and deviation calculation; rules by team or role; lock attendance at cutoff and send to payroll; adjustments after cutoff. `[K-aewfm]` `[K-tk]`
- Timesheets with projects (PSA). `[K-aewfm]` `[K-home]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- Pay groups; custom pay structures; maker-checker validation; approval workflows; role-based access; payroll anomaly checks; revisions without full rerun. `[K-pp]`
- Full-and-final settlement; arrears; mid-month changes; payslips and F&F documents. `[K-pp]`
- Payroll across entities, pay groups, locations in one run. `[K-pp]`
- Finance-ready payroll journals each cycle. `[K-pp]`
- UAE: "Keka runs a separate payroll for each mainland and free zone trade licence on one platform." `[K-ae]`
- UAE: sick leave payout calculations; annual leave advance payouts; air ticket entitlement tracking; EOSB and gratuity management; "AI-powered error checks". `[K-aepay]`
- UAE help articles: fixed LOP deduction based on annual salary; multi-year air-ticket claims; last claim date for air ticket policies; gratuity calculation on 365 days; sick leave payment for GCC; annual leave advance in GCC; air ticket benefits in the GCC; EOS gratuity in GCC. `[K-helpAE]` (titles only)
- Loans: loan categories and policies, category-wise loan EMI in payroll, ongoing loans, loan policy assignments. `[K-helpLoan]` (titles only)
- Multi-currency: Keka's UAE guide says "Multi-Currency Support: Handle salaries and allowances for both local and expatriate employees." `[K-uaeguide]` (Tier 3). Page `[K-pp]` did not mention it.
- Off-cycle payouts: "Approved expenses sync to payroll or off-cycle payouts." `[K-exp]`
- India-only (not listed): PF, ESI, PT, TDS, Form 16, LWF.
- Global payroll native country engines, EOR, managed services, payroll expert (global marketing; countries not listed). `[K-gp]` `[K-pay]`

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- Quote: "Generate salary information files (SIF) and payroll reports required for WPS salary transfers with built-in validations." `[K-aepay]`
- Quote: "Keka generates WPS-ready payroll files so you can submit salary payments to banks in the required format without manual preparation or corrections." `[K-pp]`
- Quote: "validating employee salary data against WPS requirements ... reducing rejection risk." `[K-aepay]`
- Raw section "Disburse and close the cycle" (read directly): "Complete payroll with employee payouts, document distribution, and audit-ready records generated automatically. Access payroll registers, salary summaries, variance reports, and reconciliation reports whenever needed." Direct bank payment from Keka is not stated; the WPS sentence is file-based. `[K-pp]`
- Reconciliation reports: present (quote above). Bank connectivity, exchange houses, payment status tracking: not found.

### Expenses and travel
- Travel and business expenses, mileage and field expenses, reimbursements, advances and settlements, category spend locks, policy-breach detection, receipt scanning, bulk mobile approvals, pay-cycle sync, multi-entity travel claim routing, expense insights. `[K-exp]`
- Travel desk (MyBiz for Keka Traveldesk) and Zoho/Tally/QuickBooks integrations. `[K-mkt]`

### Benefits, insurance and allowances
- Allowance and perk management (help section titles). `[K-help]`
- Benefits administration page is US-oriented (medical, dental, 401(k)); not applicable. `https://www.keka.com/payroll-benefits` (served as /us/payroll-benefits)
- DIFC DEWS contributions in help: "Managing DEWS Contributions in Keka (DIFC Free Zone)". `[K-helpAE]` (title only)
- GCC social insurance contribution articles ("Understanding Social Insurance Contributions for GCC Countries", "Key Changes for Oman and Saudi Arabia"). `[K-helpAE]` (titles only)

### Recruitment and hiring
- Contextual job descriptions, AI profile scoring and screening, automated interview scheduling across panels and time zones, automated follow-ups, pipeline analytics, funnel conversion; talent sourcing, screening and interviews, hiring analytics (module names). `[K-hire]` `[K-home]`
- Job boards in marketplace include Bayt, Indeed, Naukri, LinkedIn, Glassdoor. `[K-mkt]`

### Performance, goals and reviews
- Goal creation with AI recommendations; flexible review cycles and templates; 1:1 scheduling, AI-recommended agendas, captured action items; 9-box; bell curve; career paths; AI upskilling. `[K-perf]`
- Separate modules named: 360 reviews, OKRs and goals, performance analytics, skills and career path. `[K-home]`

### Learning and development
- LMS: courses built quickly, skill gaps and assignment, engagement, learning impact, off-the-shelf compliance courses, automated compliance training, audit-ready reports. `[K-lms]`
- Udemy and several LMS integrations. `[K-mkt]`

### Engagement, surveys and recognition
- Engagement hotspots, employee voice, recognition insights, peer and values-based recognition, awards and rewards. `[K-eng]`
- Social recognition, badges, birthday and anniversary celebrations, gifts, approvals and budgets for recognition, rewards partner connection. `[K-rr]`
- Help: Feedback and Praise, Polls, Surveys, Announcements, Pulse, Rewards, Articles. `[K-help]` (titles only)

### Communication (chat, announcements, intranet, video)
- Announcements, articles, polls (help titles); Slack and Teams integrations. `[K-help]` `[K-mkt]`

### Helpdesk, requests and workflows
- AI helpdesk: personalized answers grounded in HR data and policies, routing to the right owner, SLAs by complexity, resolution analytics (volume by department, AI resolution rate). `[K-hd]`
- Workflows and automations in HRIS. `[K-hris]`

### Assets and IT
- Assets (help section). `[K-help]` (title only)

### Reports, analytics and dashboards (including custom reports and workflow builders)
- HR analytics: headcount growth, attrition, attendance trends, employee pulse. `[K-an]`
- Scheduled reports ("Reports that land in your inbox"). `[K-hr]`
- Custom Reports for Leave (release note title). `[K-help]`
- Payroll analytics, hiring analytics, performance analytics, PSA analytics (module names). `[K-home]`

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- Emiratization: quote: "reports live Emiratization ratios to MOHRE against your quota targets." `[K-ae]` (vendor claim; no detail beyond this sentence)
- GPSSA: "GPSSA and statutory compliance" (list item). `[K-aepay]`
- Visa, work permit, Emirates ID, labour card expiry (see core HR). `[K-ae]`
- WPS (see UAE payments). 
- PRO services: not found.

### Accounting and ERP integrations
- Xero, Stripe, Salesforce, Jira, QuickBooks, Zoho Books, Tally, NetSuite (marketplace names). `[K-home]` `[K-mkt]`
- "ERP and accounting integrations" on the UAE payroll page. `[K-aepay]`
- Public API documented in help centre (API section). `[K-help]` (title only)

### Security and admin (roles, SSO, audit)
- Roles and privileges; SSO via Okta, Azure AD, JumpCloud, OneLogin (marketplace names); audit log on AI interactions. `[K-mkt]` `[K-ai]` `[K-help]`

### AI features
- Keka AI answers across payroll, attendance, hiring, performance with source citation; drafts and coordinates workflow steps; flags attrition risk, payroll anomalies, goal drift. `[K-home]` `[K-ai]` vendor claim
- Keka Copilot; Keka embedded AI; Keka MCP Server (also "Keka MCP Connector" in help). `[K-ai]` `[K-help]`
- Chat actions: download payslip, apply leave, approve requests. `[K-ai]` (page says waitlist; may not be generally available)
- Natural-language workforce trend analysis; candidate screening; JD drafting. `[K-ai]`

### Other
- Project Services Suite: timesheets, deal management, resource management, billing and invoicing, PSA analytics, project and task management (navigation labels only; pages not opened). `[K-home]`
- Marketplace of 100+ integrations; Keka Academy; background verification vendors; POSH training. `[K-mkt]`
- Not opened: Keka release notes section, Handbooks, most help articles.

---

## 6. GulfHR (gulfhr.com)

Retrieved 2026-11-29. The official site is a single marketing page (anchors only, no module pages, no help centre, no release notes found). Everything below is vendor claim; there are no feature descriptions beyond one or two lines each. Depth is much lower than any other vendor.

URL keys: `[G-home]` https://www.gulfhr.com/ (Tier 1). Tier 2 listings: `[G-zh]` https://zoftwarehub.com/products/gulfhr/overview , `[G-ws]` https://www.wesuggestsoftware.com/hr-software/gulfhr-2/ . Three use-case PDFs linked from the page were not opened.

### Core HR and employee records
- HR admin and company set-up (names only). `[G-zh]`
- Employee profiles and document storage. `[G-ws]` (Tier 2)
- Digital document management, contract management, visa tracking. `[G-home]` ("Document Fortress")

### Org chart and positions
- Not found. Manpower planning (name only). `[G-zh]`

### Documents, e-signature and letters
- E-signatures. `[G-home]` vendor claim

### Onboarding and offboarding
- Onboarding workflows (inside recruitment); onboarding workflows and checklists. `[G-home]` `[G-ws]`

### Time off and leave
- Advanced leave policies, approval workflows, holiday calendars, balance tracking. `[G-home]`

### Attendance, shifts and timesheets
- Biometric integration, GPS tracking, shift management, overtime calculations, facial recognition, location verification. `[G-home]`
- Geofenced attendance with AWS Rekognition (use-case PDF title). `[G-home]`
- Time tracking and timesheets. `[G-ws]`

### Payroll (calculation, payslips, bonuses, loans and advances, deductions, overtime, end of service, final settlement, off-cycle payments, pay groups, multi-entity, multi-currency)
- Payroll processing and payslips; "Payroll in 30 minutes". `[G-home]` `[G-ws]`
- Details on loans, gratuity, settlement, multi-currency: not found.

### UAE payments and WPS (SIF generation, bank connectivity, direct payment from payroll, exchange houses, salary cards, payment status tracking, reconciliation)
- Quote: "Automated WPS file generation, IBAN validation, bank integration." `[G-home]`
- "Banks integration" (bank connectivity named, depth not described). `[G-home]`

### Expenses and travel
- Expense claims (self-service list). `[G-home]`

### Benefits, insurance and allowances
- Not found.

### Recruitment and hiring
- ATS with AI screening, interview scheduling, offer management; AWS AI resume parsing and HireFinch.ai AI-led interviews and skill assessments (use-case PDF title). `[G-home]`

### Performance, goals and reviews
- 360-degree reviews, KPI tracking, goal management, succession planning. `[G-home]`
- Performance reviews and goals. `[G-ws]`

### Learning and development
- Training and development (module name). `[G-zh]`

### Engagement, surveys and recognition
- Not found.

### Communication (chat, announcements, intranet, video)
- Push notifications on mobile app only. Not found otherwise.

### Helpdesk, requests and workflows
- Custom approval workflows, automated notifications, rule-based actions; "50+ Automated Workflows" (count is a vendor claim). `[G-home]`

### Assets and IT
- Not found.

### Reports, analytics and dashboards (including custom reports and workflow builders)
- "50+ Built-in Reports", custom reports, predictive analytics, workforce insights. `[G-home]` vendor claim
- HR reports and analytics dashboards. `[G-ws]`

### Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services)
- UAE labour law, Saudi GOSI, "automated updates". `[G-home]`
- Visa tracking (see documents). Emiratisation: not found.

### Accounting and ERP integrations
- SAP, Oracle, Dynamics 365, Xero, API-first. `[G-home]`
- "Integrations via API and webhooks." `[G-ws]` (Tier 2)

### Security and admin (roles, SSO, audit)
- Role-based access and permissions (Tier 2); audit trail reporting; ISO-certified hosting (certification not listed as a feature). `[G-ws]` `[G-home]`

### AI features
- AI screening in ATS; AI resume parsing; AI interviews (use-case title). `[G-home]` vendor claim

### Other
- Data migration with zero downtime (service). `[G-home]`

---

## Pages and tools that did not work

- `www.paylite.ae`: DNS failure. Real domain `paylitehr.com` used.
- `WebFetch` failed for www.bayzat.com (host not resolvable from this session; no other host was tried with it) and `curl` to bayzat.com failed through the session proxy. Firecrawl worked for all other fetches. The session's network allowlist blocks both.
- Not opened (low value or not found): Bayzat `/bayzat-studio`, `/security`, `/timesheet-billing-software`, `/employee-events-software`, individual and motor insurance pages, `/small-businesses` and other segment pages; Bayzat help-centre article bodies (only category and section index pages read); ZenHR `/en/mobile`, `/en/zenhr-pricing`, case studies; GulfHR's three PDFs; Keka PSA module pages, `/360-degree-review-software`, `/okr-software`, `/skills-management-software`, `/talent-sourcing`, `/screening-interviews`, `/payroll-compliance`, `/managed-services`, `/payroll-analytics`, Keka help article bodies and Keka release-notes section; Yomly help article bodies and release-notes bodies; Paylite blog pages beyond two; Yomly FAQs in `help.yomly.com` (sections only, no articles).
- Keka "Feature updates" help section returned no article titles to the extractor.
- Review sites (G2, Capterra, Software Advice) were not used for features; the only Tier 2 sources are two thin GulfHR listings.

## Anything unusual

1. Bayzat is the only vendor in this set with a salary payment product alongside payroll: Lulu Exchange payroll (cash, bank account or FAB MyPay salary card, with a payment status page and a funds-confirmation step), Transfermate (global payroll and vendor payments) and AED/USD global accounts. It is a partner flow (customer wires funds to Lulu, then confirms), not a direct bank API from Bayzat; bank WPS submission is a separate file path.
2. Paylite names a third file type: "WPS, SIF, and EIF". Not seen elsewhere.
3. Keka's UAE edition claims live Emiratization ratio reporting to MOHRE, plus Emirates ID, visa, work permit and labour card expiry tracking. The earlier competitor analysis (2026-11-25) noted that no vendor showed Emiratisation evidence; this is a vendor claim on a Tier 1 page, one sentence, no screenshots or help article.
4. Keka help centre has UAE-specific articles (DEWS for DIFC, GCC social insurance, sick leave and annual leave advance payments, multi-year air ticket claims). Titles only.
5. ZenHR lists Claude and ChatGPT connectors and Keka lists an MCP server (page says waitlist).
6. Bayzat "Studio Apps" claims AI generates custom HR apps from a plain-language description. Marketing claim; the only concrete deliverables named are the ready-made apps.
7. Several "AI" claims are the same pattern across vendors (screening, anomaly detection, summaries). None describe how they work.
8. Page content is region-dependent (Keka). Home page links to a different edition by visitor location.

## Counts (feature bullets per vendor, taxonomy sections only)

| Vendor | Bullets in taxonomy sections | Of which positive features | Of which "not found" notes |
|---|---|---|---|
| Keka | 70 | 66 | 4 |
| Bayzat | 111 | 104 | 7 |
| ZenHR | 81 | 75 | 6 |
| GulfHR | 33 | 26 | 7 |
| Paylite | 61 | 54 | 7 |
| Yomly | 49 | 41 | 8 |

A bullet often bundles several capabilities (for example a list of leave types), so the counts understate individual capabilities. Bayzat (104), ZenHR (75) and Keka (66) reach the 60 to 200 range the brief expected; Paylite (54) and Yomly (41) fall a little short because their public pages are thin and their detail sits in help articles whose bodies were not opened; GulfHR has the thinnest public material by far.

