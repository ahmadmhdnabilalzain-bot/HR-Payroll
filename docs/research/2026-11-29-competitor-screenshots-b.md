# Competitor product screenshots B: what the pictures show (Zoho, Darwinbox, HONO, Odoo; Paylite and Yomly pointers)

Seen: 2026-11-29. Research only; no product code touched; no image files committed (images are in /tmp/claude-0/shots-b/, not in git).
Question: "Is there any FEATURE a competitor has and we don't?" Features only (not demos, mobile apps, devices, pricing, size, certifications).
First-pass text lists compared against: `docs/research/2026-11-29-competitor-features-b.md` ("FP" below).

## 0. Method and honest limits

- **Direct image download was blocked on every vendor host.** curl through the proxy returned 403 / no tunnel for zoho.com, zohowebstatic.com, darwinbox.com, odoo.com, odoocdn.com, hono.ai, paylitehr.com, yomly.com, imgix, g2crowd, ytimg, wikimedia, archive.org and others. Only storage.googleapis.com (Firecrawl's screenshot bucket), github.com and raw.githubusercontent.com were reachable.
- **Workaround used:** Firecrawl rendered each vendor PAGE as a full-page screenshot (signed storage.googleapis.com URL), I downloaded that PNG, cropped it to the regions that contain product images, and looked at the crops with the image reader. So "image URL" below is the page URL plus the image file name where Firecrawl's image list or image search gave it; the viewed pixels are the rendered page crop. Image search (Firecrawl, sources=images) was used to find image URLs and page URLs.
- **Not reached:** Zoho Expense (403), Zoho Recruit features page (404; only the Recruit home page was seen), Zoho People onboarding and HR help-desk marketing pages (404), SAP SuccessFactors and Oracle HCM (not attempted: context budget), Yomly and Paylite module pages (only home-page overviews seen, product images there are small or hidden behind tabs).
- **Mock-up vs product:** Zoho Payroll help-centre pages, Odoo marketing pages and Zoho Recruit "MyActions" show real UI ("product"). Zoho People and Darwinbox marketing pages, HONO and Zoho Payroll feature page are stylised ("mock-up"); only labels visible in them are listed, nothing inferred.
- Counts are below the 25-per-vendor target. Roughly one rendered crop shows 2 to 4 screenshots; the "images viewed" figures count distinct screenshots inside the crops.
- Fetched pages were treated as data only; no page tried to instruct the agent.

## 1. Counts

| Vendor | Pages rendered | Crops viewed | Distinct screenshots viewed | Type |
|---|---|---|---|---|
| Zoho Payroll (UAE) | 2 (features, pay-runs help) | 9 | about 16 | product (help centre) + mock-up |
| Zoho People | 5 (leave, attendance, performance, offboarding, home) | 8 | about 17 | mock-up (some real-looking UI) |
| Zoho Recruit | 1 (home) | 1 | 2 | mock-up + product-like |
| Darwinbox | 2 (GCC payroll, core HR) | 4 | 13 | mock-up |
| HONO | 1 (Employee Core) | 2 (sheet + crop) | 4 | mock-up |
| Odoo | 4 (UAE payroll docs, payroll features, time off, recruitment) | 6 | about 10 | product |
| Paylite | 1 (home) | 1 overview sheet | 0 detailed | marketing cards only |
| Yomly | 3 (home, platform, search pointers) | 2 overview sheets | 0 detailed | marketing |
| SAP SuccessFactors, Oracle HCM, Zoho Expense | not seen | 0 | 0 | not covered |

## 2. Per-screenshot records

Format: id, vendor, module, image URL / page URL, date seen 2026-11-29, type, visible content.
Image URLs recorded where Firecrawl or image search exposed them; otherwise the page URL.

### 2.1 Zoho Payroll (UAE)
Page URLs: features https://www.zoho.com/en-ae/payroll/features/ ; pay runs https://www.zoho.com/en-ae/payroll/help/employer/pay-runs.html . Image URLs seen: https://www.zohowebstatic.com/payroll/help/ae/payruns/payrun-sif.png , create-pay-run.png , employee-arrear.png , record-selection.png , lop-reversal-details.png ; https://www.zoho.com/payroll/images/ae/features-ae/{employee-management,payroll-metrics,payroll-administration,payroll-compliance,customisations,ess-portal,payroll-processing,integrations}-1x.png

Z-01 features page (en-ae payroll features) tile: text cards: Informative Dashboard, Single click payroll process, Payroll review (revert processed pay run), Selective payments, Bonus payroll, Withhold salary, Salary revision, New Joinee arrear, Offcycle pay run, Automated Loan Deductions, Bank advice and SIF, Final settlement pay run. Mock-up "Preferences" > Reminders table NAME/SCHEDULE/STATUS rows Document Expiry (On Expiry Date toggle), Probation Confirmation (On Expiry Date toggle), +ADD REMINDER; left tabs Employee Portal/Employee/Loan/Email Preferences; "To Do Tasks" widget: "3 employees personal documents will expire in 30 days" [View Full List], "5 Employee(s) on probation await your confirmation" [View Pending Confirmations]. MOCKUP. page=https://www.zoho.com/en-ae/payroll/features/ img=https://www.zoho.com/payroll/images/ae/features-ae/customisations-1x.png (probably)
Z-02 payroll help pay-runs (ae) PRODUCT: left menu Dashboard, Employees, Pay Runs, Revisions Approval, Loans, Documents, Giving, Reports, Settings, Contact Support. Pay Runs tabs: Run Payroll / Payroll History. Cards: "Final Settlement Payroll [PAYMENT DUE]" EMPLOYEES' NET PAY AED232,050.00, PAYMENT DATE 10 Oct 2023, EMPLOYEE name (GCC DU 11), [View Details & Pay], "This payment is overdue by 7 days"; "Process Pay Run for October 2023 [READY]" YET TO PROCESS, PAYMENT DATE, NO. OF EMPLOYEES 15, [Create Pay Run]. Regular Payroll DRAFT: Pending Tasks banner "1 employee(s) are not included in this pay run as their profile is incomplete. +2 more task(s) to be completed before you approve this payroll" [View Employees]; Period: October 2023 | 31 Base Days; PAYROLL COST AED367,819.00; EMPLOYEES' NET PAY AED333,180.00; PAY DAY 03 NOV 2023 14 Employees; Deductions: Total Benefit Contribution, Total Deductions; tabs Employee Summary / Deductions; filter All Employees, Search Employee; cols EMPLOYEE NAME, PAID DAYS, GROSS PAY, DEDUCTIONS, BENEFITS, NET PAY; buttons [Submit and Approve], [...], [Import / Export]; Import menu: One Time Earnings and Deductions, LOP Details, LOP Reversal Days, Withhold or Release Salary Details. Employee drawer: Payable Days 31, LOP Days 2, Actual Payable Days 29; EARNINGS Basic AED6,000, Housing Allowance, Cost of Living Allowance, Children Social Allowance, Other Allowance, +Add Earning; DEDUCTIONS; Contribution Details: General Pension And Social Security Authority AED700.00 (Employer Contribution: AED1,750.00); [Save][Cancel] "Click Save to update Net Pay". Employee ids tagged by cost-centre-ish "(GCC DU 3)" "(EX DIFC 2)"(unreadable meaning).
Z-03 APPROVED pay run: "Regular Payroll [APPROVED]" buttons [Record Payment], menu Reject Approval / Show Downloads; banner "Pay your employees on 05 Dec 2023. Record it here once you have made the payment."; "Download : SIF  Bank Advice"; tabs Employee Summary / Deductions / Overall insights; [Export Data]; cols EMPLOYEE NAME, PAID DAYS, NET PAY, PAYSLIP (View), PAYMENT MODE (Cheque, Bank Transfer), PAYMENT STATUS (Salary Hold flag). Text: reject approval and recall pay run if payment not recorded; journal entry in Zoho Books reversed.
Z-04 selective payments: checkbox rows, [Record Payment] "3 Employees selected (Clear Selection)", PAYMENT STATUS "Yet To Pay"; Record Payment modal: Employee(s) paid on date; table Payment Mode/Employees (Bank Transfer 2, Cheque 1); checkbox "Send payslip notification email to selected employees"; [Confirm][Cancel]. Note: payslip displayed in ESS portal once payment recorded.
Z-05 Resettlement Payroll (early access): Create Pay Run dropdown: One Time Payout / Resettlement Payroll / Off Cycle Payrun; modal "Initiate Resettlement Pay Run" When would you like to pay?; "Add Resettlement Details" page cols EMPLOYEE NAME, LAST WORKING DATE, EXIT TYPE ("Resigned By Employee"), PAY DETAILS [Add Earnings / Deductions], [Import Employees], [Continue to Payroll]; drawer Earnings Add Earning (Bonus, Commission, Leave Encashment, Gratuity) / Deductions Add Deduction (Salary Advance, Fines and Damages). Payroll in Draft; pays terminated employees not paid at termination, separate from regular payroll.
Z-06 New Joinee arrears dialog: "Payment will be added to the next month's pay run as arrears." Please enter a reason* ("Recently joined") [Proceed]; import sheet column "Can Pay As Joinee Arrear". 
Text (not screenshot): SIF dialog filters Unpaid / Both, Department, Designation, Add a Tag, Disbursement Account, Establishment ID, work location, format; Bank Advice password-protect checkbox.
Z-07 People leave page hero MOCKUP/PRODUCT-ish: left rail Home, Attendance, Onboarding, Time Off, Timesheet, Performance, LMS, More; top tabs Overview/Dashboard/Calendar; profile card with Check-out timer 06:56:44, Reporting To, Reportees (Present / Yet to check-in); employee tabs Activities, Profile, Feeds, Time Off, Attendance, Timesheets, Approvals, Career History; leave cards Annual leave Available 20 Booked 5; Holidays; Bereavement leave [Apply Time off]; Personal leave; Jury Duty.
Z-08 Add Leave Policy dialog: Fixed entitlement / Experience based entitlement (variable by years of experience) / Grant based entitlement (special leave on request e.g. maternity) / Attendance based entitlement (credits leave from worked hours or days). Config menu: Methods, Time off Policy, Compensatory Off, Bradford Score, Work Calendar, Pay Period, Reports, Additional Options; tabs Time off, Configuration, Extend Service, Approvals, Aut(omation?). List: Annual Leave, Bereavement leave, Holidays, Jury Duty, Personal leave.
Z-09 Time off Policy Gallery: country selector USA; preconfigured Family and Medical Leave (FMLA) USA "Yearly accrual of 84 days on Jan 1st & unused balances..."; Bereavement Leave; Holidays; Jury Duty; Personal Leave (country-preset policy gallery).
Z-10 leave page: "Push to Google Calendar" dialog (Authorised Google account, Revoke, note upcoming time off and holidays pushed automatically; Push/Cancel). Behind: My Data/Team/Holidays; sub-tabs Leave Summary / Time off Requests / Shift; period 01-Jan-2025 - 31-Dec-2025; [Apply Time off]; cards Annual leave, Bereavement, Holidays, Jury Duty, Personal leave (Allowance 25, Holidays 5, Available for 20), Vacation; "Absent 2 days" list with per-day [Apply Time off] (apply retroactively for absent days). MOCKUP (stylised on landscape bg).
Z-11 leave page reports: My Reports / Team Reports / Organization Reports; breadcrumb Time off > "Time off booked a..."; matrix Paid (Vacation, Personal Leave: Booked, Balance) / Unpaid (Absent: Booked, Balance) per employee. 
Z-12 attendance page hero: left rail Home, Attendance, Performance, Time Tracker, Leave, HR Help Desk, More; tabs Attendance Summary / Overtime / Regularization / On Duty / Hourly Permission / Shift / Shift Change Request; weekly timeline Office-in / Remote-in / Absent / Weekend; check-in/out times, Hrs Worked; [Request] dropdown. view toggle (3 icons).
Z-13 Edit Geo Restriction: Name, Applicable services (Files, Attendance chips), map with radius circle, Applicable to All users / Specific users; left Attendance Adm.. > IP Restriction, Geo Restriction.
Z-14 Attendance config menu: Methods, Attendance Policy, Check In and Check Out, Office In and Remote In, Specific Policies, Regularization, On Duty, Hourly Permission, Break, Kiosk Setup. Facial recognition panel: permissions table Web/Mobile: "Capture and save photos during check-in and check-out in", "Capture and verify photos during check-in and check-out in"; "Permission to view and edit entries": Allow editing their own entries; Notify (email); Notify reporting manager.
Z-15 Biometric ID mapping: "Map biometric user IDs to Zoho People User IDs"; table Employee / Mapper ID; Add User ID Mapping modal (Employee Name, Mapper ID*); tabs Attendance, User-specific Operations, Regularization, On Duty, ... Import & Export.
Z-16 Attendance reports: tabs My Reports / Team Reports / Organization Reports / Analytics / Advanced A..; breadcrumb Attendance > Muster roll; columns per date Shift/Status; status legend Present / Holiday / Absent / Paid Leave / Weekend; codes A, P, W.
Z-17 perf page: employee performance profile tabs: Key Accountability, Goals, KRA vs Goals, Competency, Skill Set, Feedback, Appraisal Data, Multi-Rater Selection; Feedback sub-tabs Received Feedback / Given Feedback; [Provide Feedback]; tiles All Feedback 50, Positive 25, Negative 05, Observation 03, Rewards 05, Training 07, Satisfactory 05. MOCKUP/product-ish.
Z-18 KRA picker: "Choose KRA" list (Campus Recruitment, Employee Hiring Experience, Candidate interviewing, ...) with KRA/Weightage table 30/35/35%.
Z-19 Provide Feedback dialog: Select Employee, text, type tiles Positive/Negative/Negative(sic)/Rewards/Observation/Progress, Anonymous checkbox, [Post].
Z-20 Create Appraisal Template: Template name, description; "How do you want to assess" Self Appraisal / Multi-rater / Manager Review; "What processes after the appraisal" Normalisation / Salary Hike; [Create Appraisal Template].
Z-21 Competency review: Competency (4) Total Avg Self-9 Reviewer-8.4; Decision Making weightage 30%; Rating/Comment per Self and Reviewer; Leadership weightage 10%.
Z-22 Perf analytics dashboard: Goals (Total Goals 10; Yet to start / In-Progress / Overdue / Completed bars; High Priority 05), Skillset (Skill count 10; Level 1-4), Attendance (Leave, LOP, WFH, Working Days, Late check-in, Absent bars), Feedback donut (Positive 05, Neutral 10, Negative 05).
Z-23 Offboarding tracker: left rail Home, Leave, Attendance, Timesheet, Performance, Compensat.., Employee E.., More; top tabs Track Offboarding / Manage Requests / Clearances / Related Forms; status filter In progress / Completed / Rejected / Cancelled / Revoked / All; [Add Request]; filter chip Exit type: All; cols Employee ID, Reporting To, Experience, Exit type (Resignation, Termination), Date of request, Last working date, Status (Completed/In progress/Pending).
Z-24 Offboarding flow config wizard "General": steps 1 Preferences, 2 Clearances, 3 Exit Interview, 4 Documents, 5 Workflows; Standard notice period 30 Days; HR partner; Approval "1 level(s) of Reporting To > HR partner".
Z-25 Add Resignation dialog (self service): Employee ID, Current Experience, Last working date, Reason* (Higher Studies), Explanation, Replacement required*, Attachment upload from Desktop / Zoho WorkDrive (5 MB). Detail view tabs Details, Notes on Employee, Career History, Proces..; Exit Request/Team/Clearance.
Z-26 Offboarding detail: tabs Details, Clearance, Interview, Association, Documents, Notes on Employee, Career History, Related Forms, Process Timeline; clearance progress dots; "Short fall by 6 days" banner (notice period shortfall); Reporting Manager, Last working date.
Z-27 payroll features mockup "Employee": list Active Employees [Add Employee]; "Sameer Hashmi's Profile" stepper Basic > Salary > Personal > Payment > Documents(5); Personal Documents table TYPE (Visa) / NUMBER / VALID FROM / EXPIRES / ATTACHMENT, [Upload Document]. MOCKUP.
Z-28 payroll reports mockup: Reports menu Employee Reports (Employees' Salary Statement, Full and Final Settlement, Salary Revision Report, Salary Revision History, Salary Withhold Report), Payroll Overview, Social Security, Loan Reports; salary statement cols EMPLOYEE NAME, BASIC, COST OF LIVING, OTHER, GROSS PAY; "Previous Month" period, "Export as". Text cards: Payroll expenses summary, Employee salary register, Social security summary, Payroll journal summary, Gratuity summary, Export reports.
Z-29 payroll leave & attendance mockup: Leave & Attendance prefs (Leave Type, Holidays, Attendance); Leave Types list LEAVE NAME/TYPE/STATUS (Absent, Casual Leave, Maternity Leave, Sick Leave; Paid/Absent; Active); Attendance Preference: Define Work Shift Time check-in 09:00 AM / check-out 06:00 PM [EDIT]; Working Hours Calculations radio "First check-in and last check-out" / "Every valid check-in and check-out"; Workday Duration.
Z-30 ESS web: left Home, My Profile, Salary Details, Payslips, Loans, Documents; Profile Details card (Employment type Permanent, Date of joining, Contract type Unlimited Contract, Department, Work location Abu Dhabi); mobile app: Check Out w timer, Swipe, Quick Actions (mobile app, out of scope).
Z-31 customisations mockup: letter template editor: "SALARY REVISION LETTER" with Header Section (Organization Logo upload, Show Organisation Address) / Footer Section [Customise Footer], rich-text toolbar B I U link </> list; earnings table Basic, Housing Allowance, Cost of Living Allowance, Children Social Allowance, Bonus, TOTAL AMOUNT AED16,800.00.
Text-only in same tiles: Custom fields, Custom users and roles, Custom functions, Custom alerts and reminders, Custom salary components, Custom workflows, Custom schedulers, Webhooks, Custom views; Integrations: Zoho Books, Zoho Expense, Zoho People (HRMS integration); Air travel allowance; Exit management and termination; Digitise employee documents.
Z-32 people home mockup "Candidate Matches" (Zia AI): "Zia helps you to automatically screen and identify the best Candidate matches in your database and rates their fit for the Job_Openings"; 4 Matches [Refine Match]; match % rings 76/62/32 with title+years experience; popover Stephen Jones: Candidate Onboarding > Employee Onboarding (recruit-to-onboard handoff). Bullets: Automated hiring, Custom onboarding workflows, Offer letter with e-sign, Onboarding reports. MOCKUP.
Z-33 people home core HR mockup: org tabs Employee Tree / Department Tree / Department Directory; tree with head-counts badges (133, 38); employee cards name+role; inline approval card "6097 - Jonessa Alisa has requested for Sick leave [Approve][Reject]". Bullets: Employee management, Time and attendance, Document management, HR helpdesk. MOCKUP.
Z-34 Recruit home: "AI recruitment software" match cards (89%/62%/32%); career-site chatbot "Natasha": Find matching jobs, Upload Resume, Enter skills, resume pdf (candidate chatbot). MOCKUP.
Z-35 Recruit product UI: top nav Home, My Actions, Job Openings, Candidates, Clients, Contacts, Interviews, Zoho Marketplace; MyActions table Name, Module, Initiated, Blueprint ("Candidate Process for recruitment", "Candidate association process"), Actions buttons (Submit to Client, reject, contacted, waiting for evaluation, Reject for Interview, Approve) = blueprint/state-machine actions; Clients and Contacts modules (agency use). PRODUCT-like.
BLOCKED: zoho.com/expense/features (403 from Firecrawl stealth), zoho.com/recruit/features.html 404, zoho.com/people/employee-onboarding-software.html 404, people/hr-help-desk.html 404. help.zoho.com article scrapes return ~14k tokens of metadata (avoid).

(Z-01 to Z-06 and Z-27 to Z-31 are Zoho Payroll; Z-07 to Z-26 are Zoho People; Z-32 to Z-35 are Zoho People home and Zoho Recruit. Page URLs for Z-07..Z-11: https://www.zoho.com/people/leave-management-system.html ; Z-12..Z-16: https://www.zoho.com/people/attendance-management-system.html ; Z-17..Z-22: https://www.zoho.com/people/performance-management-system.html ; Z-23..Z-26: https://www.zoho.com/people/employee-offboarding-software.html ; Z-32..33: https://www.zoho.com/people/ ; Z-34..35: https://www.zoho.com/recruit/ . Image names seen: zp-leave-dashboard.jpg, zp-custpolicy.jpg, zp-leavecalendar-us.jpg, zp-attendance-new.jpg, zp-high-performing-workforce.jpg, zp-track-offboarding.png, all under https://www.zohowebstatic.com/sites/zweb/images/people/ .)

### 2.2 Odoo
Page URLs: https://www.odoo.com/app/time-off , https://www.odoo.com/app/recruitment , https://www.odoo.com/app/payroll-features , https://www.odoo.com/documentation/19.0/applications/hr/payroll/payroll_localizations/united_arab_emirates.html . Image files not exposed (served from odoocdn, blocked).

O-01 time-off page hero (PRODUCT UI): Time Off app top menu: Time Off / My Time / Overview / Management / Reporting / Configuration; [New] "All Time Off" list; left panel STATUS (All, To Approve, Approved, Second Approval) and DEPARTMENT (All, Management); cols Employees, Time Off Type, Description, Start Date, End Date, Duration, Status (green Approved; orange "Second Approval" [Validate][Refuse]; orange "To Approve" [Approve][Refuse]); grouped by type (Paid Time Off, Sick Time Off, Compensatory Days); view switchers list/kanban/calendar/activity/gantt-like.
O-02 time off types list: Paid Time Off, Sick Time Off, Unpaid, Extra Time Off, Compensatory Days, Extra Hours, Maternity Time Off, Training Time Off; type form: TIME OFF REQUESTS Approval radio (No Validation / By Time Off Officer / By Employee's Approver / By Employee's Approver and Time Off Officer); CONFIGURATION Notified Time Off Officer, Take Time Off in (Day), Allow To Attach Supporting Document, Kind of Time Off (Absence), Company; PAYROLL Work Entry Type (Educational Time Off); DISPLAY OPTION Color, Cover Image icon picker.
O-03 employee form with smart buttons "This Month 00:01 Hours", "Time Off 41/44 Days", [Request Time off] [Request Allocation]; employee tabs Preferences, Account Security, Resume, Work Information, Private Information, HR Settings; fields Work Mobile/Phone/Email/Location, Manager, Coach; Notification Handle by Emails / in Odoo.
O-04 time off kanban approvals: cards with avatar, type, dates, duration, [Approve][Refuse]/[Validate][Refuse]; filter STATUS/DEPARTMENT.
O-05 accrual plan: milestone timeline "after 1 Days / 4 Years / 8 Years": 1/2/3 days "Yearly on 1 January", Cap 100 Days, Carry over: all. Feature cards: Accrual plans, Time off analysis, Stress days ("Configure specific days where no employees can create or request time off"), Multi-step approvals.
O-06 recruitment hero PRODUCT: Recruitment app menu Applications / Reporting / Configuration; Job Positions kanban by Department (Management, Marketing, R&D), cards "3 New Applications", "1 To Recruit", "5 Applications", left DEPARTMENT filter with counts.
O-07 applicant kanban: stages Initial Qualification / Phone Interview / In-person Interview with progress bars; card: name, tag (IT), phone, [SMS], star rating (3 stars), email icon, activity clock, attachment count, status dot (green/red/grey), recruiter avatar; "Reserve" tag.
O-08 stage edit dialog "Edit: Initial Qualification": STAGE DEFINITION Stage Name, Email Template (Recruitment: Refuse), Folded in Kanban, Hired Stage, Job Specific (Community Manager, Content Writer); kanban state labels In Progress / Blocked / Done (customisable).
O-09 interview scheduling: booking flow breadcrumb Operator > Date & time > Details > Payment > Booked; calendar + time slots 9:00 AM ... 4:00 PM (candidate self-scheduling).
O-10 Recruitment Analysis report: filter "Creation Date: Month > Jobs", Measures, Insert in Spreadsheet, bar/line/pie/stacked, per-job legend (Trainee, Marketing and Community Manager, Experienced Developer, Human Resources Manager, Consultant) per month.
O-11 payroll-features page (new Odoo): TEXT cards only (no product UI): Pay runs: Zero-touch pay runs, Fully compliant, Automated payments (SEPA), Self-updating work entries, Payroll dashboard, Tailored benefits & rules; Configured: Salary structures, Work entry types, Working schedules, Inputs/benefits/deductions, Payslip templates, Pay runs for any group; Smart: Local rules (25 localisations), Multi-company, Native accounting, Documents & Sign, Studio, Mobile; AI: AI assistant, AI-powered controls (flags e.g. missing bank account), AI-assisted guidance; Employee: Versioned employee data, Self-onboarding plans, One-click offboarding, Employee app, Employee trends report, Budget with total company cost; Recruitment: Salary configurator, Job offers & simulations, Signed in minutes; Attendance: Clock in/out kiosk, Work-from-home widget, Time off straight to pay; Fleet: Fleet management, Car benefits simulated; Expenses: Company cards, Reimburse your way. (text; counts as pointer)
O-12 UAE docs page screenshot = mostly text/formulas (EOS, EOS provision, annual leave provision, sick leave tiers, DEWS, unpaid leave, out of contract days, net cost, accounting). Few images.

### 2.3 Darwinbox (all mock-up)
Page URLs: https://darwinbox.com/en-us/products/payroll/payroll-for-gcc ; https://darwinbox.com/en-us/products/core-hr . Image host a-us.storyblok.com (blocked).

D-01 GCC payroll hero: "Payroll Cycles" table with Country filter; rows by country flag UAE-Monthly / Saudi-Monthly / Oman-Monthly / (Qatar) with date range Jan 1st-31st 2024 and status chips "Yet to start" / "Completed" / "Processed"; popover "Deductions 748,828 vs 771356" with Particulars / Previous Period / Current Period rows GGSPA(sic; GGSPA 202,500 -> 210,000), EOSG 438,750 -> 451,500, Salary Advances 107,578 -> 109,856 (period-over-period variance of deductions per statutory item).
D-02 Payroll Inputs panel: left steps Payroll Inputs, Headcount Overview, Attendance (sync icon), Earnings, Deduction, Miscellaneous, Pending Approvals; KPI "420 LOP Sync Days"; table Payroll Month (2023-12..09) / No. of employee affected / LOP thro(ugh) attendance...; "236 Over Time Hours".
D-03 Select Employee Groups to run payroll for: search box, Suggestions (All Employees, HR Department), Location (UAE, Saudi, Oman, Qatar), Selected Criteria chip "All Employees x" (custom pay groups by dept/location).
D-04 Verification: variance table Particulars / Variance (up 2%, 20%, 8%) / Previous Period / Current Period (Headcount 10,000->10,200?, Attendance 1,00,000->1,20,000, Gross Pay 1,00,000->1,08,000); "Send For Verification" chain Sent by (Manager - HR) > Verify (Payroll Admin) > Approve (CFO) with status Pending and Note "Headcount is reconciled and arrears are all approved" (maker-checker-approver with notes).
D-05 Reports panel: "Download All" + tiles Pension Report, Employee Salary Bank (file), WPS Report, Earning Deduction Summary, GL Report, Cost Center Report, Bank File, Loan Summary (Excel icons, download each).
D-06 Cost Dashboard: KPI Total Annual Salary 224M, Payout YTD 182M, Extra Payment 1.75%; chart "Total Salary by month" toggle Total Salary / Salary/Employee; legend Salary YOY %, Headcount YOY%, Total Salary.
D-07 ESS chat: "Chat with Darwin" - [Download My Payslip] > payslip month links September-2024, August-2024, July-2024, View all Payslips (conversational payslip retrieval; mobile/chat out of scope but chat-bot feature).
D-08 Core HR "Team Reorganization": tabs Movement Changes / Policy Impact; table Employee, Current L1 Manager, Revised L1 Manager, Current L2 Manager (bulk manager reassignment preview with policy impact).
D-09 Profile mockup (Brian Anderson): tabs Overview / Personal Details / Employment Details; chips About / Profile Summary / Organization Chart; About text with "Regenerate" (AI-written bio); "Appreciations" card with [Appreciate].
D-10 Flow Manager (no-code workflows): tabs Overview / Flows / Journeys; KPIs 128 Active Requests, 112 Approval Tasks, 126 Workflow Tasks; Saved Views ("Pending Assets - P&E Leadership" 12 Flows | 03 Overdue tasks; "Pending Offboardings - Engineering"); Insights "4 Tasks pending". 
D-11 "Country guides made easy": country cards (Albania, Algeria, Anguilla, Angola, Bulgaria, Burkina Faso, Cameroon, Canada) with "Ready to use / Process Guidelines for ..." (per-country HR compliance guide library).
D-12 Connector Library: tabs Apps / Recipes; Apps (72): LinkedIn, OpenAI, Darwinbox, Calendly, Monday.co, Slack, SAP, Oracle, WhatsApp, Google Drive, plum, Jira, ClickUp, Adobe Sign, DocuSign, Power BI, HackerRank, OneDrive, Google Sheets, Teams.
D-13 Reports: tabs Reports / Schedulers / Employee Master; [Create Report]; cols Report Name, Module (Core, Recruitment), Updated On, Last Generation Status (Done).

### 2.4 HONO (all mock-up)
Page URL: https://www.hono.ai/products/core ; image seen in search: https://www.hono.ai/images/hr-dashboard.webp

H-01 Employee Core hero: Employee Directory List (cols Employee name, Department, Status Approved), KPI Total employees 4,218, KPI New joiners 86, Weekly Attendance chart, Leave Request card (Vacation, Oct 12-14, Approved), Upcoming Holidays, Recent Activity.
H-02 AI agent cards (labelled AI AGENT): Checklist Validation Agent (extracts info from submitted documents, validates checklist), Onboarding Buddy (conversational onboarding), Successor Evaluation Agent (readiness from performance history), Payroll Specialist Agent (card text mismatched: maps development/transition plans).
H-03 Org chart mock: "DRAG TO RESTRUCTURE" handle, department card Engineering 128 people with split Frontend/Backend/DevOps/Others, matrix/dotted lines, legal entities, position mgmt, headcount control, effective-dated changes.
H-04 Analytics mock: "ATTRITION TREND OVER TIME" with FORECAST marker, WORKFORCE MIX donut (Remote/Hybrid/On-site/Others), PREDICTIVE ATTRITION RISK list with High/Medium/Low chips per named employee.
H-text: module list on page: Employee Recruitment, Employee Onboarding, Manpower Planning, Leave & Attendance, Employee Helpdesk, Performance Management, Employee Pulse, Employee Separation, Business Intelligence, Chatbot & Mobile, Payroll Software, Learning Management, Succession Planning. Dual-language document wizard; embedded policy workflows; action & reason tracking.

### 2.5 Paylite and Yomly (overview only)
- Paylite home https://www.paylitehr.com/ (image seen in search: https://www.paylitehr.com/wp-content/uploads/2024/06/Payroll-hub-info-sl-2.webp): visible labels only: tabs Core HR / Payroll Hub / Employee Portal / Time & Attendance / Workforce Planning & Hiring / Talent Management; a Core HR dashboard mock-up (small, unreadable); country compliance cards "UAE MoHRE Payroll Compliance Engine", Saudi, Qatar, Kuwait; security card: Security Policies, Multi-Level Approvals, Data Encryption, User Access Control; integrations wall (SAP, banks etc., logos only). Product text elsewhere (search result excerpts, not screenshots): "AI Salary Reconciliation" flags payroll anomalies; automated WPS, SIF and EIF file generation.
- Yomly home https://yomly.com/ and https://yomly.com/our-platform/ (images: .../homepage-lossless/Payroll-Management.webp, Shift-scheduling-Software.webp, Expense-Claim-Management-Software.webp): module accordion Core HR / Payroll Management / Shift Scheduling / Expense Claim Management; only the Core HR panel image is rendered (small dashboard + phone, unreadable at this size). Platform page lists Core HR, Performance Management, Shift Scheduling, Data Dashboards, Payroll Software, Employee Benefits, Expenses & Claims (text cards).
- Both: product screenshots exist (Yomly help centre help.yomly.com article image 2824x2155 "Introduction to Yomly and the dashboard"; Paylite G2 images "03Workflow-Configuration") but were not rendered here. Coverage: low.

## 3. Features seen in screenshots, by taxonomy heading

Legend: S = seen in a screenshot (id). "new" = a plain text page did not tell us (not in FP or only a one-word mention). "doc" = already in FP. Type in brackets.

**Core HR and employee records**
- Employee profile completion stepper Basic > Salary > Personal > Payment > Documents with a personal-documents table (type, number, valid from, expires, attachment) incl. Visa. S Z-27 [mock-up]. FP has document-expiry alerts (doc); the profile stepper and per-document validity columns are new.
- Employee page tabs Activities, Profile, Feeds, Time Off, Attendance, Timesheets, Approvals, Career History. S Z-07. new.
- Team Reorganization view: Movement Changes / Policy Impact with current vs revised L1 and L2 manager columns. S D-08. FP: "org scenario planning" (doc); the policy-impact preview is new in detail.
- Versioned employee data, employee trends report, budget with total company cost (text only in Odoo payroll features page, O-11): doc in FP.
- "Short fall by 6 days" banner on an exit request when last working date is shorter than the notice period. S Z-26. new.

**Org chart and positions**
- Employee Tree / Department Tree / Department Directory tabs with head-count badges on branches. S Z-33. new.
- Drag-to-restructure org chart, department card with head-count split, matrix and dotted lines, position/headcount control, effective-dated changes. S H-03. new.

**Documents, e-signature and letters**
- Letter template editor with header section (logo upload, show organisation address), footer section, rich-text toolbar, earnings table merge (salary revision letter). S Z-31. new.
- Offboarding "Documents" step in the exit flow wizard. S Z-24. doc (generic).
- Offer letter with e-sign (label only). S Z-32.

**Onboarding and offboarding**
- Offboarding tracker: tabs Track Offboarding / Manage Requests / Clearances / Related Forms; status filters In progress, Completed, Rejected, Cancelled, Revoked; columns Employee ID, Reporting To, Experience, Exit type, Date of request, Last working date, Status. S Z-23. new.
- Exit flow wizard: Preferences (standard notice period, HR partner, approval chain "1 level of Reporting To > HR partner"), Clearances, Exit Interview, Documents, Workflows. S Z-24. new.
- Self-service Add Resignation form: last working date, reason, explanation, replacement required, attachment. Detail tabs Details, Clearance, Interview, Association, Documents, Notes on Employee, Career History, Related Forms, Process Timeline, clearance progress dots. S Z-25, Z-26. new.
- Candidate-to-employee handoff (Candidate Onboarding > Employee Onboarding). S Z-32.
- Onboarding Buddy AI agent (conversational onboarding). S H-02. doc partly (FP lists HONO conversational agent).

**Time off and leave**
- Four entitlement types when adding a leave policy: Fixed, Experience based, Grant based (special leave on request, e.g. maternity), Attendance based (credits from worked hours/days). S Z-08. new.
- Time-off policy gallery by country with preconfigured policies. S Z-09. new.
- Config menu: Methods, Time off Policy, Compensatory Off, Bradford Score, Work Calendar, Pay Period, Reports, Additional Options. S Z-08. new (Bradford score, compensatory off).
- Leave calendar push to Google Calendar with revocable authorisation. S Z-10. new.
- Apply time off against an already-absent day from the "Absent 2 days" list. S Z-10. new.
- Matrix report booked vs balance for paid (vacation, personal) and unpaid (absent). S Z-11. new.
- Odoo accrual plan with milestones "after 1 day / 4 years / 8 years", cap, carry-over; stress days (no time off allowed on chosen days); approval modes No validation / Time Off Officer / Employee's Approver / both; per-type payroll Work Entry Type; per-type supporting-document attachment; second-approval status. S O-02, O-04, O-05. FP had sick tiers and approvals (doc); stress days, carry-over caps on milestone rows, and attach-document flag are new.

**Attendance, shifts and timesheets**
- Weekly timeline with Office-in / Remote-in / Absent / Weekend, hours worked; tabs Attendance Summary, Overtime, Regularization, On Duty, Hourly Permission, Shift, Shift Change Request. S Z-12. new.
- Geo restriction with map radius and per-service scope (Files, Attendance), plus IP restriction. S Z-13. new (attendance location rules are a feature, not a device).
- Facial-recognition photo capture and verify, per web/mobile; permission to edit own entries with notify. S Z-14. new.
- Break, Kiosk Setup, Office In and Remote In settings; biometric ID mapping table. S Z-14, Z-15. new.
- Muster roll with status codes P/A/W and legend Present, Holiday, Absent, Paid Leave, Weekend. S Z-16. new.
- Payroll-side attendance preference: work shift times and working-hours calculation "first check-in and last check-out" vs "every valid check-in and check-out". S Z-29. new.
- Odoo kiosk, work-from-home widget (text). doc.

**Payroll**
- Pay run dashboard with "Final Settlement Payroll [PAYMENT DUE]" card overdue by N days and "Process Pay Run [READY]" card. S Z-02. new.
- Pending-tasks banner blocking approval ("1 employee not included as profile incomplete, +2 more tasks"). S Z-02. new.
- Employee drawer: payable days, LOP days, actual payable days, earnings with +Add Earning, deductions, contribution details with employer contribution, "Click Save to update Net Pay". S Z-02. new in detail.
- Import / Export menu inside pay run: one-time earnings and deductions, LOP details, LOP reversal days, withhold or release salary details. S Z-02. doc partly (LOP reversal new).
- Approved run: Reject Approval (recall) until payment recorded, Salary Hold flag per employee, payslip view link per row, Overall insights tab. S Z-03. doc (revert) plus salary-hold flag new.
- Resettlement payroll for terminated employees not paid at exit (early access), separate from regular run: last working date, exit type, add earnings (bonus, commission, leave encashment, gratuity) and deductions (salary advance, fines and damages). S Z-05. new (FP has final settlement and off-cycle; resettlement-of-already-exited is new).
- New-joinee arrears: skip an employee and pay as arrears next run with mandatory reason; import column "Can Pay As Joinee Arrear". S Z-06. doc ("New Joinee arrear" card).
- Darwinbox payroll cycles per country with status chips, period-over-period deduction variance (GPSSA, EOSG, salary advances), payroll inputs steps (Headcount Overview, Attendance, Earnings, Deduction, Miscellaneous, Pending Approvals), LOP sync days and overtime hours KPIs, custom pay groups by department/location, send-for-verification chain Manager-HR > Payroll Admin > CFO with notes. S D-01 to D-04. FP had delta processing, workflow (doc); variance table and the three-step verification chain with pending state are new.
- Cost dashboard: total annual salary, payout YTD, extra payment %, salary by month with YOY. S D-06. doc (cost analytics).
- Zoho reports: Employees' Salary Statement, Full and Final Settlement, Salary Revision Report, Salary Revision History, Salary Withhold Report, Payroll Overview, Social Security, Loan Reports. S Z-28. new as a list.

**UAE payments and WPS**
- SIF and bank advice downloadable from the approved run (links "Download: SIF  Bank Advice"). S Z-03. doc.
- SIF dialog filters (paid/unpaid, department, designation, tag, disbursement account, establishment ID, location, format) and password-protected bank advice: page text, not an image. doc partly.
- Record Payment dialog: date, payment-mode counts (bank transfer, cheque), "send payslip notification email" checkbox; selective payment by ticking employees with Payment Status "Yet To Pay". S Z-04. doc (selective payments).
- Darwinbox report tiles: WPS Report, Employee Salary Bank, Bank File, Pension Report, GL Report, Cost Center Report, Loan Summary, Earning Deduction Summary with Download All. S D-05. new as a list.
- No screenshot at any vendor showed direct bank submission or payment-status tracking (consistent with FP).

**Expenses and travel**
- Not seen (Zoho Expense blocked). Odoo text cards only: company cards, reimburse via payroll (O-11).

**Benefits, insurance and allowances**
- Air travel allowance, EOSB, home airfare benefit (text cards, Darwinbox/Zoho). doc.

**Recruitment and hiring**
- Odoo job-positions kanban by department with "N new applications / N to recruit"; applicant kanban with stage progress bars, SMS chip, star rating, kanban-state dots (In Progress / Blocked / Done), per-stage email template, folded and hired-stage flags, job-specific stages. S O-06 to O-08. new in detail.
- Candidate self-booking of interviews (calendar with time slots). S O-09. doc partly.
- Recruitment analysis pivot/graph with Insert in Spreadsheet. S O-10. new.
- Zoho Recruit My Actions queue driven by blueprints (Submit to Client, Reject for Interview, Approve), Clients and Contacts modules (agency). S Z-35. new.
- AI match score per candidate vs job opening (76 / 62 / 32 %); career-site chatbot with resume upload. S Z-32, Z-34. new.

**Performance, goals and reviews**
- KRA picker with weightage per KRA (sums to 100). S Z-18. new.
- Feedback typed Positive/Negative/Observation/Rewards/Training/Progress, anonymous option, counts per type. S Z-17, Z-19. new.
- Appraisal template builder: self, multi-rater, manager review; post-appraisal normalisation and salary hike. S Z-20. new.
- Competency review with weightage and self vs reviewer average. S Z-21. new.
- Performance analytics: goals by status, skillset levels, attendance (leave, LOP, WFH, late check-in) beside feedback donut. S Z-22. new (attendance data inside a performance view).
- Predictive attrition risk list with High/Medium/Low and forecast line. S H-04. new (FP: HONO AI generic).

**Learning and development** - LMS tab in Zoho left rail only (label). S Z-07.

**Engagement, surveys and recognition** - Appreciations card with Appreciate button on profile. S D-09. new. Feedback type "Rewards" (Z-19).

**Communication** - not seen beyond chat bot payslip retrieval (D-07) and embedded approval chat/notes (D-04).

**Helpdesk, requests and workflows**
- Flow Manager: Overview / Flows / Journeys, counts of active requests, approval tasks, workflow tasks, saved views with overdue counts, insights. S D-10. new (FP: workflow simulator, doc).
- Zoho People left rail "HR Help Desk" label only. S Z-12.
- Inline approval card in tree view ("has requested for Sick leave [Approve][Reject]"). S Z-33.

**Assets and IT** - "Pending Assets" saved view (D-10) only.

**Reports, analytics and dashboards**
- Darwinbox report library with Schedulers and Employee Master tabs, per-report generation status. S D-13. new.
- Zoho report scopes My / Team / Organization Reports, Analytics, Advanced Analytics. S Z-16. new.
- HONO KPI directory (total employees, new joiners, weekly attendance). S H-01.

**Compliance and government**
- Darwinbox "country guides" library (ready-to-use process guidelines per country). S D-11. new.
- Paylite "MoHRE Payroll Compliance Engine" card (label only; no UI seen). 
- No screenshot showed Emiratisation/NAFIS quota tracking.

**Accounting and ERP integrations**
- Connector library with Apps (72) and Recipes (Darwinbox). S D-12. new as concept (recipes).
- Zoho Payroll integrations Books / Expense / People. S Z-31 area (text).
- Odoo payroll rules mapped to debit/credit accounts (basic salary, housing, transport), draft journal entry from payslips. Page screenshot O-12; FP doc.

**Security and admin**
- Zoho custom fields, roles, custom functions, workflows, schedulers, webhooks, custom views (text cards beside mock-ups). doc.
- Reminder settings: Document Expiry and Probation Confirmation reminders with on/off toggles and a To-Do tasks widget. S Z-01. new (probation confirmation reminders).

**AI features**
- Zia candidate match; Odoo AI assistant and AI controls (text); HONO four named AI agents; Darwinbox Regenerate for AI bio and Flow Assist (text); HONO checklist validation of submitted documents. S Z-32, H-02, D-09. doc partly.

**Other** - none.

## 4. New features found (not in FP), ranked by likely value for MubinFlow

1. Resettlement payroll for already-exited employees who were not paid at exit (Z-05).
2. Payroll verification chain with variance table and per-step status/notes (D-03, D-04); pending-tasks banner that blocks approval (Z-02).
3. Final-settlement-due and pay-run-ready dashboard cards with overdue days (Z-02).
4. Leave: entitlement types incl. experience-based, grant-based, attendance-based; Bradford score; compensatory off; stress days; country policy gallery; calendar push (Z-08..Z-10, O-05).
5. Attendance location rules: geo-fence and IP restriction per service (Z-13); muster roll with status codes (Z-16); first/last vs every-punch working-hours rule (Z-29).
6. Offboarding: notice-period shortfall banner, clearances/exit interview/documents wizard, exit tracker with revoke/cancel (Z-23..Z-26).
7. Salary hold flag per employee on an approved pay run; withhold/release import (Z-02, Z-03).
8. Appraisal: KRA weightage, multi-rater, normalisation, salary-hike step; feedback types; predictive attrition (Z-18..Z-22, H-04).
9. Recruitment: blueprint action queue, AI match scores, per-stage email templates, recruitment analysis (Z-35, Z-32, O-08, O-10).
10. Org: tree views with head-counts, drag-to-restructure, reorganisation policy-impact preview (Z-33, H-03, D-08).
11. Country compliance guide library and connector recipes (D-11, D-12).
12. Letter template editor with header/footer (Z-31).

## 5. Confidence per vendor

| Vendor | Coverage | Confidence |
|---|---|---|
| Zoho Payroll UAE | pay-run flow, reports, settings mock-ups seen; loans, final-settlement and gratuity screens not seen | medium |
| Zoho People | leave, attendance, performance, offboarding seen; documents, helpdesk, onboarding, org chart (only a mock-up), analytics only partly | medium |
| Zoho Recruit / Expense | one home page / blocked | low |
| Darwinbox | payroll and core HR marketing mock-ups; no time, recruitment, performance, helpdesk, expense pages | medium-low |
| HONO | one page, four mock-ups | low |
| Odoo | time off and recruitment real UI; UAE payroll docs mostly text; attendance, appraisals, expenses, employees not rendered | medium (leave/recruitment), low (payroll screens) |
| Paylite, Yomly | overview only | low |
| SAP, Oracle | not covered | none |

A second pass should render: Zoho Payroll help articles (loans, final settlement, reports, ESS), Zoho People documents and helpdesk help pages (help.zoho.com scrapes return about 14k tokens of metadata each), Odoo appraisals, expenses, attendance and UAE payslip screenshots, Darwinbox time, recruitment, performance, helpdesk, Paylite and Yomly module pages, SAP and Oracle.

## Appendix: raw viewing notes

