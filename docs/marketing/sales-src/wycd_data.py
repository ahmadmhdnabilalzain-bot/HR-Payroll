"""Content for MubinFlow-What-You-Can-Do.pdf (owner brief 24dd: real daily jobs, as questions).

Tags: "" = built and can be shown today; "H" = at handover; "L" = coming later (store apps only).
Each "today" answer is checked against the nav registry (apps/web/src/nav/areas/*.ts), the screens under
apps/web/src and docs/marketing/inventory/MASTER-FEATURES.md (branch claude/wip-master, merged here).
Anything the master marks AT HANDOVER or COMMITTED, or that is off by default (meeting links), is tagged H.
No giving campaigns, wellbeing or charity anywhere (24dd).
"""

# (question, answer, tag, optional second answer, its tag)
STAFF = [
    ("Can a staff member write a resignation letter from the portal?",
     "Yes. The notice period is worked out, a letter is prepared, the right people sign it, and the letter is a PDF.", "", None, None),
    ("Can staff ask for a salary letter or an employment letter?",
     "Yes. They pick the letter, it goes to the right people to sign, and HR issues it.", "", None, None),
    ("Can staff see their payslips?",
     "Yes. Each month's payslip is on their own page as a PDF, and anything not worked out is marked on it.", "", None, None),
    ("Can staff work from home and have attendance recorded?",
     "Yes. They log arrival, breaks and departure on the web, a phone or a screen at the door. Work-from-home days show against each person's limit.", "",
     "A small program on the work computer that records working time, with the person's consent, and shows when it is on.", "H"),
    ("Can staff see their own attendance and fix a wrong day?",
     "Yes. They see their month and ask for a correction, which someone signs off.", "", None, None),
    ("Can staff schedule a meeting through the portal?",
     "A meeting link can start from an absence, in your own tool such as Teams, Zoom or Meet. You switch it on at set-up.", "H",
     "A full scheduler with invites, agenda, minutes and an AI meeting assistant.", "H"),
    ("Can staff do operational work, not just HR forms?",
     "Yes. Tasks with comments and checklists, My week, announcements, messages, requests from templates, rosters, shift swaps and IT requests.", "", None, None),
    ("Can staff ask for every kind of leave, including maternity?",
     "Yes. Annual, sick, maternity, parental, Hajj, study and unpaid leave. The manager and HR sign it off.", "", None, None),
    ("Can staff see their leave balance and how it was worked out?",
     "Yes. Each balance shows how it was worked out, so questions are short.", "", None, None),
    ("Can staff ask for half a day, or a few hours, of leave?",
     "Included at handover.", "H", None, None),
    ("Can staff ask to be paid for unused leave days?",
     "Yes. They send a request, and it follows the sign-off path you set.", "", None, None),
    ("Can staff ask for leave salary before a vacation?",
     "Yes. Salary is paid in advance within your limits, with sign-off and a repayment plan.", "", None, None),
    ("Can staff see their leave, holidays and key dates in one calendar?",
     "Yes. One calendar shows their leave, public holidays and key dates, and can feed their phone's calendar.", "", None, None),
    ("Can staff swap shifts, and see their roster?",
     "Yes. Rosters are published, a swap is requested, and a manager signs it off so cover stays right.", "", None, None),
    ("Can staff ask for overtime?",
     "Yes. They request it, it is signed off, and its cost is shown before it is paid.", "", None, None),
    ("Can staff claim expenses with receipts?",
     "Yes. A claim carries its receipts, category and VAT, then is signed off and paid.", "", None, None),
    ("Can staff book a business trip?",
     "Yes. They request the trip and tickets, and follow the answer on My business trips.", "", None, None),
    ("Can staff ask for a loan from their own page?",
     "Included at handover. Loans and advances taken from pay are already shown today.", "H", None, None),
    ("Can staff change their own details?",
     "Yes. They suggest the change, HR signs it off, and the record shows who decided.", "", None, None),
    ("Can staff see their papers and when a visa ends?",
     "Yes. My papers lists their documents and dates, and HR is warned before they lapse.", "", None, None),
    ("Can staff sign a document on their phone?",
     "Yes. They type their name, and the app records who agreed and when.", "", None, None),
    ("Can staff read policies and confirm they have read them?",
     "Yes. Policies go to the right people, and you see who has read each one.", "", None, None),
    ("Can staff ask HR a question?",
     "Yes. The HR help desk takes questions and requests, and policy questions are answered from your handbook.", "", None, None),
    ("Can staff ask IT for help or equipment?",
     "Yes. They raise an IT request, and see the equipment assigned to them.", "", None, None),
    ("Can staff ask for access to something?",
     "Yes. They ask in the app, and the owner of that area decides.", "", None, None),
    ("Can staff see every request they have made?",
     "Yes. Letters, tickets, questions, changes, access, claims and IT requests sit in one list, each showing where it stands.", "", None, None),
    ("Can staff message colleagues and read company news?",
     "Yes. Direct messages with quick votes and a mark when read, and announcements to all staff or to managers.", "", None, None),
    ("Can staff see their goals and their review?",
     "Yes. They see their goals and check-ins, and their appraisal with the manager's rating and their reply.", "", None, None),
    ("Can staff see their skills and their next career step?",
     "Yes. A skills list and the grades they could move to, with what each needs.", "", None, None),
    ("Can staff answer a weekly question and raise a concern?",
     "Yes. A short weekly question about how they feel, and a route to raise a concern.", "", None, None),
    ("Can staff refer a candidate?",
     "Yes. A referral page links to the open job, and the referral is tracked.", "", None, None),
    ("Can staff book courses and keep their records?",
     "Included at handover. Training records are already kept today.", "H", None, None),
    ("Can staff use it in Arabic, and on a phone?",
     "Yes. A language switch flips screens right to left, and a phone home shows each person's everyday jobs.", "",
     "Apps for iOS and Android from the App Store and Google Play.", "L"),
]

MANAGER = [
    ("Can my manager sign off requests in one place?",
     "Yes. Leave, expenses, hires, letters and changes wait in one list, and each item opens with its history.", "", None, None),
    ("Can my manager see who is away this week?",
     "Yes. The team calendar shows who is out, and whether the team keeps its minimum cover.", "", None, None),
    ("Can my manager name a stand-in while away?",
     "Yes. The stand-in decides on their behalf, so nothing waits.", "", None, None),
    ("Can my manager see who is in today?",
     "Yes. Attendance today shows who is in, and who is not.", "", None, None),
    ("Can my manager ask for a hire and follow it to an offer?",
     "Yes. The request is signed off by HR and the GM, the candidates sit on one board, and the offer becomes a new employee record.", "", None, None),
    ("Can my manager run appraisals for the team?",
     "Yes. Review cycles, ratings, a step to even out ratings across managers, and the employee's reply, all in one place.", "", None, None),
    ("Can my manager set goals and follow them?",
     "Yes. Company, department and personal goals sit in one tree, with progress check-ins.", "", None, None),
    ("Can my manager give tasks and see what is open?",
     "Yes. Tasks carry comments and checklists, and each person sees their own list.", "", None, None),
    ("Can my manager sign off overtime and shift swaps?",
     "Yes. Both arrive as requests with their cost or cover shown.", "", None, None),
    ("Can my manager post an announcement?",
     "Yes. One area for managers and one for all staff.", "", None, None),
    ("Can my manager plan one-to-ones?",
     "Yes. A short agenda that both sides can add to, so every talk has a point.", "", None, None),
    ("Can HR or the GM find a report by asking for it?",
     "Yes. Type what you want to know and the matching report opens.", "", None, None),
]

HR = [
    ("Can HR send an expiring visa to the PRO without a phone call?",
     "Yes. HR presses Send to PRO from the expiring paper. The PRO gets a link to that case only, with no salary, bank or full ID number. The PRO adds a quotation and comments. HR decides, with a timeline, reminders and a case PDF.", "", None, None),
    ("Can HR trace a PRO request from the day it is raised to the day the PRO is paid?",
     "Included at handover, on one reference: the PRO says how long the work will take, Finance accepts the payment as quoted, and it reaches Finance to pay.", "H",
     "The PRO returns by a second link to share the invoice, matched to the quotation and payment. The case closes with the new expiry date and a dated history.", "H"),
    ("Can HR see every PRO case and its reminders?",
     "Yes. A case list, a timeline for each case, automatic reminders, a bell notice when the PRO replies, and a case PDF.", "", None, None),
]

# Report groups: (group, [(name, plain one-line)], tag per report default "")
REPORTS = [
    ("People", [
        ("Headcount and turnover", "Who joined, who left, and how fast people leave."),
        ("Nationalities", "How many people of each nationality work here."),
        ("Leave and absence", "Who has taken or awaits leave, and what is left."),
        ("Document expiry", "Whose visa, Emirates ID or passport ends next."),
        ("Recruiting reports", "Pipeline and where candidates came from."),
        ("Safety incidents", "What was reported, and where."),
        ("Goals", "Which company and personal goals are on track."),
    ]),
    ("Pay", [
        ("Payroll summary", "This month's pay against last month's."),
        ("Payroll trend", "How pay moved over the year."),
        ("Why pay changed", "Which people or items moved the total, line by line."),
        ("Pay elements", "What each pay item cost."),
        ("Salary file register", "Which bank salary files were made, and for how much."),
        ("Payroll journal", "The accounting entry for each pay run."),
        ("Loans", "Loans and advances, and what is still owed."),
        ("Bank reconciliation", "Bank statement matched to what was paid."),
        ("Pay equity", "Where pay differs for the same grade and length of service."),
        ("Gratuity liability", "What the company owes for end of service."),
    ]),
    ("Cost and planning", [
        ("Cost by department", "Which department costs the most."),
        ("Employer cost", "What each person costs the company in total."),
        ("Cost and budget", "Spend against budget."),
        ("Payroll forecast", "Where next month's pay is heading."),
        ("Branch reports", "Pay and shifts, branch by branch."),
        ("Company cars", "What company cars and their fines cost."),
    ]),
    ("Time and attendance", [
        ("Overtime cost", "What overtime costs each month, and who earned it."),
        ("Attendance against shifts", "What happened compared with the roster."),
        ("Attendance today", "Who is in, and who is not."),
    ]),
    ("UAE workforce", [
        ("Emiratisation", "Your share of Emirati staff, and what one hire or leaver changes."),
            ]),
    ("Audit and control", [
        ("Audit trail", "Who did what, and whether the record was changed."),
        ("Sign-off report", "Who signed what, and when."),
        ("Sign-off speed", "Where decisions wait, by team and kind."),
        ("Stalled sign-offs", "Which steps are stuck, and who stands in."),
        ("Unusual entry checks", "Pay entries that look odd, for a person to review."),
        ("Mistake fixes", "How each mistake was found and fixed."),
        ("Records pack", "A pack of records to hand to an inspector."),
    ]),
    ("Dashboards for the GM and board", [
        ("HR dashboard", "What HR needs to look at today."),
        ("Executive dashboard", "The pay run in a few numbers. GM only."),
        ("Owner brief", "A short brief for the owner."),
        ("Board report", "A report to bring to the board. GM only."),
        ("IT dashboard", "Open IT requests and stock."),
        ("Analysis builder", "Pick and group fields to build your own view."),
        ("Saved reports", "Save a view and reuse it."),
    ]),
]

# Report coverage: (group, bayzat, keka, zoho, mubinflow tag "T"/"H", note) ; 1 = documented in pages read
RGRID = [
    ("People numbers: headcount, turnover, nationalities", 1, 1, 1, "T"),
    ("Pay reports: summary, trend, cost by department", 1, 1, 1, "T"),
    ("Cost, budget and forecast", 1, 1, 1, "T"),
    ("Time and attendance reports, overtime", 1, 1, 1, "T"),
    ("Leave reports", 1, 1, 1, "T"),
    ("Hiring reports", 1, 1, 1, "T"),
    ("Visa and document expiry", 1, 1, 1, "T"),
    ("Gratuity and loan reports", 1, 1, 1, "T"),
    ("Emiratisation numbers", 1, 1, 1, "T"),
    ("Pay equity", 0, 1, 1, "T"),
    ("Record of who did what", 1, 1, 1, "T"),
    ("Unusual-entry checks", 1, 1, 1, "T"),
    ("Dashboards for managers", 1, 1, 1, "T"),
    ("Pick and group your own report", 1, 1, 1, "T"),
    ("Reports sent by email on a schedule", 1, 1, 0, "H"),
    ("Owner brief and board report", 0, 0, 0, "T"),
]

ONLY = [
    ("Explain this figure.", "Click any pay figure and see its rule, its inputs and where the rule came from."),
    ("An audit trail you can test.", "Check the record to see whether anyone changed an entry."),
    ("Decision speed and stalled steps.", "See where requests wait, and who stands in."),
    ("One switch hides pay.", "Reports and exports leave money out while amounts are hidden."),
    ("What one hire changes.", "See what one hire or leaver does to your Emiratisation share."),
    ("Owner brief and board report.", "A short brief and a report to bring to the meeting. The board report is for the GM."),
]

GM_DAY = [
    ("Morning", "Open Home. See what needs you, and nothing else."),
    ("Check", "Click a pay figure and see how it was worked out."),
    ("Sign off", "Sign the pay run, seeing who prepared and who checked it."),
    ("Away", "See who is on leave this week and whether teams have cover."),
    ("Decide", "Clear the other waiting requests from one list."),
]
HR_DAY = [
    ("New joiner", "Turn an accepted offer into a record. The welcome checklist starts."),
    ("Leave", "A leave request arrives, the manager signs it off, the balance updates."),
    ("Letter", "A salary letter is requested and goes to the right people to sign."),
    ("Renewal", "See visas ending soon. Start a renewal and share it with the PRO."),
    ("Month end", "Check pay and bank accounts before the salary file goes."),
]

# Everyday grid. Competitor 1 = documented in the pages we read (MASTER coverage 'documented').
GRID = [
    ("Staff records and profiles", 1, 1, 1, "T"),
    ("Arabic and English screens", 1, 1, 1, "T"),
    ("Leave requests and balances", 1, 1, 1, "T"),
    ("See who is away and team cover", 1, 0, 1, "T"),
    ("Clock in from web, phone or screen", 1, 1, 1, "T"),
    ("Shift rosters", 1, 1, 1, "T"),
    ("Payslips for every person", 1, 1, 1, "T"),
    ("Pay staff through the bank salary file (WPS)", 1, 1, 1, "T"),
    ("Loans and advances from pay", 1, 1, 1, "T"),
    ("End of service and final settlement", 1, 1, 1, "T"),
    ("Letters from templates", 1, 1, 1, "T"),
    ("Letters with a QR code others can check", 0, 0, 0, "T"),
    ("Visa and document expiry tracking", 1, 1, 1, "T"),
    ("Hiring: candidates and interviews", 1, 1, 1, "T"),
    ("Welcome checklists for new joiners", 1, 1, 1, "T"),
    ("Performance reviews", 1, 1, 1, "T"),
    ("Goals and company objectives", 1, 1, 1, "T"),
    ("Learning courses and records", 1, 1, 1, "H"),
    ("Staff surveys and weekly pulse", 1, 1, 1, "T"),
    ("Expense claims with receipts", 1, 1, 1, "T"),
    ("Meetings and calls", 0, 0, 1, "H"),
    ("Announcements", 1, 1, 1, "T"),
    ("Messages between staff", 0, 0, 1, "T"),
    ("Tasks with comments and checklists", 1, 1, 1, "T"),
    ("PRO round trip: quotation, sign-off, payment and invoice in one link", 0, 0, 0, "H"),
    ("Reports and dashboards", 1, 1, 1, "T"),
    ("Use it from your phone", 1, 1, 1, "T"),
]

FEEL = [
    ("Monday morning is calm.", "You open Home and see what needs you. Nothing else is shouting."),
    ("Month end stops being a scramble.", "Checks run before the bank file goes, so mistakes are caught early."),
    ("Questions have answers.", "Click a figure and see how it was worked out. Ask who did what and find out."),
]

WHY = [
    ("Everything in one place.", "People, leave, pay, letters, hiring and reports sit together, so nobody re-types or chases."),
    ("Built for life in the UAE.", "Bank salary file, visas, gratuity, Ramadan hours, Emiratisation, Arabic and English."),
    ("Clear sign-offs.", "Every request has a path, and nobody signs off their own work."),
    ("Numbers you can explain.", "Each figure shows its working, so a GM can sign knowing what is in it."),
    ("Set up for your industry.", "Start from a bank, insurer or construction setup, then adjust it to the way you work."),
]

HANDOVER = [
    "Half-day and hourly leave", "Loans from the staff page", "A meeting scheduler with invites, agenda and minutes",
    "A work-from-home desktop agent, with consent", "Courses, bookings and completion records",
    "Reports sent by email on a schedule", "The PRO quotation going to Finance for payment",
    "See which job pages bring applicants (website insights)",
]
