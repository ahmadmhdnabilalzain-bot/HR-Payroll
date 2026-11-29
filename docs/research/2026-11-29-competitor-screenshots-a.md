# Competitor product screenshots, batch A: Keka, Bayzat, ZenHR, GulfHR

Retrieved and seen: 2026-11-29. Research only; no product code touched; no image files committed (downloaded copies are in `/tmp/claude-0/shots-a/`, URLs are recorded below).

Question: "Is there any FEATURE a competitor has and we don't?" Features only (not demo, mobile apps, attendance devices, pricing, size, certifications). This file does not compare against MubinFlow's own feature list. It marks each feature against the earlier text inventory `docs/research/2026-11-29-competitor-features-a.md` (called "A" below).

## 0. Read this first: how the screenshots were actually read

1. **Most images were NOT looked at as pixels.** The sandbox proxy blocks nearly every image host (section 7). Only `s3.amazonaws.com` (ZenHR's Freshdesk help images) could be downloaded, so only those 15 images were opened with the image reader (`viewed (Read)`).
2. Every other image was read by passing its URL to the Firecrawl scrape tool, which fetches it server-side and returns either (a) OCR text, or (b) a one-paragraph model-written caption. Method labels used in the register:
   - `viewed (Read)` = I saw the pixels.
   - `OCR text only` = I have only the text strings Firecrawl extracted. Firecrawl flattens layout into tables, so I do not claim which strings are menu items, tabs or column headers unless the text itself makes it plain (for example the Keka article text names them).
   - `caption only` = Firecrawl returned a prose description, not a text dump; items listed are as the caption names them.
3. **Counts of images seen with my own eyes: Keka 0, Bayzat 0, ZenHR 15, GulfHR 0.** The target of 25 viewed screenshots per vendor was not met by any vendor. See section 8.
4. **Mock-up vs product is inferred from the source page, not seen.** Help-centre images are tagged `product (inferred)`; marketing-page, review-site and blog images are `mock-up or demo tenant (inferred)`. Bayzat's G2 images carry big headlines plus a UI crop, so they are marketing composites.
5. **Keka's "10 best X software" pages show other vendors' UIs** (Oracle EPM, Zoho-style payroll, etc.) and were dropped from the Keka count. Two of them show Keka-like navigation with the "Tezo Inc" demo tenant and were kept (K34, K35). Dropped: Screen-9 (Oracle EPM Cloud), Screen-1, Screen-3, Screen-7, AE Screen-10 (other vendors' navigation).
6. "Unreadable" = Firecrawl returned empty or garbage text. No feature is derived from a file name or alt text.
7. Fetched content was data. No page tried to instruct the agent.

### Status labels used on features

- **[A]** = already in the text inventory A (at least at title or bullet level).
- **[T]** = also stated in the page's own text, which I read (only the Keka "Running payroll on Keka" article was read in full; for other pages the text was NOT read).
- **[I]** = image-only as far as I read: the screenshot shows it and I found it neither in A nor in a page text I read. This is the "a plain text page would not have told us" class. "I" means "not found in what I read", not "absent from vendor text".
- **[loc]** = localisation to a non-UAE country (India statutory, Jordan or Egypt social security). Not a UAE gap.
- A was checked with `grep -n -i` on the section of the vendor concerned; matches on generic words (hold, calendar, workflow) were not counted.

## 1. Counts

| Vendor | Distinct screenshots examined | viewed (Read) | OCR text only | caption only | Unreadable or near-empty (not used for features) |
|---|---|---|---|---|---|
| Keka | 34 | 0 | 31 | 3 (K16, K17, K29) | 4 (K08, K11, K31, K32) |
| Bayzat | 20 | 0 | 20 | 0 | 0 |
| ZenHR | 27 | 15 | 8 | 4 | 5 (Webflow WPS, Provisions, Journal Entries, Salary Package Templates, Health Insurance; rows Z21 to Z23) |
| GulfHR | 15 | 0 | 13 | 2 (G02, G09) | 5 near-empty (G08, G09, G10, G11, G15: logos, competitor logos, login screens) |

Notes: Keka K16 = Org Dashboard (the `onpay-alt-01` image is the same screenshot and was counted once). Bayzat Capterra screenshots are the same four as the G2 ones and were counted once. ZenHR also has Webflow images that were fetched but are graphics (Z24-Z27 are icon-only or caption-only).

## 2. Keka (India-first HRMS; also sells in UAE)

Page text read: only the "Running payroll on Keka" help article (full text). Other pages: images only.

| ID | Module | Image URL | Page URL | Method | Kind (inferred) | Text present in image (as returned) |
|---|---|---|---|---|---|---|
| K01 | Payroll, run payroll home | help.keka.com/hc/article_attachments/40555431631633 | help.keka.com/hc/en-us/articles/39946563404561-Running-payroll-on-Keka | OCR | product (inferred), demo tenant "KEKA INC" | Home, India, PAYROLL ANALYTICS, RUN PAYROLL, PAYROLL ADMIN, APPROVALS, LOANS, BENEFITS, REPORTS, SETTINGS, Default Pay Group; month strip Apr 2025 to Mar 2026 with period ranges "28 MAR-27 APR"; "OCT-2025 (SEP 28 - OCT 27, 30 days)"; TOTAL EMPLOYEES, CALENDAR DAYS, PAYROLL PROCESSED; Total Payroll Cost, Employee Deposit, Total Deductions, Total contributions; warnings "There are changes in payroll inputs after the last payroll process..." and "1 salary revisions are pending for approval"; "Run Payroll 0 of 6 steps completed" |
| K02 | Payroll, run payroll steps | .../article_attachments/40555431635345 | same | OCR | product (inferred) | Run Payroll; six tiles each with "No Action taken": Leave, Attendance & Payable Units; New Joinees & Exits; Bonus, Salary Revisions & Overtime; Reimbursement, Adhoc Payment, Deduction; Salaries on Hold & Arrears; Override (PT, ESI, TDS, LWF); then Process Payroll, Review all employees, Lock Payroll; Activity panel "No Activity" |
| K03 | Payroll, no-attendance step | .../40555431639441 | same | OCR | product (inferred) | Back, Save & Continue; "No Attendance"; columns EMPLOYEE, DATE, TOTAL DAYS, LEAVE TYPE, ACTIONS; "No action taken"; paging "Page 1 of 2" |
| K04 | Payroll, payable units | .../40555411316241 | same | OCR | product (inferred) | "Payable Units"; columns EMPLOYEE, REMUNERATION TYPE, ACTUAL PAYABLE UNITS, ADJUSTED PAYABLE UNITS (OVERRIDDEN), FINAL PAYABLE UNITS, COMMENT; types Daily, Hourly, Piece/Units |
| K05 | Payroll, F&F | .../40555411322641 | same | OCR | product (inferred) | "Full & Final Settlement"; columns EMPLOYEE, EXIT ACTION & REASON, LAST WORKING DAY, STATUS, SETTLED AMOUNT, ACTIONS, COMMENTS; "Finalized Settlement On..." |
| K06 | Payroll, bonus | .../40555431661969 | same | OCR | product (inferred) | "Bonus" ; columns EMPLOYEE, PAYOUT DATE, BONUS TYPE, AMOUNT, PAY ACTION, COMMENT; Pay Action values On Hold, Pay, Void (Never Pay), Paid Outside Keka Payroll, Partially Pay; bonus types "Referral Bonus", "Performance Linked Incentive"; text "New bonuses can also be added using 'Import Bonuses'" |
| K07 | Payroll, claim review | .../40555431672977 | same | OCR | product (inferred) | "Review Component Claim"; EMPLOYEE NAME, PAY GROUP, COMPONENT TYPE (Reimbursement), COMPONENT NAME (Travel Allowance), ANNUAL LIMIT INR 10,000, CURRENT BALANCE, Attachments, CLAIMED DATE, STATUS Pending, CLAIMED AMOUNT, NOTE, Approved amount, Payable Payroll Month, Comment; note about accrual surplus; buttons Reject, Approve Claim |
| K08 | Payroll, ad-hoc payments | .../40555431677201 | same | OCR | unreadable (title only) | "Adhoc Payments", "Save & Continue" |
| K09 | Payroll, salary hold | .../40555411344785 | same | OCR | product (inferred) | "Salary Processing on hold"; columns EMPLOYEE, PAY PERIOD, AMOUNT, PAY ACTION ("Hold salary processing"), COMMENT, ACTION; text about absconding and uninformed leave, excluded from statutory calculation |
| K10 | Payroll, LWF override | .../40555411347601 | same | OCR | product (inferred) | ESI OVERRIDE, TDS OVERRIDE, LWF OVERRIDE tabs; "LWF Overrides"; columns EMPLOYEE NUMBER, EMPLOYEE NAME, GROSS SALARY, LWF EMPLOYEE, EMPLOYEE(OVERRIDDEN), LWF EMPLOYER, EMPLOYER(OVERRIDDEN), OVERRIDE MON, COMMENT, ACTION; Save & Close. [loc: India] |
| K11 | Payroll, arrears | .../40555431686289 | same | OCR | unreadable (empty state) | "Arrears", text on causes (past-dated revisions, salary holds, LOP reversal, arrear LOP recovery), "No records found" |
| K12 | Time and attendance dashboard | hubspot `.../Knowledge Base Import/af8JAtWmli_H-RAeYK4k-WdzZEM420qWSQ.png` (3947363.fs1.hubspotusercontent-na1.net) | help.keka.com/hc/en-us/articles/39946612283153-Navigating-the-Dashboard-for-Leave-and-Attendance-Trends | OCR | product (inferred) | Home, My Finances, DASHBOARD, Performance, Project, Time Attend, Payroll, Apps; Attendance Summary, Attendance Analytics, "Today's Attendance Stats", Leave Summary, Leave Analytics; filters Total Employees, All Locations, All Departments; stat labels Early/On Time Arrivals, Work From Home, Late Arrivals, Not In Yet, Holiday/Weekly Off, On Duty, Remote Clock-In; "Attendance for Past Dates"; Employees Present %, Avg. Work Hours Spent, Avg. OT hours, Total Attendance Discrepancies, "Employees' Arrival Stats" |
| K13 | Leave, employee view | hubspot `.../image-png-Sep-23-2025-08-33-57-6994-AM.png` | help.keka.com/hc/en-us/articles/39946818139025-Managing-Your-Leave | OCR | product (inferred) | nav Home, Me, Inbox, My Team, My Finances, Org, Engage, Performance, Learn; Weekly Pattern (Mon-Sun) and Monthly Stats (Jan-Dec) charts; balances Comp Offs, Earned Leave 24, Sick Leave 8 |
| K14 | Leave, team balances | hubspot `.../Knowledge Base Import/1Nt8zpVlT8czPCo8rRVmfQ3F1EsnNxmhzw-1.jpeg` | help.keka.com/hc/en-us/articles/39946766627857-Tracking-and-managing-your-team-s-leave | OCR | product (inferred) | one row per employee with columns for EMPLOYEE DETAILS, DEPARTMENT, LOCATION, TOTAL, then leave types (truncated headers: SICK LE.., PAID LE.., UNPAID, FLOATE.., SPECIAL, CASUAL, COMP.., EARNED, ANNUAL, HAJJ LE.., COVID-19, FMLA, VACATION, FMLA-.., PRIVILE..); cell values like "0/12", "Not Ap(plicable)", infinity sign for unpaid |
| K15 | Leave, settings | .../article_attachments/41343810652049 | help.keka.com/hc/en-us/articles/39946617350289-How-to-edit-a-leave-type | OCR | product (inferred) | tabs/menu DASHBOARD, APPROVALS, REPORTS, SHIFTS/WEEKLY OFFS & HOLIDAYS, LEAVE, ATTENDANCE TRACKING; sub-menu Leave Plans, Leave Types, Leave Balances, Initial Adjustments; "Leave types" with "+Add Leave Type"; columns NAME, TYPE (Regular, Compensatory Offs), IS PAID, CODE, ACTIONS; names incl. "Hajj Leave-ME", "Annual Leave - ME", "Covid-19", "FMLA", "Vacation- US" |
| K16 | Core HR, org dashboard | .../40558373913361 (same as keka.com `onpay-alt-01` image) | help.keka.com/hc/en-us/articles/39946713096465-Org-Dashboard-Overview | caption | product (inferred) | tabs DASHBOARD Summary, EMPLOYEES, ORG STRUCTURE, ONBOARDING, EXITS, PLANNING, EXPENSES & TRAVEL, DOCUMENTS, ENGAGE, ASSETS, HELPDESK, HIRING, SETTINGS; headcount 147 (45 registered, 95 not invited, 5 yet to register); Quicklinks New Employee, New Poll, New Announcement; Bulk operations (add in bulk, update in bulk, bulk invite, import job details, import custom fields, bulk import documents); Quick Reports (all employees, registered, incomplete profiles, job details, in probation, in notice period); Other Reports (employee master details, documents report, pending salary revisions, attrition report, master with custom fields); New hires and Exits lists |
| K17 | Core HR, profile settings | .../40450501179025 | help.keka.com/hc/en-us/articles/39946782805777-Customizing-Employee-s-Profile-Cards | caption | product (inferred) | caption names: Employee Directory, Organization Tree, Career Path, Logins, Contingent Staff, Profile Changes, Private Profiles, Probation, Settings, Employee profile layout, Employee Defaults, Job Titles, Employee Number, Timeline, Wall, Personal Info, ID Card, Dotted Line Manager, Employee profile structure |
| K18 | Core HR, employee profile | hubspot `.../image-png-Sep-23-2025-09-40-11-5496-AM.png` | help.keka.com/hc/en-us/articles/39946863086993-Managing-your-profile | OCR | product (inferred) | nav as K13; "View profile", Change Password, Logout; BUSINESS UNIT, DEPARTMENT, COST CENTER; tabs PROFILE, ABOUT, DOCUMENTS, ASSETS; Summary, Timeline, Wall Activity, About, Awards; prompts "What I love about my job?", "My interests and hobbies"; skills "Showcase your skills to your colleagues!" |
| K19 | Core HR, employees screen | .../40958239557265 | help.keka.com/hc/en-us/articles/39946688026385-How-to-hide-certain-details-in-the-employee-profile-from-other-users | OCR | product (inferred) | DASHBOARD, EMPLOYEES, ORG STRUCTURE, Analytics, Employee Reports, ONBOARDING; Employees: Add Employees in Bulk, Update Employees in Bulk, Bulk invite employees; Quick Reports; "Login Count" chart by day; "Exits (10)" |
| K20 | Performance, manager skills | .../51701080279953 | help.keka.com/hc/en-us/articles/39946834018193-Managing-Employee-Skills-as-a-Reporting-Manager-on-Keka | OCR | product (inferred) | nav incl. Helpdesk, Learn; Direct Reports, Indirect Reports; Total skills, Total category count, Pending approvals; "Group by skills", View requests; Assign skills, Update ratings; columns SKILLS, CATEGORY, RATING (e.g. 2/3), SKILL GAP, EXPERIENCE, CERTIFICATIONS, ACTIONS |
| K21 | Performance dashboard | hubspot `.../image-png-Sep-15-2025-12-55-39-0634-PM.png` | help.keka.com/hc/en-us/articles/39946765875729-Navigating-the-Performance-Dashboard-in-Keka | OCR | product (inferred) | tabs "Employees with Goals / without Goals"; Snapshot; "Reviewers and their Pending Reviews" ("EMPLOYEES TO REVIEW n"); "Employees with Lowest Performance Ratings" / "Highest" ("RECENT RATING"); "View all pending reviews (8) / Go to Reviews"; "Badges & Leaderboards", "Recognition Badges Given" (Top Performer, Team Player); department filter |
| K22 | Performance, goal detail | .../41818116696721 | help.keka.com/hc/en-us/articles/39946840415889-Setting-objectives-and-tracking-performance | OCR | product (inferred) | "Sub-goals (1)", "+ Add sub-goal"; "Tasks assigned to this goal"; Parent goal, Child goals with percentages; "Add note"; "Recent activity", "View full activity"; "Goal progress updated from 52.5% to 82.83%"; status words "Needs attention", "At risk"; "View Changes" |
| K23 | Performance, skills admin | .../48093195512977 | help.keka.com/hc/en-us/articles/39946713715985-Managing-the-Skills-Section-of-the-Performance-Module | OCR | product (inferred) | filters Business Unit, Department, Location, Job Title, Search; buttons Assign skills, Update Ratings, Remind employees; columns EMPLOYEE NAME, JOB TITLE, DEPARTMENT, SUB DEPARTMENT, LOCATION, SKILL, CURRENT RATING (4/5), SKILL GAP, EXPERIENCE, CERTIFICATIONS, ACTIONS |
| K24 | Performance, objectives | keka.com/media/2021/12/keka-goal-dashboard-1.png | keka.com/keka-vs-hrone | OCR | mock-up or demo tenant (inferred) | Home, Me, My Team, Org, Time Attend, Payroll, Timesheet, Performance; tabs About, Job, Time, Finances, Talent; Reviews, Objectives, Competencies & Core values; TIME FRAME; "+ Add Objectives", "Update Progress"; OVERALL PROGRESS; status counters ON TRACK, NEEDS ATTENTION, AT RISK, NOT STARTED; columns OBJECTIVES, START DATE - END DATE, ACHIEVED VS. TARGET, GOAL PROGRESS |
| K25 | Core HR, profile page | keka.com/wp-content/webp-express/webp-images/uploads/2025/10/Frame-1244834009.png.webp | keka.com/employee-profiles | OCR | mock-up or demo tenant (inferred) | Personal details, Job details, "Summary Timeline Wall activity", "Finance", "Expenses", About, Primary details (gender, DOB, marital status, blood group), "Reporting team 30" with per-person status (Leave, WFH, In) |
| K26 | Reports, workforce | keka.com/wp-content/uploads/2026/09/patriot-software-alt-01-...-1024x660.webp | keka.com/alternative/patriot-software | OCR | mock-up (inferred) | Keka nav "k Home Me Inbox Team Finance Org Engage Hire Perform Project Time Payroll Learn"; widgets "Worker type distribution" (Full-time, Contractors, Temporary, Part-time), "Gender Ratio", "Headcount (%)" |
| K27 | Time off, admin | keka.com/wp-content/webp-express/webp-images/uploads/2026/06/Timeoff-hero-1.png.webp | keka.com/us/time-off-management | OCR | mock-up (inferred) | menus MY TEAM, MY FINANCES, ORG, PERFORM, PROJECT, APPROVALS, TIME ATTEND, PAYROLL, SHIFTS/WEEKLY OFFS & PTO, TIME TRACKING; "Time Off Summary", "Time Off Requests"; "Apply Time Off": Credit Comp Off, Encash Time Offs, Time Off Policy Explanation; month calendar with Week Off; "On Leave today" |
| K28 | Reports, home dashboard | keka.com/wp-content/uploads/2026/08/Group-1321314582-2-1.webp | keka.com/us | OCR | mock-up (inferred) | "Payroll Summary", "Time To Hire", "Positions Hired", "Payroll Cost Overview" (Gross pay, Reimbursements, Employee benefits, Employee taxes, Employee count), "Course Consumption Breakdown" (In progress, Completed, Overdue, Not started), "Active Learners Trend", "Quick Actions" (Run Payroll, Hire Employee, Add Time-Off, Approve Expense, View Reports), "Skills" radar |
| K29 | Recruitment, ATS | keka.com/wp-content/webp-express/webp-images/uploads/2026/06/Feature_ATS_Candidate-Kanban-2.png.webp | keka.com/ae/applicant-tracking-system | caption | mock-up (inferred) | caption names stages "Assigned", "Interview" and a drop zone "Drag here to change candidate hiring stage" |
| K30 | Payroll, payslip widget | keka.com/wp-content/webp-express/webp-images/uploads/2026/07/Group-1321314555-3.png.webp | keka.com/hr-software | OCR | mock-up (inferred) | Paid/LOP monthly chart; amount; "Synced from attendance"; "Download payslip" |
| K31 | Payroll, statutory | keka.com/.../2026/08/Group-1-2026-08-03T123624.942.png.webp | keka.com/payroll-processing | OCR | near-empty | PF, ESI, TDS, Other Deduction fragments [loc: India] |
| K32 | Performance, OKR | keka.com/wp-content/uploads/2026/07/png-1.webp | keka.com/okr-software | OCR | unreadable | nav strip only |
| K34 | Payroll, US run | keka.com/media/2026/09/paychex-alt-keka-payroll-dashboard-overview.webp | keka.com/alternative/paychex | OCR | mock-up, demo tenant "Tezo Inc" | DASHBOARD, RUN PAYROLL, BENEFITS, COMPENSATION, ADMINISTRATION, REPORTS, SETTINGS; pay-period strip "Bi-week 7..12" Completed/Current/Upcoming; "Review & finalize / Payments / Tax & compliance" steps; "Needs attention: 5 leave approval pending, 2 attendance details missing"; Activity feed |
| K35 | Documents | keka.com/media/2025/11/Best-Document-Management-Sofware-Product-Screen-1-1-800x364.png | keka.com/best-document-management-software | OCR | mock-up, demo tenant "tezo.com" | profile tabs About, Profile, Job, Documents, Assets, Performance; document groups "Degrees & Certificates", "Identity Docs", "Employee Letter", "Signatures"; badge "SECURED: Only selected people can view this information" |

K33 is not used (it was the duplicate of K16). Dropped as not Keka: Screen-9, Screen-1, Screen-3, Screen-7, AE Screen-10.

## 3. Bayzat (UAE and KSA)

Page text of the screenshot pages was NOT read in this run (A covers the Bayzat site text). All 20 images are `OCR text only`. The G2/Capterra images are marketing composites (headline + UI crop); help-centre ones are product (inferred).

| ID | Module | Image URL | Page URL | Text present in image |
|---|---|---|---|---|
| B01 | Payroll, WPS | images.g2crowd.com/uploads/attachment/file/1859130/Aug-Directory-Payroll-EN-16x9-01.png (same as Capterra 10adb025) | g2.com/products/bayzat-bayzat/reviews | headline "WPS PAYROLL IN MINUTES / UAE & Saudi, done right"; chips WPS & SIF Files, Mudad & GOSI Ready, Automated EOSB, Payslips & Approvals, Multi-Entity Payroll; "Review and Submit Transaction"; "Download WPS file"; columns Trade License, Payment Method (Bank, Cash, Cheque), No. of Employees, Net Payout; "Submit Transaction" |
| B02 | Insurance | .../1859133/Aug-Directory-Insurance-EN-16x9-04.png | g2 (same) | "INSURANCE BUILT INTO HR"; chips Health Insurance Plans, Add & Remove Members, Digital Claims, Renewals & Quotes, Employee Benefits; "Group policies" |
| B03 | Core HR, documents | .../1859131/Aug-Directory-CoreHR-EN-16x9-02.png (= Capterra 89a8c31a) | g2 | "ALL YOUR HR IN ONE PLACE"; chips Employee Records, Document Expiry Alerts, Leaves & Time-off, Approvals & Workflows, Org Chart & Reporting; widget "Expiring documents: Tracking all docs with expiry" by month; "Expired < 30 days"; "Upload new"; "Drafts", "Files uploaded"; "Missing Mandatory doc types: 8 Employees" |
| B04 | Studio, workflows, LMS, service desk | .../1869136/Aug-Directory-Studio-EN-16x9-06.png | g2 | "BAYZAT STUDIO: Apps, workflows, tickets"; "Create a workflow: Start from scratch / pick a template"; templates "Assign a task list on new employee hire", "Send a welcome slack message to a new hire", "Email new employees to upload documents", "Send Insurance information to new hire"; LMS rules (assign to audience, reminder 3 days before deadline, manager sign-off added in Studio, escalate after due date, certificate issued as PDF to employee record and Newsfeed, re-assign every 12 months); side items Workflows, Apps Marketplace, Integrations, Service Desk, Task Manager; "QuickBooks ... Connected"; "Employee Tickets" Pending/Approved/Rejected with Ticket ID, Name, Approvers, Reject/Accept |
| B05 | Finance, cards | .../1859134/Aug-Directory-Finance-EN-16x9-05.png (= Capterra 0ee19584) | g2 | "FINANCE IN ONE VIEW: Cards, claims, payments"; chips Corporate Cards, Work Expenses, Accounts Payable, Global Payments, VAT-Ready Records; "48 active cards", "within policy, no blocked transactions", "Spend limits enforced in real time across travel, software and marketing categories"; balances Available, Pending settlements, Current; per-card actions View Card, Spending Controls ("daily, monthly or one time limits"), Card Activity, Freeze Card, "+ Request New Card" |
| B06 | Attendance, shifts | .../1859132/Aug-Directory-Attendance-EN-16x9-03.png (= Capterra 09f0ce9f) | g2 | "SMART ATTENDANCE: Face, geofence or device"; chips Face Check-in, Geofenced Attendance, Biometric Devices, Shift Scheduling, Overtime & Timesheets; left menu Dashboard, Company, Employees, Health Insurance, Time off, Attendance, Shift Scheduler, Performance, Letter Requests, Payroll; "SHIFT SCHEDULER", "Schedule Shift", rows like "1 shift/8 hours" per department/person |
| B07 | Documents | bayzathelp.zendesk.com/hc/article_attachments/17995018034449 | bayzathelp.zendesk.com/hc/en-gb/articles/14310134348433-How-to-view-employee-records-and-build-profiles | strings: Home, Company, Finance, Time, Performance; Company documents, Employee documents, My documents; ENGAGEMENT, Insights, Surveys; Health, Requests, Reports; filter "Status Active", Clear filters, Columns; columns Name, Employee ID, Hired At |
| B08 | Core HR, profile | .../17994989436817 | same article | profile tabs About Me, Work, Documents, Dependents, Personal Social, Health Insurance, Assets, Payroll, Air tickets, Attendance, Performance; "Additional data added: Please fill the information here"; Personal section with Preferred Name, First Name |
| B09 | Help centre home | .../52672882913553 | bayzathelp.zendesk.com/hc/en-gb/articles/14312357731857-How-to-track-key-employee-dates-hiring-probation-departure | "Bayzat Help Center", "Initial Setup", support channels, Company (Manage Company Assets and Documents), Payroll guide, FAQ list: Earning points on Wellness Hub, attendance on the app, request leave, Progressing through levels, "How does accrual work", health insurer, Online Doctor Consultations - UAE, Shift Scheduler FAQs |
| B10 | Core HR, menu | .../52672895406481 | same article | menu strings: All employees, Invitations, Hiring Management, Company assets, Company documents |
| B11 | Time off, policy | .../52432864820369 | bayzathelp.zendesk.com/hc/en-gb/articles/14313803582609-How-to-create-or-edit-Leaves-policies | "Leave allowance" rule: "If employee's job tenure is Between 0 until 12 Month(s) Then update the leave allowance to 24 Day(s)"; "Should leave allowance be accrued? Accrue allowance on a monthly basis ON: 2 days added each month"; "Allow negative balance ON"; "Reduce accrued days if employee takes a leave from a different policy OFF"; "Leave allowance 2"; Cancel, Next; top bar "Search", "Bayzat AI" |
| B12 | Payroll | bayzat.com/blog/wp-content/uploads/2024/06/Create-a-Salary-Structure-with-Bayzat-1024x576.jpeg | bayzat.com/blog/creating-a-salary-structure-for-uae-businesses/ | menu Company, Finance, Time, Performance, Health, Requests, Reports; table Payroll Employee, Pay Salary, Process Payroll Total Net Pay, Processed, Unpaid |
| B13 | Payroll | cdn.bayzat.com/decap-cms/images/uae/landing/payroll.png | bayzat.com/ | menu Company, Finance, Performance, Health, Requests, Reports, Settings; "PAYROLL Mar 2025 Process Payroll"; columns Company, Employee, Salary, Total Net Pay, Processed, Unpaid |
| B14 | Workflows | .../landing/workflows.png | bayzat.com/ | "Create a Workflow" cards: "Send an email when an employee is off-boarded", "Send a slack message after a manager is hired", "Create a birthday newsfeed post" (Scheduled), "Congratulate an employee after completing probation", "Automatically send exit-reentry permit after vacation...", "Assign default leave policies for new employees"; each with Start |
| B15 | AI | .../landing/bayzat-ai.png | bayzat.com/ | "BAYZAT AI: Ask Bayzat AI"; Docs Q&A ("Quickly access information across knowledge hub"), Write with AI, Insurance policy assistant, "AI Insights (New): Get insights and quick reports", Customer support AI; prompt box |
| B16 | Recruitment | .../landing/ats-banner.png | bayzat.com/ | "Video Questions" (Question 1, 2); "Sales Analyst candidate pipeline" table: Application, Auto-screening, Recruiter call, Culture add, Hired with columns Total, Archived, Moved back; "Hiring Management"; "Customize hiring workflows", "Manage candidate pipeline" |
| B17 | Insurance | .../landing/health-insurance.png | bayzat.com/ | "Health Insurance Policy": Provider (Allianz), Members, Expiry Date, "Medical Benefits"; mobile "Group policies, Current policies", plan names |
| B18 | Home, Core HR | .../landing/home-core-hr.png | bayzat.com/ | "Newsfeed" post with likes and comments; "Expiring Documents: Upcoming Residency Visa expiry in the next 6 months" with month strip and "View next 12 months" |
| B19 | Accounts payable | .../landing/finance-automation.png | bayzat.com/ | "Accounts Payable", "Upload invoice"; "AED Global Account"; Pending, Overdue, Paid invoices counters; "Search invoice# or vendor", Filters, Download; columns Invoice#, Vendor, Invoice date, Due date, Added by, Amount, Action(s) "View Authorize" |
| B20 | Home, AI report | .../landing/home-page-banner.png | bayzat.com/ | "What would you like to uncover today?" with example prompt "Provide a bar chart comparing today's attendance to the same day last week"; "Generate"; Modules Attendance, Leaves, Employees, Company documents, Payroll; Newsfeed; "NEW POSTS" |

## 4. ZenHR (MENA, KSA-first)

Z01 to Z15 are the only images in this whole file that were looked at as pixels. All are help-centre images on `s3.amazonaws.com/cdn.freshdesk.com/data/helpdesk/attachments/production/<id>/original/<file>` (full URLs in the appendix). Product screenshots, demo data (inferred). Page text of the help articles was NOT read. Local copies: `/tmp/claude-0/shots-a/zenhr/zen_s3_NN.png`.

| ID | File | Module | Page URL (help.zenhr.com/en/support/solutions/articles/...) | Method | What is visible |
|---|---|---|---|---|---|
| Z01 | 43541744965 | Time management menu | 43000734006-attendance-history | viewed (Read) | Left icon rail; flyout "Time Management" with groups "Leaves & Vacations": Manage Time Offs, Manage Adjustments, Manage Moved Balances, My Time Off Requests; "Attendance & Time Tracking": Attendance History, My Missing Punch Requests, Attendance Sheets, Employee Shifts, Employees Geolocations, Manage Attendance Records, Recommendations. Dashboard behind: branch switcher "KSA Branch", "Request a Leave", "Sick Day off 30.00 Days", "My Schedule", "Who's Off / Working Remotely", Events calendar with "+ Add / View All", "Upcoming Birthdays", floating "Switch to ZenATS" |
| Z02 | 43542895287 | System Preferences | 43000746409-attendance-sheets | viewed | "System Preferences" with search; GENERAL: Account Setup, Branch Setup, Notifications Setup, User Management; ADMINISTRATIVE SETUP: Approvals, Boarding Templates, Competencies, Custom Fields, Disciplinary Actions Setup, E-Signatures, Field Configuration, Holidays, Miscellaneous Types. Form: checkbox "Make Attendance Card ID same as Employee number"; "Functions": Function Name (Clocking), Function In "C-In", Function Out "C-Out", ADMS Function In 0 / Out 1; "Add Function" |
| Z03 | 43325080611 | Payroll | zenhrsolutions.freshdesk.com ...43000668589-company-expenses | viewed | Modal "Import Employees Recurring Transactions": download template, upload sheet; dropdown "Financial Transaction Types" with group "Company Expenses": Company Fees, Outsourcing Cost; "Import Financial Transactions". Behind: "Payroll / Manage Financial Transactions", tab "In-Payroll Financial Transactions", "Off-Cycle Paym...", "Show Filters", columns Employment Number, Employee name, ...ive Date, Status, Actions; "How-to Video" tab |
| Z04 | 43278166437 | ESS user menu | 43000030709-how-to-use-zenhr-as-an-employee-web | viewed | profile dropdown: View Profile, My Approvals, Change Language (Arabic), Change Password, FAQs, Get Support, Logout |
| Z05 | 43278165341 | ESS dashboard | same | viewed | "Dashboard"; "Your Time Off Balance" with "Balance as of date"; "Request a Leave"; Quick Actions "My Approvals", "My Schedule"; "Today's Clocking" Clock-In / Clock-Out / "Add Function"; "Announcements"; "Who's Off"; "Upcoming Birthdays"; Events calendar |
| Z06 | 43278535950 | Payslip | 43000608967-my-salaries | viewed | "Salary Slip July, 2020": Employment Number, Salary Date, Basic salary, From/To Date, Position, Hiring date, Days Worked, Social Security Salary, Days Absent; Incomes (Description, Amount, Total); Deductions (Social Security 4.25% - 9.25%, Income Tax 2020, Total); Net Salary; confidentiality footer. [loc: Jordan] |
| Z07 | 43196415442 | Payroll | 43000072427-how-to-manage-your-employees-payroll | viewed | "Payroll / Manage Financial Transactions"; tabs In-Payroll Financial Transactions, Extra Salary Financial Transactions, Off-Cycle Payments; Show Filters, Search, "Show n entries"; columns Employee Name, Transaction Type (Deduction, Income), Transaction Name (Other Deduction, Financial Claim, Commission), Amount, Effective Date, Status ("Added by HR"), Actions Details / Edit |
| Z08 | 43196415991 | Payroll | same | viewed | form "New Financial Transaction": Employee, Transaction name, Amount, toggle "Off-cycle payment" (NO), Effective on, Notes, Attachments, "Add attachment" |
| Z09 | 43504616759 | Time off | 43000733959-my-time-off-requests | viewed | same Time Management flyout as Z01 with "My Time Off Requests" highlighted (link target `/timeoff_transaction/requests`) |
| Z10 | 43504618077 | Time off | same | viewed | request detail (mobile-width): employee, "Show more"; Details: Time off type "Unpaid Leave", Date range with hours "(0.25 Hours)", Date requested; "Approval Cycle" table Approver Name, Received On, Status Approved; button "Request to cancel"; "Help" |
| Z11 | 43570911661 | Onboarding | 43000760825-employee-self-onboarding | viewed | "Create New Onboarding Workflow"; steps "Workflow details & settings", "When, where, who", "Tasks"; "Add Onboarding Tasks" (upload documents, personal details, review policies); "Employees will access these tasks through their Welcome Email"; draggable tasks "Complete profile", "Add bank account"; Back, Save |
| Z12 | 43570908801 | Offboarding | 43000692443-employee-offboarding-termination-final-settlement | viewed | "Terminate Employee"; banner "All dues were settled on Jul 23, 2025" with "Update Now"; left steps "Termination Details", "Employee Final Settlement"; final settlement document preview (blurred), net pay; buttons "Delete Final Settlement", "Download Final Settlement" |
| Z13 | 43570908805 | Core HR, profile | same | viewed | employee profile tabs: Profile, Bank Accounts, Family Info, Documents, Competencies, Insurance, Air Ticket Allowances, Timeoff Setup, Assets, Projects, Part Time Types, Disciplinary Actions, Schedules, Contracts, Custom Fields; User Info (Employment Number, "User Support ID", Reset Password); kebab menu "Offboard Employee" / "Terminate Employee"; Professional Info with List / History / Edit; Job Title, Branch, Hiring Date, Work Type, Work Location, End Of Probation, Direct Manager, Department, Period Of Employment, Supervisor, Main Project, Hierarchy Group |
| Z14 | 43618432720 | Letters, requests | 43000031707-how-to-generate-hr-letters- | viewed | "Approvals & Requests": tabs Approvals, Override Approvals, My Requests; "Add Request"; request-type list with counters: Time Offs, Financials, Overtimes, Loans, Salary Adjustments, Salary Batches, Suspension & Resumption, Miscellaneous, Missing Punches, Air Tickets; modal "Request HR Letter": HR Letter Template (e.g. "Employee Proof - Banks"), Effective Date, Notes, Preview, Request; Export as, Results per page |
| Z15 | 43539266917 | Letters (mobile frames) | 43000745169-zenhr-mobile-employee-self-service-ess- | viewed | three phone frames: "Template Name: Warning letter", Classification (Negative / Neutral), Status (Pending / Not required), Effective Date, Generated on, Generated by (Admin / Employee), "X and 9 others has been notified", buttons Take Action, View PDF, Delete. Mobile frame, used only for the letter/disciplinary workflow |
| Z16 | Webflow Payroll_Social Security-EN.webp | Reports | zenhr.com/en/modules/payroll | OCR | "Reports / Social Security Reports / Social Security Monthly Subscriptions Report"; text: "uses calculation of employee salaries to fill the official social security monthly subscriptions template automatically ... notifying the social security department about ... new employees and departing employees"; Date of month, Work location, Employees (All, New employees only). [loc: Jordan form] |
| Z17 | Webflow Payroll_Loan Management-EN.webp | Loans | same | caption | loan form: Loan Type, Employee, Transaction Details, Effective date, Attachments, Loan amount (25,000 SAR), Installment amount, Number of installments |
| Z18 | Webflow Payroll_Vacation Enhancements-EN.webp | Time off, payroll | same | OCR | form: Vacation type, Effective date, "Vacation Breakdown" (End of year balance, Effective date balance, Days), "Payroll status: In-Payroll / Off-Cycle", Notes, Attachment |
| Z19 | Webflow Payroll_Gross Up-EN.webp | Payslip | same | OCR | slip with "Gross-Up" income line, Egypt Tax, Social Insurance, Net Salary equal to the basic (net-to-gross). [loc: Egypt] |
| Z20 | Webflow Payroll_Business Travel-EN.webp | Travel | same | caption | "a business trip information page with various options and settings" (no strings) |
| Z21 | Webflow Payroll_WPS-EN.webp | WPS | same | OCR | unreadable (garbage chart table) |
| Z22 | Webflow Payroll_Provisions-EN.webp, Journal Enteries-EN.webp, Salary Pacakage Templates-EN.webp | Provisions, journal, templates | same | OCR | unreadable (empty text); no feature derived |
| Z23 | Webflow Payroll_Health Insurance-EN.webp | Insurance | same | OCR | unreadable ("+") |
| Z24 | Webflow Payroll_Multibranch-EN.webp, STB Enhancements-EN.webp | Multi-branch, end of service | same | caption | icons only (globe with pins; handshake icon) |
| Z25-Z27 | not opened | Employee management, ESS, performance Webflow images | zenhr.com modules | not read | listed on search results; not opened |

Count note: Z21 to Z24 pack several files per row; the register counts 27 distinct images (15 viewed + 12 Webflow files), of which 7 Webflow files were unreadable or icon-only.

## 5. GulfHR (UAE and GCC)

GulfHR's own site exposes only about six product screenshots; the rest are logos, banners and diagrams. Review-site crops are old (2021-2022). All `OCR text only` unless noted.

| ID | Image URL | Page URL | Kind | Text present |
|---|---|---|---|---|
| G01 | gdm-catalog-fmapi-prod.imgix.net/ProductScreenshot/1e5abcd9-5df9-4687-ac8e-c76d455763d6.png | softwareadvice.com.au/software/256993/gulfhr | product crop (inferred) | "Switch Language English", "Switch Company", nav Self Service, System Admin, Company Setups, HR Admin, Payroll Admin, Talent; "Payroll Dashboard" |
| G02 | .../ProductScreenshot/8e268d72-2780-4fa4-af47-550116f94c23.png | getapp.com.au/software/2066299/gulfhr | caption only | left menu Home, Setup Dashboard, HR Dashboard, Payroll Dashboard, Employee directory, Calendar, Inbox, Navigation, Self Service, System Admin, Company Setups, HR Admin, Payroll Admin, Talent, Company; "Leave Application" with Leave Type, Start Date, End Date, "Apply Leave"; results table (name, division, department, location, job title, leave type, start/end date, days, status, action) |
| G03 | .../ProductScreenshot/a82bcfbf-797b-4840-a681-bb58ba21e5dd.png | capterra.ca/software/214975/gulfhr | OCR | table columns Employee ID, Phone, Department, Role, Status ("On Leave"); one row repeated (mock data) |
| G04 | .../ProductScreenshot/28b48315-ad78-42c2-8bd1-835eb614f723.png | getapp.com.au (same) | OCR | "Employee Master Record", "Search Result"; columns Name, Division, Department, Location, Job Title, Date Of Birth, Mobile, Nationality; menu as G02 |
| G05 | i0.wp.com/gulfhr.ae/wp-content/uploads/2021/03/Untitled-design-23.png | gulfhr.ae/payroll-software-gulfhr/ | OCR | nav Self Service, System Admin, Company Setup, HR Admin Management, Payroll Admin, Talent; month strip with 2021 statuses (Current, Future); "Payroll Month": "March Payroll", Total Employees, Calendars Days, Payroll Processed; "Selected Payroll", "Previous Payroll" |
| G06 | .../2021/09/Website-modules-40.png | gulfhr.ae/payroll-software-gulfhr/ | OCR | shortcuts Home, Dashboard, Setup Dashboard, HR Dashboard, Payroll Dashboard; "Service Center" |
| G07 | .../2022/07/Website-modules-1-1.png | gulfhr.ae/employee-management-software/ | OCR | "Quick Links for Self Service": Leave Application, Short Leave, Service Request, Leave History, Payroll History, Employee Profile, Subscribe Leave; "News & Articles"; "Policy Announcements" |
| G08 | .../2021/09/Website-modules-42.png | same | OCR | same shortcut menu as G06 (near-empty) |
| G09 | .../2021/09/Website-modules-41.png | payroll page | caption only | three mobile screens: inbox, login screens |
| G10 | .../2023/10/Website-modules-3.png | payroll page | OCR | "BASIC" logo only |
| G11 | .../2021/09/Website-modules-39.png | payroll page | OCR | competitor logos (Oracle, Workday, Sage, SAP SuccessFactors, Microsoft Dynamics) |
| G12 | .../2026/10/integrated-hr-and-payroll-system-pay-cycle-diagram-gulfhr.png | gulfhr.ae/insights/integrated-hr-and-payroll-system/ | OCR | diagram caption: "One pay cycle ... who owns each input, where it is approved, and where the period locks"; "Late approvals after cut-off go to the next cycle as adjustments"; editorial diagram, not UI |
| G13 | .../2026/07/gulfHR_ESS-blog-Web-Blog-Banner.png | gulfhr.ae/insights/employee-self-service-portal-gcc-uae/ | OCR | mock-up (blog banner): Leave Management, Attendance & Time, Payslips, Documents, Requests; "Leave Balance 18 Days Available", "Apply Leave", "My Requests" (Leave Application, Personal Document ID Proof, Training Enrollment) with statuses Approved / Pending, "Announcements" |
| G14 | .../2026/09/Consolidated-HR-and-Payroll-Reporting-gulfHR-web-banner.png | gulfhr.ae/insights/consolidated-hr-and-payroll-reporting/ | OCR | mock-up chart tables per "Entity 1..6": Salaries, Allowances, Benefits, Other (USD); Headcount; Employees, Total Payroll, Avg. Cost / Employee; "Payroll Trend (Group)" |
| G15 | .../2025/12/Group-1437253240-1_imgupscaler.ai_V1Fast_2K-1.png | gulfhr.ae/ | OCR | near-empty ("dmg::events") |

## 6. Features seen in screenshots (taxonomy headings)

Legend: seen in = screenshot IDs. Status per section 0. Rows marked [I] are the "plain text page would not have said it" class. I note where a row is a UI detail of something A already lists.

### Core HR and employee records
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Employee profile tab set: Bank Accounts, Family Info, Insurance, Air Ticket Allowances, Timeoff Setup, Assets, Projects, Part Time Types, Disciplinary Actions, Schedules, Contracts, Custom Fields; profile history view; "User Support ID"; End Of Probation and Period Of Employment as profile fields; Hierarchy Group | ZenHR | Z13 | [I] for the tab list and Part Time Types, Hierarchy Group, Period Of Employment (A has air tickets, disciplinary, e-signature generally) |
| Employee profile tabs About Me, Work, Documents, Dependents, Personal Social, Health Insurance, Assets, Payroll, Air tickets, Attendance, Performance | Bayzat | B08 | [I] as a tab list (A lists capabilities, not tabs) |
| Profile settings: Contingent Staff, Profile Changes (change tracking), Private Profiles, Probation, Dotted Line Manager, ID Card, Career Path, Employee Defaults, Job Titles, Employee Number format, Timeline and Wall on the profile | Keka | K17 (caption only) | [I] for Contingent Staff, Private Profiles, Profile Changes, Dotted Line Manager (A has ID card, probation, career path) |
| Hide-details privacy for profile fields (article title); org dashboard "Login Count" chart; bulk import of employee documents and custom fields; "employees in probation", "in notice period", "incomplete profiles" quick reports | Keka | K16, K19 | [I]/caption; bulk-import and report names image-only |
| Employee master record search with Division column; employee directory | GulfHR | G04, G03 | [I] (Division as a level) |
| Reporting team list with live status (Leave, WFH, In) on a profile | Keka | K25 | [I], mock-up |
| Tracking of key employee dates (hiring, probation, departure) | Bayzat | B09, B10 (article title only) | title only; screenshot menu not informative |
| Residency-visa expiry widget "next 6 / 12 months" on the home page | Bayzat | B18 | [A] document expiry; widget wording [I] |

### Org chart and positions
No screenshot showed an org chart UI. Keka "ORG STRUCTURE" tab and Bayzat "Org Chart & Reporting" chip are labels only (K16, B03). Not counted.

### Documents, e-signature and letters
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Missing mandatory document types per employee, document expiry by month, "Expired < 30 days", Drafts vs Files uploaded, Upload new | Bayzat | B03 | [I] for "missing mandatory doc types" and drafts/uploaded split (A has expiry alerts) |
| Company documents / Employee documents / My documents split in the menu | Bayzat | B07 | [I] |
| Document groups on the profile ("Degrees & Certificates", "Identity Docs", "Employee Letter", "Signatures") with a "Secured: only selected people can view" flag | Keka | K35 | [I], mock-up |
| Request HR Letter: template picker (e.g. "Employee Proof - Banks"), effective date, notes, preview | ZenHR | Z14 | [A] letters by request; "Preview" and effective date field [I] |
| Warning-letter record: classification Negative/Neutral, status Pending / Not required, generated by Admin or Employee, "N others notified", Take Action, View PDF, Delete | ZenHR | Z15 | [I] (A has HR letters and disciplinary generally) |

### Onboarding and offboarding
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Onboarding workflow builder with steps "Workflow details & settings", "When, where, who", "Tasks"; tasks as draggable cards (Complete profile, Add bank account); tasks delivered through a Welcome Email; Boarding Templates in settings | ZenHR | Z11, Z02 | [A] self-onboarding generally; builder steps [I] |
| Terminate vs Offboard as two separate actions; final settlement as a document with Delete Final Settlement / Download Final Settlement; banner "All dues were settled on <date>" with "Update Now" | ZenHR | Z13, Z12 | [I] (A has F&F) |
| Workflow templates: off-board email, congratulate after probation, auto-send exit-reentry permit after vacation, assign default leave policies for new employees, birthday newsfeed post, welcome Slack message | Bayzat | B14, B04 | [A] workflows; template list [I] (A has Slack) |
| Employees in exit process and F&F-pending list inside the pay run (columns Exit Action & Reason, Last Working Day, Status, Settled Amount; Approved to Finalized) | Keka | K05 | [T] article text; [loc-neutral] |

### Time off and leave
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Tenure-banded leave allowance rule (0-12 months then 24 days), monthly accrual with day count, "Allow negative balance", "Reduce accrued days if employee takes leave from a different policy" | Bayzat | B11 | [I] (A has "how does accrual work", tenure, accru at title level; the 4-switch rule form is image-only) |
| Leave settings area: Leave Plans, Leave Types, Leave Balances, Initial Adjustments; leave type kinds Regular and Compensatory Offs; regional types "Hajj Leave-ME", "Annual Leave - ME" | Keka | K15 | [I] |
| Team leave-balance matrix, one column per leave type, cell shown as used/entitled or "Not Applicable" | Keka | K14 | [I] |
| Apply Time Off menu: Credit Comp Off, Encash Time Offs, Time Off Policy Explanation | Keka | K27 | [A] comp-off, encash (documented in A under ZenHR/Keka); menu labels [I] |
| Menu: Manage Time Offs, Manage Adjustments, Manage Moved Balances, My Time Off Requests | ZenHR | Z01, Z09 | [I] ("Moved Balances" = carry-over transfer) |
| Time-off request in hours (0.25 h), approval cycle table (approver, received on, status), "Request to cancel" | ZenHR | Z10 | [I] (hourly leave is in A for Bayzat; ZenHR UI detail new) |
| "Short Leave" and "Subscribe Leave" as self-service quick links | GulfHR | G07 | [I] |
| "Who's Off / Working Remotely" widget; "On Leave today" widget | ZenHR, Keka | Z01, Z05, K27 | [I] widget labels (A has WFH) |
| Vacation entry with payroll status In-Payroll vs Off-Cycle, end-of-year balance vs effective-date balance | ZenHR | Z18 | [I] |

### Attendance, shifts and timesheets
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Menu: Attendance History, My Missing Punch Requests, Attendance Sheets, Employee Shifts, Employees Geolocations, Manage Attendance Records, Recommendations | ZenHR | Z01 | [A] missing punch (A line 252), geolocation; "Recommendations" and "Attendance Sheets" labels [I] |
| Clock functions config (function name, In/Out labels, ADMS codes), attendance card ID same as employee number | ZenHR | Z02 | device-related (excluded from scope); noted only |
| Attendance dashboard stats: Late Arrivals, Not In Yet, On Duty, Remote Clock-In, Holiday/Weekly Off, avg work hours, avg OT hours, "Total Attendance Discrepancies: penalizations", "Employees' Arrival Stats" | Keka | K12 | [I] ("attendance discrepancies penalizations") |
| Shift Scheduler list "n shift / hours" per employee, Schedule Shift | Bayzat | B06 | [A] |
| "No Attendance" days list in the pay run with Deduct Leave action | Keka | K03 | [T] |

### Payroll
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Guided pay run: six tiles with per-step status, then Process Payroll, Review all employees, Lock Payroll; month strip Completed / Current / Upcoming; banner when inputs changed after processing ("To apply the changes and lock payroll...") | Keka | K01, K02 | [T]; [A] "mid-month changes" only generally. Pay-run guidance not in A at this level |
| Payable units for daily, hourly and per-piece employees, with Actual / Adjusted / Final columns and bulk import | Keka | K04 | [T]; not in A (A has only Bayzat "Daily Wage Calculator" title) |
| Hold salary processing vs hold salary payout as two separate lists (processing hold excludes the person from statutory calc; payout hold keeps processing but delays payment) | Keka | K09 + article text | [T]; not in A |
| Per-line Pay Action on bonuses (On Hold, Pay, Void (Never Pay), Paid Outside Keka Payroll, Partially Pay), and "Pay Outside Payroll" for overtime and shift allowance | Keka | K06 | [T]; not in A |
| Component claim review: annual limit, current balance, attachments, approved amount, payable payroll month, note that surplus over accrual is paid later | Keka | K07 | [T]; claims against salary components not in A |
| Arrears sources: past-dated revisions, holds, LOP reversals, arrear LOP recovery | Keka | K11 (text only in image) | [A] arrears; sources [T] |
| Manage Financial Transactions with three tabs: In-Payroll, Extra Salary, Off-Cycle Payments; transaction types Income and Deduction; per-transaction "Off-cycle payment" toggle; recurring-transaction import template | ZenHR | Z07, Z08, Z03 | [A] off-cycle; tabs and toggle [I] |
| Financial transaction types under a "Company Expenses" group: Company Fees, Outsourcing Cost | ZenHR | Z03 | [I] |
| Payroll list screen with Processed vs Unpaid per employee | Bayzat | B12, B13 | [I] (partial-payment visibility) |
| WPS submit screen grouped by trade licence and payment method (Bank, Cash, Cheque) with net payout and "Download WPS file", "Submit Transaction" | Bayzat | B01 | [A] WPS/SIF and cash/cheque funding in A (line 35); screen grouping [I] |
| Multi-entity consolidated payroll report: per entity salaries, allowances, benefits, other, headcount, avg cost per employee, group trend | GulfHR | G14 | [A] multi-entity; consolidated cost table [I], mock-up |
| Payroll month strip with Current/Future states, Total Employees, Calendar Days, Payroll Processed; lock/cut-off with late approvals rolling to next cycle | GulfHR | G05, G12 | [A] cut-off; screen detail [I] |
| Loan record: loan type, effective date, amount, installment amount, number of installments | ZenHR | Z17 | [A] loans |
| Payslip with Gross-Up line | ZenHR | Z19 | [A] gross-up (A line 266); [loc: Egypt] |
| Payslip distribution by "My Slips": Salary Slip and Reimbursement Slip selectors by year and month | (third party shown on a Keka blog; not Keka) | — | dropped |
| Statutory overrides screens (ESI, TDS, LWF) with employee and employer overridden columns | Keka | K10 | [loc: India]; override-with-comment pattern is generic |
| Payroll cost dashboard: gross pay, reimbursements, employee benefits, employee taxes, employee count per pay period | Keka | K28, K34 | [I], mock-up |

### UAE payments and WPS
Only Bayzat B01 (WPS file by licence and payment method; chips "WPS & SIF Files", "Mudad & GOSI Ready", "Automated EOSB") and ZenHR (Z21 unreadable). No other UAE payment screens were readable. B01's chips are headline text, not UI.

### Expenses and travel
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Corporate cards: per-card View Card, Spending Controls (daily/monthly/one-time limits), Card Activity, Freeze Card, Request New Card; "48 active cards within policy"; "spend limits enforced in real time across travel, software and marketing categories"; available / pending / current balance | Bayzat | B05 | [A] corporate cards (A line 136); category-level limits and balance triplet [I] |
| Accounts payable: Upload invoice, global AED account, Pending/Overdue/Paid counters, search by invoice or vendor, "View / Authorize" per invoice | Bayzat | B19 | [A] AP (A line 138); counters and Authorize action [I] |
| Chips "Global Payments" and "VAT-Ready Records" | Bayzat | B05 | label only |
| Cash advance requests, advance settlement and expense claims inside the pay run | Keka | article text for K02 | [T] |
| Business Travel page | ZenHR | Z20 | caption only; unreadable |

### Benefits, insurance and allowances
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Insurance policy table: provider, members, expiry date, benefit plan; mobile "Group policies" | Bayzat | B17, B02 | [A] insurance; table fields [I] |
| Insurance admin: add and remove members, digital claims, renewals and quotes | Bayzat | B02 (chips) | [A] |
| Air Ticket Allowances and Insurance as profile tabs | ZenHR | Z13 | [I] as profile tabs |

### Recruitment and hiring
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Pipeline report per job: stages Application, Auto-screening, Recruiter call, Culture add, Hired with Total, Archived, Moved back counts | Bayzat | B16 | [A] ATS; "Moved back" and "Archived" per stage [I] |
| Video Questions as part of candidate application | Bayzat | B16 | [A] one-way video interviews |
| Kanban with stages and "drag here to change candidate hiring stage" | Keka | K29 | [I], caption only |
| "Switch to ZenATS" button inside ZenHR | ZenHR | Z01, Z02 | [A] ZenATS |
| Time To Hire and Positions Hired charts | Keka | K28 | [I], mock-up |

### Performance, goals and reviews
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Goal with sub-goals, tasks, parent and child goals, activity log with before/after progress and status words (On track, Needs attention, At risk, Not started) | Keka | K22, K24 | [A] goals; sub-goals, tasks, and the activity log are [I] |
| Objective table with achieved vs target values and goal progress, "Update Progress" | Keka | K24 | [I] |
| Performance dashboard: pending reviews per reviewer, lowest / highest ratings, employees with / without goals, badges and leaderboards | Keka | K21 | [I] (A has badges generally) |
| Skills matrix: assign skills, rating x/5, skill gap, experience, certifications, manager approval of skill requests, remind employees | Keka | K20, K23 | [A] "skill gap" appears in A; the manager workflow and columns [I] |
| Competencies set up in settings | ZenHR | Z02 | [A] |

### Learning and development
Bayzat Studio LMS rule chain (assign to audience, reminder before deadline, manager sign-off step, escalation after due date, certificate issued as PDF to employee record and Newsfeed, re-assign every 12 months) (B04) [A] LMS exists; the rule chain is [I]. Keka course consumption and active-learner charts (K28) [I], mock-up.

### Engagement, surveys and recognition
Bayzat Newsfeed with likes and comments (B18, B20) [A]; ENGAGEMENT Insights and Surveys menu (B07) label only; Keka Wall, Awards, Recognition badges (K18, K21) [A].

### Communication
Company news, policy announcements and Ramadan working-hours announcement in the self-service home (G07); announcements panel (Z05, G13) [I] as home widgets.

### Helpdesk, requests and workflows
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Unified Approvals & Requests inbox with request types Time Offs, Financials, Overtimes, Loans, Salary Adjustments, Salary Batches, Suspension & Resumption, Miscellaneous, Missing Punches, Air Tickets; tabs Approvals, Override Approvals, My Requests | ZenHR | Z14 | [A] suspension and missing punch; "Override Approvals" and the request-type list [I] |
| Service Desk: employee tickets with Pending / Approved / Rejected counts and Accept / Reject | Bayzat | B04 | [A] service desk; screen [I] |
| Pending approvals counts on payroll home (leave approvals, attendance details missing) | Keka | K34 | [I], mock-up |
| Self-service "Service Request" quick link | GulfHR | G07 | [I] |

### Assets and IT
Assets tab on profiles (Keka K18, Bayzat B08, ZenHR Z13) and "Company assets" menu (Bayzat B10). [I] as tab/menu labels only; A has no stronger statement.

### Reports, analytics and dashboards
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Report lists: attrition, employees pending salary revisions, employee documents report, master details with custom fields | Keka | K16 | [A] attrition; the other report names [I] |
| Worker type distribution, gender ratio, headcount (workforce widgets) | Keka | K26 | [I], mock-up |
| Prompt-to-chart: "Provide a bar chart comparing today's attendance to the same day last week" with Generate; "AI Insights (New): Get insights and quick reports" | Bayzat | B20, B15 | [A] AI reporting |
| Social security monthly subscription report that auto-fills the official template for new and leaving employees | ZenHR | Z16 | [I]; [loc: Jordan]. UAE parallel: GPSSA contribution schedule for UAE/GCC nationals |
| Payroll home analytics tab ("PAYROLL ANALYTICS") plus Reports | Keka | K01 | [I] (label) |

### Compliance and government
Chips "Mudad & GOSI Ready", "WPS & SIF Files" (B01) [A]. Keka PF/ESI/TDS/LWF (K10, K31) are India-only [loc].

### Accounting and ERP integrations
QuickBooks "Connected" card with description "connect Bayzat payroll to the QuickBooks accounting software" (B04) [A]. ZenHR journal entries image unreadable (Z22); not counted.

### Security and admin
| Feature | Vendor | Seen in | Status |
|---|---|---|---|
| Settings groups: Account Setup, Branch Setup, Notifications Setup, User Management, Approvals, Boarding Templates, Competencies, Custom Fields, Disciplinary Actions Setup, E-Signatures, Field Configuration, Holidays, Miscellaneous Types | ZenHR | Z02 | [A] partly; the settings tree [I] |
| "Switch Company" and "Switch Language" in header; branch switcher | GulfHR, ZenHR | G01, Z05 | [A] multi-entity |
| Language switch to Arabic in user menu | ZenHR | Z04 | [A] |
| Separate "Override Approvals" path | ZenHR | Z14 | [I] |

### AI features
Bayzat AI panel: Docs Q&A across knowledge hub, Write with AI, Insurance policy assistant, AI Insights, Customer support AI (B15) [A]; "Bayzat AI" search bar on a settings page (B11) [A].

### Other
Bayzat Wellness Hub, levels and points (B09 FAQ list, titles only) [A] wellness.

## 7. Short list: image-only items most worth a second look (not a gap verdict)

None of these is a verdict that MubinFlow lacks the feature; that comparison belongs to the sibling inventory.

1. Payroll run hygiene (Keka K01 to K09, also in the article text but absent from A): payable units for daily/hourly/per-piece pay; separate "hold processing" vs "hold payout"; per-line pay action including "paid outside payroll" and "partially pay"; component claims with annual limit and accrual surplus carry-over; banner when inputs change after processing.
2. Leave policy rule form (Bayzat B11): tenure bands, monthly accrual, negative-balance switch, cross-policy accrual reduction.
3. Leave balance matrix across all leave types and the leave admin area with Initial Adjustments and Moved Balances (Keka K14, K15; ZenHR Z01).
4. ZenHR financial transactions: three tabs (in-payroll, extra salary, off-cycle) plus per-transaction off-cycle toggle and a recurring-transaction import; Company Fees and Outsourcing Cost types.
5. Missing mandatory document types per employee and expiring documents by month (Bayzat B03, B18).
6. Warning-letter record with classification and status (ZenHR Z15) and "Terminate vs Offboard" with downloadable final settlement (Z12, Z13).
7. Unified Approvals & Requests inbox with an Override Approvals path (ZenHR Z14).
8. Profile settings: Contingent Staff, Private Profiles, Profile Changes, Dotted Line Manager (Keka K17, caption only).
9. Skills matrix with manager approval of skill requests and skill gap (Keka K20, K23).
10. Bayzat Finance spend controls at category level and AP "Authorize" step (B05, B19).
Localisation only, not UAE gaps: Keka PT/ESI/TDS/LWF overrides (K10, K31); ZenHR Jordan social-security report and Egypt gross-up (Z06, Z16, Z19).

## 8. Hosts, limits and confidence

**Hosts that blocked download** (tested with `curl`, proxy returned 403 on CONNECT): help.keka.com, www.keka.com, 3947363.fs1.hubspotusercontent-na1.net, bayzathelp.zendesk.com, www.bayzat.com (page), gulfhr.ae (page), cdn.prod.website-files.com, i0.wp.com, images.g2crowd.com, gdm-catalog-fmapi-prod.imgix.net, media.trustradius.com, play-lh.googleusercontent.com, i.ytimg.com, img.youtube.com, web.archive.org. Also help.zenhr.com and www.zenhr.com (page level). The Playwright browser was blocked on help.keka.com too. **Only `s3.amazonaws.com` allowed download.** `cdn.bayzat.com` and `cdn.sanity.io` were not curl-tested; they were read through Firecrawl only. Instagram `lookaside.instagram.com` images failed in Firecrawl itself ("site not supported"); that is a tool limit, not a proxy block. YouTube thumbnails were seen only as pointers (not read).

**Downloaded locally** (not committed): 15 ZenHR Freshdesk images, resized, in `/tmp/claude-0/shots-a/zenhr/`.

**Not done / deviations from the brief**
- Target of at least 25 screenshots per vendor: met for Keka (34 examined) and ZenHR (27 examined, 15 of them viewed); not met for Bayzat (20) or GulfHR (15, of which only about 6 are real product UI, and those are old crops).
- No image was viewed for Keka, Bayzat or GulfHR; those rows rest on Firecrawl OCR or captions and may contain OCR errors (for example "guifhr.ee", "Bayzet" were passed through unchanged in the source text and not corrected here).
- Alt text was not captured separately (the Firecrawl image list returns URLs only), so alt text is not recorded.
- Video pointers (YouTube) were listed by search but not opened.
- A top-up pass on Bayzat help-centre article image lists and further ZenHR help articles (all on the downloadable S3 host) was not completed.

**Confidence per vendor** (coverage of what the vendor's screenshots could show)
- Keka: medium for payroll run, leave admin, performance, profile settings (help-centre images, product-like, demo tenants). Low for recruitment, expenses, helpdesk, documents, onboarding (almost no usable screenshots found).
- Bayzat: low to medium. Mostly marketing composites with headline text; helpful for WPS, finance, insurance, studio, documents; thin on payroll detail, expenses claims, performance, recruitment UI beyond the pipeline.
- ZenHR: medium-high for the 15 viewed images (real UI, seen), but narrow: attendance menu, financial transactions, onboarding, offboarding, HR letters, profile tabs. Payroll Webflow images mostly unreadable.
- GulfHR: low. Few current product screenshots exist; older review-site crops and banners dominate. Do not treat the absence of a feature here as evidence.

## Appendix: full ZenHR S3 image URLs (Z01-Z15)

Base: `https://s3.amazonaws.com/cdn.freshdesk.com/data/helpdesk/attachments/production/<id>/original/<file>`

- Z01: 43541744965/original/7Yly5YEtEZpot3D9qGXAGArxIO2dfccLKw.png?1739960243
- Z02: 43542895287/original/7PSBA_xDAy7ylOygATedcqKY-QnywOAvLw.png?1740487542
- Z03: 43325080611/original/naC1WiNl9gusvFf9uf7TBuFs-1D5Jbha4w.png?1652958724
- Z04: 43278166437/original/EZuBhZytJLk5rFPD_XqOoZirOneChwKXxA.png?1638878890
- Z05: 43278165341/original/gYwc_C2GDcU2odVXieh5PdiyKda-Xv0a2g.png?1638878723
- Z06: 43278535950/original/_f0zCn9dxOmbiQvPKFGDlhDwRjhSzEzB_Q.png?1638962284
- Z07: 43196415442/original/-MbzhcgAvK_GjCMb64mWIA3U18nxDOBoQw.png?1613044649
- Z08: 43196415991/original/StTQlyY9STseVRTMHkCogWrFzuZs-LzWSw.png?1613044751
- Z09: 43504616759/original/cb97kRMNZ2xDCdTK_baEuFrV-ZhGcWROug.png?1723717750
- Z10: 43504618077/original/-HxkHzcJWvYdgSKeRAjZj_8mHzAuGgwyXw.png?1723718210
- Z11: 43570911661/original/t9uevHpqqvLEEBCoTNe9Ml1qdYaVlSJzJw.png?1753264114
- Z12: 43570908801/original/bN21Rc_rnWmro3YKUYgVP99vjL-P_E2hpw.png?1753263446
- Z13: 43570908805/original/qhZsc5CxwMlI5pjciDe191vqrzOB_DNl5A.png?1753263447
- Z14: 43618432720/original/GGMfXgm83A-wKKqvyc-zrJqxezsnGg3rVA.png?1776759082
- Z15: 43539266917/original/L0mLiUV4BHAwN1poP0mVaadK2a3M2wnW-w.png?1738841196

ZenHR Webflow base: `https://cdn.prod.website-files.com/65148baf4fa5a6d1858aadd7/` files `68ecb961cd15130f0c68c6d5_Payroll_Social%20Security-EN.webp`, `68ecbba9f1cc00469eb9b0b0_Payroll_Loan%20Management-EN.webp`, `68ecbded8e634fcc42a83321_Payroll_Vacation%20Enhancements-EN.webp`, `68ecba826f9457d9c010680f_Payroll_Gross%20Up-EN.webp`, `68ecbcb9dac15261a07a9b42_Payroll_Business%20Travel-EN.webp`, `68ecbbd2e5d83f026c69af89_Payroll_WPS-EN.webp`, `68ecbacf4c2a498fb36e8efd_Payroll_Provisions-EN.webp`, `68ecbc86607741b9e48ca900_Payroll_Journal%20Enteries-EN.webp`, `68ecb9f8e618013ddb63f750_Payroll_Health%20Insurance-EN.webp`, `68ecbe175f8509d07449b642_Payroll_Salary%20Pacakage%20Templates-EN.webp`, `68ecb9102bbc70d9cbd923ad_Payroll_Multibranch-EN.webp`, `68ecbdc21c62ba96d463a867_Payroll_STB%20Enhancements-EN.webp`.
