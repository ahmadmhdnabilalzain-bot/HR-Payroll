"""Rows that are not catalogue rows: owner rulings (24cv to 24db), competitor gaps, ledger-only features,
platform items and the unclear items settled by reading the code.

X(module, feature, outcome, status, evidence, source, cov, note)
status: D BUILT-DEMO, W BUILT-WIRED (checked), H AT HANDOVER, C COMMITTED FOR HANDOVER, L COMING LATER,
        X EXCLUDED, T CERTIFICATION LATER, Q OPEN QUESTION
cov: a gap-table id | "cmp:key" | a (Bayzat, Keka, Zoho) tuple of D, P, ND | None (not mapped, not searched)
"""
from data_manifest import PLATFORM

PEO, ORG, DOC, JOIN, LEAVE = ("People and records", "Organisation", "Documents and letters", "Joining and leaving",
                              "Leave and time")
ATT, PAY, WPS, EXP, HIRE = ("Attendance and shifts", "Payroll", "Salary file and payments", "Expenses and benefits",
                            "Hiring")
PERF, COMM, ASSET, REP, UAE = ("Performance, learning and engagement", "Communication and tasks", "Assets and IT",
                               "Reports and dashboards", "UAE workforce")
FIN, SEC, WORK = "Accounting and finance", "Security, access and audit", "Workspace, language and display"

ROWS = []


def X(mod, feature, outcome, status, evidence, source, cov=None, note="", wired=None):
    ROWS.append(dict(mod=mod, feature=feature, outcome=outcome, status=status, evidence=list(evidence), source=source,
                     cov=cov, note=note, wired=wired))


# ---------------------------------------------------------------- ledger-only features that are built
X(PEO, "New hire appears everywhere after sign-off", "One approval puts the joiner in People, the org chart, pickers, headcount and the next pay run.",
  "D", ["apps/web/src/people", "apps/web/src/hrflags"], "LEDGER 24ao; inventory B", None,
  "Demonstration state; the same sign-off on the server is the hiring route.")
X(ORG, "Responsibilities per position", "A position states what it is responsible for, beside the grade and starting level.",
  "D", ["apps/web/src/people/team/RoleSheet.tsx"], "Owner verdict V7, V8; plan inventory C row 8", "CH-14")
X(PAY, "Pay effects: next-run view and next journal", "See what a decision does to the next pay run and its journal before it happens.",
  "D", ["apps/web/src/payfx"], "LEDGER 24n, 24ap", None,
  "Claims, corrections, loans, advances, fines and bonuses land in the next run; the cut-off day setting is not read here (see N11).")
X(PAY, "Compare against the old payroll (parallel run)", "A measured match of this system's pay against the current payroll before switching.",
  "D", ["apps/web/src/setup/migration/Parallel.tsx"], "Plan 17 T4; plan inventory C row 100", ("ND", "D", "D"),
  "A report on sample data; opening balances and history import are the data-import build.")
X(PAY, "Recurring pay items with a visible rule and undo", "Standing pay items are scheduled and can be undone.",
  "D", ["apps/web/src/intel/pay/recurring"], "LEDGER 24b, 24ab", None)
X(PAY, "Issued salary file is never edited", "Before issue a run goes back to draft; after issue a change is a rectification, not an edit.",
  "D", ["apps/web/src/payrun"], "LEDGER 24az, 24bg", None)
X(PAY, "Server pay run computed from stored records", "Pay follows leave, timesheets, pay terms, deductions and policy; typed monthly amounts are refused and approval re-checks the snapshot.",
  "C", ["packages/api/src/payroll/compute.ts", "packages/api/src/payroll/run-load.ts"], "LEDGER 24av, 24bg; inventory C row 101", None,
  "Server code with tests (compute.test.ts, pay-inputs.test.ts); the demonstration screens do not call the server. Wiring the screens to it is completed for handover (24cy).")
X(PAY, "Pay run reads attendance (approved timesheets)", "Time worked becomes pay lines without retyping.",
  "C", ["packages/api/src/payroll/run-load-inputs.ts", "packages/api/src/time"], "LEDGER 24bj item 5, 24bk, 24cy; plan 9 T6", None,
  "The server reads approved timesheets (pay-inputs.test.ts, pay-records.test.ts). The demonstration pay run does not read check-in records. Completed for handover (24cy).")
X(PAY, "Cut-off day reaches the pay engine", "An entry made after the client's cut-off day joins next month's pay, in the pay-effects lists and the engine.",
  "C", ["apps/web/src/hrflags/cutoff.ts", "packages/api/src/payroll/cutoff.ts", "apps/web/src/payfx"], "LEDGER 24bk residual, 24cy", None,
  "The setting (N11) and its sentence exist; payfx is not re-routed by it and no test names cutoffDay or inputsAsOf. Completed for handover (24cy).")
X(PAY, "Unjustified-absence pay effect behind a client policy switch", "Pay changes for an unjustified absence only when the client's policy says so.",
  "H", ["packages/api/src/payroll/absence-decisions.ts", "apps/web/src/hrflags"], "LEDGER 24bj, 24ch", None,
  "The switch (payroll.payUnjustifiedAbsence) starts off; the payslip never carries the reason.")
X(PAY, "Dependants, visa, school and air-ticket allowances", "Dependants' dates and allowance balances tracked, with the PRO told 60 days early.",
  "D", ["apps/web/src/intel/pay/dependants"], "LEDGER 24h", "CH-10")
X(JOIN, "Notice allowance taken from the settlement", "A short-notice amount shows as a signed line, switchable per client and removable per case with a reason.",
  "D", ["apps/web/src/exitdocs", "packages/engine/src/termination.ts"], "LEDGER 24ck, 24cl", None,
  "Notice default 40 days with a per-contract override (30 to 90).")
X(JOIN, "Regulated-role exit rules", "Non-objection, five-day resignation notice and a mandatory exit interview for bank and insurer roles.",
  "H", ["apps/web/src/regulated-roles"], "LEDGER 24o", None, "A sector option; targets are not asserted for banks.")
X(LEAVE, "Unexplained absence chase and call", "HR is told when someone does not turn up and nobody said why; a call button starts the chase.",
  "D", ["apps/web/src/absence"], "LEDGER 24bb, 24bj", None, "Cut-off time default 10:00; sick-leave proof (PDF or image, 5 MB) kept private to HR and the person.")
X(LEAVE, "Meeting link from an absence, in the client's own tool", "Start a call with the client's chosen meeting tool from an absence record.",
  "H", ["apps/web/src/absence/calls.ts", "apps/web/src/absence/StartCall.tsx"], "LEDGER 24bb, 24bh", None,
  "Settled: built, setting calls.provider defaults to off, so it is switched on at set-up. No test names it. It builds a link from the client's tool address; in-app video is ruled out (24bh).")
X(LEAVE, "Not-paid-in-full list before release", "HR sees who will not be paid in full, and why, before the run is released.",
  "D", ["apps/web/src/payrun"], "LEDGER 24bb", None)
X(LEAVE, "Overtime windows, holiday and night premium, tolerance, grace and breaks", "Client overtime and attendance rules applied once the client gives its policy.",
  "H", ["apps/web/src/setup/structure", "packages/engine/src/time"], "LEDGER 24cc; GAP TA-09, TA-10, TA-12", "TA-09",
  "Engine day-sheet exists; values are configuration set at onboarding.")
X(EXP, "VAT on a claim held until decided", "The VAT shown on a receipt waits in a pending VAT account until a person decides the code.",
  "D", ["apps/web/src/ledger/ClaimAccount.tsx", "apps/web/src/pay/Expenses.tsx"], "LEDGER 24bn; comparison sheet", "cmp:vat")
X(SEC, "Step-up approval for risky changes", "A second confirmation for IBAN changes and urgent bonuses.",
  "D", ["apps/web/src/intel/governance"], "LEDGER 24j; inventory C row 192", "SC-07", "Flow only in the demonstration; confirmation on the approver's own device is the server step.")
X(SEC, "Ghost-employee and payroll-fraud checks", "A duplicate bank account, phone or ID is flagged for review.",
  "D", ["apps/web/src/intel/governance"], "LEDGER 24j; inventory C row 193", None)
X(DOC, "Policy decision trees from the handbook", "Staff answer questions from company policy.",
  "D", ["apps/web/src/desk/trees"], "LEDGER 24n", None)
X(ASSET, "Fuel and maintenance anomaly detector", "Odd fuel lines are flagged against leave and travel.",
  "D", ["apps/web/src/desk/fuel"], "LEDGER 24k", None)
X(COMM, "My requests: every request and its state", "An employee sees letters, tickets, questions, changes, access, claims and IT requests in one list.",
  "D", ["apps/web/src/asks", "apps/web/src/me"], "LEDGER 24aq", None)
X(HIRE, "Job post draft from a requisition", "A post is drafted with the years asked; a referral page links to it.",
  "D", ["apps/web/src/recruiting", "apps/web/src/hirepol"], "LEDGER 24cf", "RC-06", "Publishing outside is the job-board build.")
X(UAE, "Deadline calendar with late alerts", "Everything due, and when it goes late, in one calendar with an ICS feed.",
  "D", ["apps/web/src/people/papers/Calendar.tsx", "packages/engine/src/deadlines"], "Plan 11 F3; inventory C row 165", None,
  "Dates come from the engine deadline rule packs; the calendar screen itself does not import the engine, so not marked wired.")
X(FIN, "Manual journals with reversal", "HR prepares, the General Manager signs, and a reversal carries its reason.",
  "D", ["apps/web/src/ledger/NewJournal.tsx"], "LEDGER 24aw", None)
X(FIN, "Period close signed by a second person", "A closed month stays closed; late postings go to the next open month.",
  "D", ["apps/web/src/ledger/PeriodsPage.tsx", "packages/api/src/ledger/period-close.ts"], "LEDGER 24aw; comparison sheet", "cmp:close")
X(SEC, "Uploaded photos stripped of location data", "Photos are stored without their location metadata.",
  "C", ["packages/api/src/files"], "LEDGER 24ae", None, "Server code with a test; no screen.")
X(SEC, "Multi-tenant isolation with row-level security", "One company can never read another company's data.",
  "H", ["packages/api/src/db", "packages/api/src/tenant"], "LEDGER S3, S11; inventory C row 244", None,
  "Built on the server with tests; the demonstration does not call the server. Switched on when the client's environment is created.")
X(SEC, "Per-company encryption keys with master-key rotation", "Sealed data with rotatable keys.",
  "H", ["packages/api/src/crypto"], "LEDGER S3 L79, 24ai", None, "Server code; no screen.")
X(SEC, "Server hardening: headers, shared rate limits, refusal of unsafe settings", "Rate limits survive restarts and an unsafe production setting is refused.",
  "H", ["packages/api/src/http", "deploy/check-env.mjs"], "LEDGER 24ae, 24ai", None)
X(SEC, "Sign-in with named people and a read-only chairman view", "A real person on every action; the owner monitors read-only.",
  "D", ["apps/web/src/demo", "apps/web/src/nav/seats.ts"], "LEDGER S22 L832, L876; owner verdict V1, V22", None)
X(WORK, "Every notice opens its item with history and next steps", "A notice or decision opens its root with what, why, since when, owner, history and the next step.",
  "D", ["apps/web/src/item"], "Owner verdict V18 to V21; LEDGER S22", None)
X(WORK, "One page failing does not take the app down", "A broken page shows a message with Reload and Back to Home.",
  "D", ["apps/web/src/shell"], "LEDGER 24au", None)
X(WORK, "Setup home: company settings in one place", "Rules, signing profiles, privacy and auditor access are set from one area.",
  "D", ["apps/web/src/setup"], "LEDGER S23 L903", None)

# ---------------------------------------------------------------- committed: owner rulings 24cv to 24db (seed rows 1 to 22 and Zoho rows 23 to 41)
X(WPS, "Pay the bank directly (exchange-house and bank routes)", "Salaries are paid from payroll through the bank, with payment status and funds confirmation.",
  "C", ["packages/engine/src/payments"], "LEDGER 24cv seed 2; 24by; GAP BP-01, BP-02, BP-03", ("D", "ND", "ND"),
  "Today a labelled Demo channel and person-entered results exist. Per bank, once the bank's template or API is known.")
X(HIRE, "Job posting to boards and a careers page", "Post a vacancy to job boards and a careers page from the requisition.",
  "C", ["apps/web/src/recruiting"], "LEDGER 24cv seed 3; GAP RC-06", "RC-06")
X(HIRE, "CV parsing and ranking that shows its basis", "Fewer hours reading CVs; a person decides, the ranking explains itself.",
  "C", [], "LEDGER 24cv seed 3; GAP RC-07, AI-05; 24e", "RC-07", "Reverses the earlier 'not built on purpose' (24); later ruling wins. No automated rejection.")
X(HIRE, "Video interviews and skill assessments", "Run interviews and assessments inside the hiring flow.",
  "C", [], "LEDGER 24cv seed 3; GAP RC-08", "RC-08")
X(HIRE, "Background verification", "Verification checks inside the hiring flow.",
  "C", [], "LEDGER 24cv standing rule; GAP RC-11", "RC-11")
X(PERF, "Learning courses (course library, booking, certificates)", "Host courses and track completion and certificates.",
  "C", ["apps/web/src/people/talent"], "LEDGER 24cv seed 4; GAP LD-01, LD-04", ("D", "D", "D"), "Today: completion records and short safety trainings only.")
X(PERF, "Engagement survey builder and eNPS", "Build, send and score surveys.",
  "C", ["apps/web/src/people/talent/Surveys.tsx"], "LEDGER 24cv seed 5; GAP SE-03", "SE-03", "Today: weekly pulse and closed results.")
X(PERF, "Recognition, kudos feed and rewards", "Peer recognition and rewards.",
  "C", [], "LEDGER 24cv seed 5; GAP SE-04, PF-05", "SE-04")
X(PERF, "360 feedback", "Multi-rater feedback.", "C", [], "LEDGER 24cv seed 6; GAP PF-03", "PF-03")
X(PERF, "Nine-box talent matrix", "Place people on a performance and potential grid.", "C", [], "LEDGER 24cv seed 6; GAP PF-04", "PF-04")
X(PERF, "Succession planning and talent pools", "See who can step into a role.", "C", ["apps/web/src/intel/ops"], "LEDGER 24cv standing rule; GAP CH-17", "CH-17",
  "Bus-factor and career lattice exist but are not this.")
X(PERF, "Performance-linked pay proposals", "Appraisal outcomes become bonus or increment proposals into pay inputs.",
  "C", [], "LEDGER 24cv standing rule; plan 10 T6; GAP PF-06", "PF-06")
X(PERF, "Wellbeing and fitness challenges", "Wellbeing programmes inside the product.", "Q", [], "LEDGER 24cv standing rule, 24cw; GAP SE-08", "SE-08", "Bayzat documents it. Sits next to the excluded wellness perks (24cc); owner to say whether it is in or out.")
X(FIN, "Project billing and timesheet billing", "Bill clients from time and expenses.",
  "C", [], "LEDGER 24cv seed 7; plan 16 F5, F7; GAP EX-09, TA-14", ("D", "D", "P"))
X(EXP, "Insurance brokerage, insurance cards, corporate cards and global accounts", "Excluded: the client deals with its PRO for insurance; cover per person stays recorded as built.",
  "X", ["apps/web/src/people/safety"], "LEDGER 24cv seed 8, 24cw; GAP BN-04, EX-05, BP-07", ("D", "ND", "ND"),
  "Owner ruling 30 Nov 2026. Not a gap in sales material.")
X(EXP, "Telehealth, pharmacy, wellness perks", "Excluded: group health insurance, telehealth and pharmacy are not ours.",
  "X", [], "LEDGER 24cc, 24cw; GAP BN-05", "BN-05")
X(EXP, "US-style benefits plans (enrolment and eligibility)", "Excluded: UAE focus. UAE benefits recorded beside pay stay (allowances, cover recorded, housing, kit).",
  "X", [], "LEDGER 24da row 34, 24db; GAP BN-02", ("ND", "ND", "D"), "Zoho documents it as a People Plus column (search excerpt only).")
X(PLATFORM, "Other countries' payroll and statutory rules (India, KSA, US forms)", "Excluded: MubinFlow is UAE only.",
  "X", [], "GAP OS-01 to OS-05; plan inventory C section 5; LEDGER 24db", None)
X(PLATFORM, "Named integrations and connectors", "Connect the named accounting, ERP and HR tools clients already use.",
  "C", ["packages/api/src/webhooks", "packages/api/src/apikeys"], "LEDGER 24cv seed 9; GAP IA-02, IA-03", ("D", "D", "P"),
  "Open API, keys and webhooks exist; no named connector. Supersedes the earlier ruling that declined Xero and QuickBooks layouts (24ci).")
X(ATT, "Biometric devices and face check-in", "Punches arrive from the client's devices; face check-in with liveness.",
  "C", ["apps/web/src/nav/areas/clock.ts"], "LEDGER 24cv seed 10; GAP TA-03, TA-04", ("D", "D", "D"), "Today: device settings and check-in on web, phone or kiosk.")
X(ORG, "Payroll for several legal entities", "One login, one run per trade licence.",
  "C", [], "LEDGER 24cv seed 11; GAP CH-06, PR-22", ("D", "D", "D"), "Today: one legal entity per account.")
X(PAY, "Payroll in several currencies", "Pay and record in more than one currency.",
  "C", [], "LEDGER 24cv seed 12; GAP PR-23", ("D", "ND", "P"), "Zoho: early access (20 Apr 2026). Overrides the earlier 'only if a client asks' (24cc).")
X(UAE, "DEWS for DIFC", "End-of-service savings scheme contributions for DIFC employers.",
  "C", [], "LEDGER 24cv seed 14, 24cx; GAP GS-09", ("D", "D", "D"), "Built from the authority's own text only, shown as we read it; no regulator-acceptance claim.")
X(UAE, "Other UAE pension schemes and GCC nationals' social security", "Contribution rules for other schemes and for GCC nationals employed in the UAE.",
  "C", ["packages/engine/src/payroll/gpssa.ts"], "LEDGER 24bt; GAP UC-03, UC-04", "UC-04", "GCC national gratuity is refused by name in the engine until a source exists.")
X(UAE, "Pro-rated social-security contributions by days worked", "Employer and employee contributions follow days worked.",
  "C", [], "LEDGER 24da row 31; Zoho Z03 (20 Mar 2025)", ("ND", "ND", "D"))
X(ATT, "Duty resumption after long leave", "A return-to-work step after extended leave.", "D",
  ["apps/web/src/resume", "apps/web/e2e/attendance-pay.spec.ts"], "LEDGER 24cv seed 15; docs/verification/payroll-depth-d-2026-11-30.md", ("ND", "D", "ND"),
  "Web demo: expected return date, HR records the return, 'Not back' flag, audit. Long leave threshold is a company setting (default 14 days).")
X(ATT, "Pay penalty for early leaving as company policy", "A short or early day can carry a pay effect when the company sets the policy.",
  "D", ["apps/web/src/attpay", "packages/engine/src/payroll/attendance-pay.ts"], "LEDGER 24cv seed 16; docs/verification/payroll-depth-d-2026-11-30.md", ("D", "D", "ND"),
  "Off by default (flag only, ruling 24ch). On: minutes short priced through the engine, Article 25 caps applied.")
X(PAY, "Pay benchmarks and pay-gap checks against market data", "Compare pay with market bands and check gaps.",
  "C", ["apps/web/src/pay/sandbox"], "LEDGER 24cv seed 17", ("ND", "D", "ND"), "Today: slider and drafts, no market data.")
X(PLATFORM, "Free-form workflow builder", "Build approval and request workflows without a developer.",
  "C", ["apps/web/src/setup"], "LEDGER 24cv seed 18; GAP AD-03, AI-07", ("D", "ND", "D"), "Today: configurable sign-off levels.")
X(PLATFORM, "AI assistant, Copilot-style help and an MCP server", "Ask questions of company data; proposals enter the approval queue with citations.",
  "C", [], "LEDGER 24cv seed 19; plan 17 A1-A5; GAP AI-01, AI-06", ("D", "D", "D"), "Today only rule-based finders. No model call in the product.")
X(EXP, "Receipt scanning (OCR)", "Fields are read from a scanned receipt as a suggestion a person confirms.",
  "C", ["packages/api/src/receipts", "apps/web/src/docread"], "LEDGER 24cv seed 20; 24a; GAP EX-03", ("D", "D", "D"),
  "Today a seam and a sample-document reader. A real OCR service needs an account and a data-protection check.")
X(COMM, "Intercompany chat", "Messages across legal entities.",
  "C", ["apps/web/src/messages"], "LEDGER 24cv row 22, 24cx", None, "Extends Messages across entities; depends on the multi-entity build.")
X(FIN, "Gratuity accrual posted to the ledger after each approved pay run", "The end-of-service provision books itself.",
  "C", ["packages/api/src/ledger/month-end.ts"], "LEDGER 24da row 24; 24ad", ("ND", "ND", "D"), "Month-end accrual code exists on the server; the per-run posting is not found.")
X(REP, "Gratuity liability report by chosen date or range", "The liability at any date or between two dates.",
  "C", ["apps/web/src/reports"], "LEDGER 24da row 25", ("ND", "P", "D"), "A live liability figure exists; the date-range report was not found.")
X(JOIN, "Bulk final settlement from an imported file", "Settle several leavers from one file, with unpaid leave for gratuity.",
  "C", [], "LEDGER 24da row 26", ("ND", "ND", "D"))
X(JOIN, "Resettlement pay run for staff who left without full pay", "A later run pays what a leaver was still owed.",
  "C", [], "LEDGER 24da row 27", ("ND", "ND", "D"))
X(PAY, "Recurring, unit-based and formula earnings; basic from gross", "Quarterly to biennial pay items, hourly or per-piece units, formula allowances.",
  "C", [], "LEDGER 24da row 28; GAP PR-17, PR-29", ("P", "P", "D"))
X(EXP, "Air ticket entitlement, allowance and claims", "Track and claim air tickets and a travel allowance.",
  "C", ["apps/web/src/intel/pay/dependants"], "LEDGER 24da row 28; GAP LA-05", "LA-05", "Today: dependants' ticket allowance only.")
X(PAY, "WhatsApp payslip bot and payroll notifications", "Download the payslip as a password-protected PDF by message.",
  "C", ["packages/api/src/whatsapp"], "LEDGER 24da row 29; Zoho Z03", ("P", "ND", "D"), "Decisions by message exist; no payslip bot.")
X(PAY, "Employee loan request from the portal; limit from accrued gratuity", "An employee asks for a loan and sees the limit.",
  "C", ["apps/web/src/pay/Loans.tsx"], "LEDGER 24da row 30; GAP LA-03, GS-08", "LA-03", "Loans and advances exist; self-request and the limit were not confirmed.")
X(ATT, "Bradford absence score", "A score that flags repeated short absences.", "C", [], "LEDGER 24da row 32; GAP LV-12", ("ND", "P", "D"),
  "Comp-off and grants are built (catalogue 5.07); the Bradford score is not.")
X(ATT, "Shift rotation, patterns and shift change requests", "Rotations and patterns published, with change requests.",
  "C", ["apps/web/src/shifts"], "LEDGER 24da row 33", ("P", "D", "D"), "Rosters, swaps and open shifts exist; rotation was not found.")
X(FIN, "Accountant collaboration workspace", "An outside accountant works with the books.",
  "C", ["apps/web/src/setup/auditor"], "LEDGER 24da row 35", ("P", "ND", "D"), "Today an auditor seat and an evidence room only.")
X(DOC, "Mail merge and a template library for HR documents", "Issue many documents from one template; start from a pack of standard forms.",
  "C", ["apps/web/src/people/verify"], "LEDGER 24da row 36; GAP DL-08, DL-10", ("ND", "ND", "D"))
X(PEO, "Import of past salary history; SWIFT code on bank records", "Bring history in and hold the SWIFT code.",
  "C", [], "LEDGER 24da row 37; Zoho Z03", ("ND", "ND", "D"), "Pay before joining exists (catalogue 4.11).")
X(ATT, "Temp-worker staffing", "Schedule temps, record their timesheets and invoice for them.",
  "C", [], "LEDGER 24da row 39, 24db", ("ND", "ND", "P"), "Zoho: Workerly (search excerpt only). Licensed agencies only, after a MOHRE check (24k).")
X(PAY, "Zoho 'giving module' (meaning to be confirmed)", "Committed once its meaning is confirmed.",
  "Q", [], "LEDGER 24da row 41, 24db", ("ND", "ND", "P"), "Research task first: find out what it is before building.")

# ---------------------------------------------------------------- Books-level finance breadth (24db) and engine-only tax work
X(FIN, "Bank feeds and live statement import", "Statement lines arrive without typing.",
  "C", ["apps/web/src/recon"], "LEDGER 24db; 24c; 24da row 38", ("ND", "ND", "D"), "Needs the client's bank account; reconciliation by pasted or sample statement exists.")
X(FIN, "VAT 201 return, VAT ledger and TRN checks", "A worked VAT 201 to type into the portal.",
  "C", ["packages/engine/src/vat/box201.ts", "packages/engine/src/tax/vat201.ts"], "LEDGER 24db; plan 12 F1-F6", ("ND", "ND", "D"),
  "Engine built and tested (vat201.test.ts); no route and no screen. No claim that any filing is accepted by the authority.")
X(FIN, "Corporate tax worksheet and disallowed-expense flags", "Tax estimate from entered figures; flags only, never advice.",
  "C", ["packages/engine/src/tax/corporate-tax.ts", "packages/engine/src/rules"], "LEDGER 24db; plan 12 F7", ("ND", "ND", "D"),
  "Engine built; no screen. The tests named corporate tax only through the rule pack; confirm when the screen is built.")
X(FIN, "E-invoicing readiness and exchange through an accredited provider", "Know the dates and exchange e-invoices.",
  "C", ["packages/engine/src/tax/einvoicing.ts", "packages/engine/src/ledger/einvoice-ports.ts"], "LEDGER 24db, 24ad; plan 12 F8-F10", ("ND", "ND", "D"),
  "Readiness tracker and provider ports are engine code; no provider and no screen. No claim of acceptance by the authority.")
X(FIN, "Sales invoicing and receivables", "Invoice clients and track what they owe.", "C", [], "LEDGER 24db; plan 16 F5; GAP EX-09", ("D", "D", "D"))
X(FIN, "Inventory", "Stock records inside the books.", "C", [], "LEDGER 24db; Zoho Z16", ("ND", "ND", "D"))
X(FIN, "Fixed assets and depreciation", "Assets and depreciation booked at month-end.", "C", ["packages/engine/src/ledger/accrual.ts"],
  "LEDGER 24db, 24ad", ("ND", "ND", "D"), "Month-end code exists on the server; assets and depreciation are open there.")
X(FIN, "Budgeting with commitments", "Over-budget alerts by department, project and category.", "C", [], "LEDGER 24db; plan 16 F6", ("ND", "ND", "D"),
  "A cost-against-budget report exists (catalogue 18.03).")
X(FIN, "Purchase orders and three-way match", "Match order, receipt and bill.", "C", ["packages/engine/src/ledger/match.ts"],
  "LEDGER 24db; plan 16 F2; GAP EX-10", None, "Settled: threeWayMatch is exported by the engine, covered in ledger-bill.test.ts and called from the payables bill code; there is no purchase-order screen or route.")
X(FIN, "Ledger run as the books of a small company", "A company without an accountant uses it as its books, with VAT recovery.",
  "C", ["packages/engine/src/ledger"], "LEDGER 24d L1185, 24db; spec finance-bookkeeping slice C2", None)
X(FIN, "Supplier payables extras: foreign currency, credit notes, payment file, reverse charge", "More of the supplier cycle inside the product.",
  "C", ["packages/api/src/payables"], "LEDGER 24ax; 24db", None)

# ---------------------------------------------------------------- reports, UAE and other gaps documented by Bayzat, Keka or Zoho
X(REP, "Link to BI tools", "Reach the data from a BI tool.", "C", [], "LEDGER 24cv standing rule; GAP AN-04", "AN-04")
X(REP, "Statutory report templates", "Labour and social-insurance forms filled from the records.", "C", [], "LEDGER 24cv standing rule; GAP AN-07", "AN-07",
  "When a primary source is obtained; no compliance claim.")
X(PEO, "Employee categories including contingent staff", "Contingent staff as a type.", "C", [], "LEDGER 24cv standing rule; GAP CH-07", "CH-07")
X(DOC, "Missing mandatory documents per employee", "See what is missing for each person.", "C", ["apps/web/src/docs"], "LEDGER 24cv standing rule; GAP DL-02", "DL-02")
X(LEAVE, "Hourly leave and half-day leave requests", "Request part of a day.", "C", ["apps/web/src/hrflags"], "LEDGER 24cv standing rule; GAP LV-05", "LV-05",
  "Half-day classification exists for absences; a leave request by hour does not.")
X(LEAVE, "Two-way calendar sync with Google and Outlook", "Leave appears in the work calendar both ways.", "C", ["packages/api/src/calendar"],
  "LEDGER 24cv standing rule; plan 13 T6; GAP LV-13", "LV-13", "A one-way ICS feed exists (catalogue 5.11).")
X(PAY, "Selective payments (some now, the rest later)", "Pay part of a month's pay and the rest later.", "C", ["apps/web/src/payfx/hold.ts"],
  "LEDGER 24cv standing rule; GAP PR-13", "PR-13", "Salary hold and release exist.")
X(COMM, "Company news, intranet pages and directory", "Company news inside the app.", "C", ["apps/web/src/messages/Announcement.tsx"],
  "LEDGER 24cv standing rule; plan 17 N1; GAP SE-02", "SE-02", "Announcements and the anniversary tile exist.")
X(PLATFORM, "Teams and Slack action cards", "Decisions notified in the client's chat tool.", "C", ["apps/web/src/nav/areas/messages.ts"],
  "LEDGER 24cv standing rule; GAP IA-06", "IA-06", "Settings page only today.")
X(SEC, "Data residency and hosting in the UAE or on the client's server", "State and honour where data lives, including a bank hosting the product itself.",
  "C", ["apps/web/src/setup"], "LEDGER 24bd, 24an; GAP SC-05, SC-06", "SC-05", "Today a stated setting; the demo host is not for client data.")
X(SEC, "In-house security review and bank requirement mapping", "Each bank requirement shown as met, with evidence.", "C", ["docs/ops"],
  "LEDGER 24bd", None, "Run late on the finished build.")

# ---------------------------------------------------------------- platform: built, settled or ruled
X(PLATFORM, "Health and readiness routes", "Know when the server is up and ready.", "H", ["packages/api/src/monitor"], "LEDGER 24al", None,
  "/healthz and /readyz exist with tests (monitor-api.test.ts, start-server.test.ts).")
X(PLATFORM, "Live error monitoring", "Errors reach the team without pay or personal data in the report.",
  "C", ["packages/monitor", "packages/api/src/start-server.ts", "apps/web/src/monitor/init.ts"], "LEDGER 24al, 24cy", None,
  "Settled: the package is built and tested (packages/monitor/tests) and is started by the API server and the web app; the backend (a Sentry-compatible server, GlitchTip preferred in the UAE) and uptime routes are completed at handover (24cy). Nothing is sent to a real server yet.")
X(PLATFORM, "Container deploy kit with backups and a restore test", "Run the server in a container with key management.", "H", ["deploy"], "docs/ops/ops-kit-report.md", None)
X(PLATFORM, "Native iOS and Android apps on the App Store and Google Play", "Install MubinFlow from the stores.", "L", [], "LEDGER 24cz; 24cv seed 1; GAP MB-01",
  ("D", "D", "D"), "Sales wording: coming. No date, no store ratings, never available now.")
X(PLATFORM, "Push notifications and mobile payslips in the app", "Alerts and payslips on the phone.", "L", [], "LEDGER 24cz; GAP MB-02", "MB-02",
  "Needs the native apps; in-app, email and WhatsApp channels exist on the server.")
X(PLATFORM, "Phone device matrix checked by machine", "Proof that the pages work on phones from 2022 on.", "L", ["apps/web/e2e/devices.spec.ts"], "LEDGER 24ct, 24cy", None,
  "Moved to later (24cy); the existing phone checks stay as they are.")
X(PLATFORM, "Independent certification (SOC 2, ISO 27001 and similar)", "Independent proof of the controls.", "T", [], "LEDGER 24da row 40, 24db; GAP SC", ("D", "D", "D"),
  "A programme, not a feature. Wording: 'Independent certification is planned.' Never certified, never compliant.")

# ---------------------------------------------------------------- open questions (owner)
X(SEC, "Staff request to remove their data, against 'data is never deleted'", "Whether a person's privacy removal request can ever be honoured.", "Q", ["apps/web/src/setup/privacy"],
  "LEDGER 24ak, 24as, 24cy (still open); GAP SC-08", None, "Needs the owner's legal ruling. Today records are archived, access requests are answered.")
X(COMM, "In-app video meetings with lobby and recording", "Excluded: each client names its own meeting tool and the app generates the link.", "X", [],
  "LEDGER 24bh (owner direction 29 Nov: no in-app video); plan 14; GAP SE-05", ("U", "U", "D"),
  "Settled: the plan-14 code is on wip-api-plan-14 only, not in this tree. Meeting links from the client's tool are the built replacement (see the meeting-link row).")
X(COMM, "AI meeting assistant (summary, minutes, proposed tasks)", "Minutes and tasks from meetings, with consent and audit.", "Q", [], "LEDGER 24bh; GAP AI-04", None,
  "Ruled as later, optional and extra cost; owner to say whether it sits inside the handover promise.")
X(PLATFORM, "Social media insights (Instagram, X, TikTok, Snapchat)", "Employer-brand numbers beside hiring.", "Q", [], "LEDGER S1 L30-L34; plan 15 I1-I5", None,
  "Settled: plan 15 was never built and nothing is in the code; no ruling after 24bh. Feasibility research only.")
X(PLATFORM, "Website insights (analytics, search console, pixel)", "Tie traffic to applications.", "Q", [], "LEDGER S1 L31; plan 15 I6, I8", None,
  "Settled: not in the code; no ruling.")
X(UAE, "MOHRE portal filing and PRO services", "Flagged under 24cw as probably out of scope: the client's PRO does it.", "Q", ["apps/web/src/pro"],
  "LEDGER 24cw; GAP UC-05, UC-07", "UC-05", "Owner to confirm it is out of scope. The record of PRO work is built (catalogue 19.04).")
X(WPS, "Salary cards and unbanked staff", "Flagged under 24cw as probably out of scope: the bank handles it.", "Q", [], "LEDGER 24cw, 24as; GAP BP-04", "BP-04", "Bayzat and ZenHR document salary cards. Owner to confirm it is out of scope.")
