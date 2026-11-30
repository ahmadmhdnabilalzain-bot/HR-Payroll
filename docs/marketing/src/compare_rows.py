"""Rows for MubinFlow-vs-Bayzat-Keka.pdf: one source of truth for the page, the counts and the evidence map.

Rebuilt 30 Nov 2026 under the owner's rule: only differences. A row stays only if the salesman can name the
specific thing a vendor does not document. Where a vendor documents something nearby, the cell says what
(for example "Native ledger: not documented. Exports journals to Xero."). If both vendors document the same
thing as we do, the row is not here.

Evidence: docs/research/2026-11-30-bayzat-feature-inventory.md, 2026-11-30-keka-feature-inventory.md (sections 1 to 23),
2026-11-30-keka-api-and-reviews.md, the Keka help-centre raw file, and our feature list
(docs/marketing/src/features.txt, docs/verification/2026-11-29-feature-gap-table.md).

Cell = (status, note, [source ids]).  ND: the specific thing is not documented in the public pages we read; the note names what
the vendor does document nearby.  P: the vendor documents a narrow part of it; the note names that part.
A row never carries a vendor cell that documents the same thing in full.

handover=True marks a ledger or build-list item with no screen yet (docs/marketing/src/held-until-built.md). It is printed
as "Available at handover", never as built, shown or in the demonstration, and never leads.
"""

ND, P = "ND", "P"

# ---------------------------------------------------------------- lead rows: ten, shown as cards
# head: eight words or fewer. line: one supporting sentence. feature: full wording for the evidence map.
LEAD = [
    dict(key="why", thing="Figure working", head="Every payslip figure explains itself",
         line="See the rule, inputs and source tier. Exports to PDF.",
         feature="Click any figure on a payslip and see the rule, the inputs and whether the source is official, secondary or a convention, with a PDF export.",
         b=(ND, "Has itemised payslips with attendance.", [1, 3]), k=(ND, "Has payslips and a pay register.", [15, 27]),
         code=["apps/web/src/components/explain"], api=["packages/engine/src/explain"], ev=dict(bz="5.1, 3.14", kk="S11, 23.5", gap="PR-03")),
    dict(key="notcomp", thing="Uncalculated list", head="Payslips list what was not calculated",
         line="Every open item is visible before the bank file goes.",
         feature="Every payslip prints a list of what the engine did not calculate.",
         b=(ND, "Has itemised payslips.", [1, 11]), k=(ND, "Has payslips and payroll history.", [15]),
         code=["apps/web/src/pay"], api=["packages/engine/src/payroll/not-computed.ts"], ev=dict(bz="5.1, 16.11-16.13", kk="S11, S12", gap="PR-03")),
    dict(key="wps", thing="WPS route record", head="WPS route recorded per company",
         line="Required, excluded or not yet confirmed. Due date follows.",
         feature="Each company records its WPS route (required, excluded or not yet confirmed); the salary due date and the late-file alert follow from it.",
         b=(ND, "Has SIF generation, validated before submission.", [1]), k=(ND, "Has SIF generation and WPS salary checks.", [15]),
         code=["apps/web/src/intel/pay/wps"], api=["packages/api/src/tenant/wps-route.ts", "packages/engine/src/deadlines/dates.ts"], ev=dict(bz="5.2", kk="1.1, 1.2", gap="WP-06")),
    dict(key="ledger", thing="Native ledger", head="The ledger is inside the product",
         line="A signed-off pay run posts its journal once.",
         feature="A built-in general ledger: a signed-off pay run posts its journal once, with trial balance, profit and loss, balance sheet and period close.",
         b=(ND, "Exports journals to QuickBooks, Xero, Tally.", [1, 4]), k=(ND, "Syncs payroll with ERPs and accounting.", [15, 17]),
         code=["apps/web/src/ledger/TrialPage.tsx"], api=["packages/api/src/ledger/payroll-events.ts", "packages/api/src/ledger/period-close.ts"], ev=dict(bz="5.10, 19.4", kk="6a", gap="IA-04")),
    dict(key="emi", thing="Hiring-option test", head="Emiratisation hiring options, tested first",
         line="Tests hiring options; a second person signs Nafis changes.",
         feature="Emiratisation: an optimiser that tests hiring options against the dated target, a Nafis enrolment and change list, and a second person's sign-off on a change that moves the count.",
         b=(ND, "Has ratio monitoring (its blog).", [10]), k=(ND, "Has live ratios to MOHRE.", [14]),
         code=["apps/web/src/emirati/NafisPage.tsx", "apps/web/src/intel/workforce/Emiratisation.tsx"], api=["packages/engine/src/emiratisation", "packages/api/src/emiratisation"], ev=dict(bz="5.17", kk="1.6", gap="UC-01")),
    dict(key="cfg", thing="Sector setups", head="One product, set up per client sector",
         line="Bank, insurer and construction setups; changes preview first.",
         feature="Sector configurations (bank, insurer, contractor) switch modules, wording and rule values per client; every rule value shows its source and status, and a change is previewed before it applies.",
         b=(ND, "Has custom roles and approval flows.", [6, 11]), k=(ND, "Has plain-language policy set-up.", [25]),
         code=["apps/web/src/tenant", "apps/web/src/setup/rule-change", "apps/web/src/setup/rules"], api=["packages/tenant/src/tenants.ts", "packages/api/src/tenant/pack-apply.ts"], ev=dict(bz="Section 9", kk="Section 18", gap="AD-05")),
    dict(key="privacy", thing="Data register", head="Personal-data requests from one register",
         line="A register of data held, requests, decisions, retention.",
         feature="Register of personal data held, requests from individuals with decisions, and a retention run.",
         b=(ND, "Has encryption and role-based access.", [6]), k=(ND, "Has a GDPR badge.", [14]),
         code=["apps/web/src/setup/privacy"], api=[], ev=dict(bz="Section 13", kk="Section 17", gap="DL-09")),
      dict(key="vat", thing="VAT checks", head="VAT checks on every expense claim",
         line="Rejects VAT above the amount, VAT with no tax number, duplicates.",
         feature="Expense claims carry VAT and the supplier's tax registration number; the server rejects VAT above the amount, VAT with no registration number, duplicates and claims in a frozen period.",
         b=(ND, "Has expense claims with receipt OCR.", [4]), k=(ND, "Has expense policies and category locks.", [16]),
         code=["apps/web/src/pay/Expenses.tsx"], api=["packages/api/src/expenses/check.ts"], ev=dict(bz="7.1, 7.2", kk="Section 7 (VAT not found)", gap="EX-01")),
    dict(key="remedy", thing="Remedy log", head="Show how a mistake was fixed",
         line="Each fix is logged; an inspection pack bundles the papers.",
         feature="Error remedy log and an inspection pack: how a mistake was fixed, and a bundle an inspector can read.",
         b=(ND, "Has audit trails.", [1, 6]), k=(ND, "Has audit-ready records.", [14, 15]),
         code=["apps/web/src/reports/inspection"], api=[], ev=dict(bz="13.7", kk="S12", gap="AN-09")),
    dict(key="lcode", thing="Check code", head="Anyone can check a letter is genuine",
         line="Enter the letter's code on a check page to confirm it.",
         feature="Each letter carries a code; anyone can enter it on a check page to confirm the letter was issued.",
         b=(ND, "Has letters with digital signing.", [2]), k=(ND, "Has offer and relieving letters.", [19]),
         code=["apps/web/src/people/verify/Check.tsx", "apps/web/src/people/verify/Codes.tsx"], api=["packages/api/src/letters"], ev=dict(bz="1.16, 1.17", kk="Section 2", gap="DL-07")),
]

# ---------------------------------------------------------------- table rows, grouped
# name: bold label. why: one short line. handover: ledger or build-list item with no screen yet.
TABLE = [
 ("Pay run and money", [
  dict(key="fines", thing="Fines list", name="Traffic fines list", why="Charged to the employee or absorbed by the company; the choice feeds payroll.",
       feature="Traffic fines wait in a list to be charged to the employee or absorbed by the company, and the choice feeds payroll.",
       b=(ND, "Has vehicles as company assets.", [2]), k=(ND, "Has mileage claims.", [17]),
       code=["apps/web/src/pay/Fines.tsx", "apps/web/src/fleet/FineActions.tsx"], api=[], ev=dict(bz="5.6", kk="S11", gap="AS-03")),
  dict(key="supp", thing="Bank-change check", name="Supplier bank-change check", why="Supplier bills with bank-change verification and a statement check.",
       feature="Supplier bills with bank-change verification and a statement check.",
       b=(ND, "Has supplier invoices with approval flows.", [4]), k=(ND, "No accounts payable documented.", [17, 15]),
       code=["apps/web/src/payables/BankCheck.tsx"], api=["packages/api/src/payables"], ev=dict(bz="7.6, 7.7", kk="Section 7", gap="EX-08")),
  dict(key="close", thing="Period lock", name="Month-end close with period lock", why="A close checklist with sign-off; closed periods are locked.",
       feature="Month-end close checklist with a period-close sign-off, and a ledger rule that locks closed periods.",
       b=(ND, "Closes payroll only.", [11]), k=(ND, "No close documented.", [15]),
       code=["apps/web/src/ledger"], api=["packages/api/src/ledger/period-close.ts", "packages/api/src/ledger/close-gate.ts"], ev=dict(bz="16.13", kk="Section 6", gap="IA-04")),
  dict(key="history", thing="History import", name="Prior-payroll import", why="Earlier months and opening balances load before the first run.", handover=True, hsrc="build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table CH-04",
       feature="Import that loads data, with rollback and opening balances from a previous payroll (build list).",
       b=(ND, "Has bulk employee upload.", [11]), k=(ND, "Has past leave-balance import.", [26]),
       code=[], api=[], ev=dict(bz="16.10", kk="23.9", gap="CH-04")),
  dict(key="basis", thing="Deduction basis", name="Basis recorded on each deduction", why="Each deduction carries the basis it was applied under.", handover=True, hsrc="build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table PR-26",
       feature="Recording the basis for each deduction when it is applied (build list).",
       b=(ND, "Has payroll deductions.", [1]), k=(ND, "Has deductions in pay structures.", [15]),
       code=[], api=[], ev=dict(bz="5.1", kk="6a", gap="PR-26")),
 ]),
 ("Control and sign-off", [
  dict(key="settle", thing="Leaver sign-off", name="Settlement signed in the app", why="The leaver signs with a typed name; cancellation stays locked until then.",
       feature="A settlement document is issued from the computed settlement; the leaver reads it in the app and signs with a typed name, and the cancellation step stays locked until it is signed.",
       b=(ND, "Has a final-settlement report.", [1]), k=(ND, "Has full and final settlement with gratuity.", [15]),
       code=["apps/web/src/exitdocs/SignBox.tsx", "apps/web/src/exitdocs/MyDoc.tsx"], api=["packages/api/src/exits/settlement.ts"], ev=dict(bz="2.11", kk="1.3, 1.4", gap="GS-03")),
  dict(key="declog", thing="Decision report", name="Decision speed and routing report", why="How each decision was made, how fast, and by which route.",
       feature="Decision log showing how each decision was made, how quickly, and the routing used.",
       b=(ND, "Has workflow event logs.", [7]), k=(ND, "Has approval levels and a unified approvals inbox.", [19, 26]),
       code=["apps/web/src/intel/governance/LatencyPage.tsx", "apps/web/src/intel/governance/RoutingPage.tsx"], api=[], ev=dict(bz="9.2", kk="Section 12", gap="AN-09")),
  dict(key="warn", thing="Warnings from attendance", name="Warnings suggested from attendance", why="Rules suggest a written caution from late arrival, absence or short hours; HR decides.",
       feature="Rules suggest a written caution or warning from late arrival, unjustified absence or short hours; HR decides each case, the person writes a statement, and every rule starts switched off.",
       b=(ND, "Names a Violation Management app (no detail) and has attendance penalties.", [7, 3]), k=(ND, "Has penalisation policies that deduct pay.", [26]),
       code=["apps/web/src/warnings"], api=[], ev=dict(bz="4.7, 4.13, 11.7", kk="Section 5, 23.3", gap="TA-17")),
  dict(key="suspend", thing="Suspension state", name="Suspension as a recorded state", why="The record shows a suspension with its dates and reason.", handover=True, hsrc="build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table CH-08",
       feature="Suspension as a lifecycle state (build list).",
       b=(ND, "", [2]), k=(ND, "", [19]),
       code=[], api=[], ev=dict(bz="Section 2", kk="Section 3", gap="CH-08")),
 ]),
 ("Documents and PRO", [
  dict(key="courier", thing="Courier tracking", name="Courier tracking for paper letters", why="",
       feature="Paper letters sent by courier are tracked.",
       b=(ND, "Has letter requests with digital signing.", [2]), k=(ND, "Has document generation.", [19]),
       code=["apps/web/src/desk/courier"], api=[], ev=dict(bz="1.16", kk="Section 12", gap="none")),
  dict(key="pro", thing="PRO case tracking", name="PRO cases and government letters", why="Cases, quotes, sharing with the PRO, and a register of government letters.",
       feature="PRO cases, quotes and sharing with the PRO, and a register of government letters and the papers a PRO handles.",
       b=(ND, "Offers PRO as a service and names a Visa Application Tracker app (no detail).", [11, 7]), k=(ND, "Tracks visa and Emirates ID expiry.", [14]),
       code=["apps/web/src/pro"], api=[], ev=dict(bz="16.8", kk="1.7", gap="UC-07")),
 ]),
 ("People, structure and sites", [
  dict(key="asof", thing="Date view", name="Company as it stood on a date", why="",
       feature="Company by date: the organisation as it stood on a date you choose.",
       b=(ND, "Has an org chart.", [2]), k=(ND, "Has an org chart and an employee timeline.", [19]),
       code=["apps/web/src/desk/asof"], api=[], ev=dict(bz="1.11", kk="Section 2", gap="CH-13")),
  dict(key="bus", thing="Bus-factor view", name="Bus-factor and role-creep view", why="Flags work only one person knows, and roles that outgrew their scope.",
       feature="Bus-factor view flags work where only one person holds the knowledge, and role-review prompts flag a role that has outgrown its scope.",
       b=(ND, "Has AI reporting.", [8]), k=(ND, "Has HR analytics.", [17]),
       code=["apps/web/src/intel/ops/BusFactorPage.tsx", "apps/web/src/intel/ops/CreepPage.tsx"], api=[], ev=dict(bz="Section 10", kk="Section 14", gap="CH-17")),
  dict(key="house", thing="Housing records", name="Staff accommodation", why="Housing and beds, kept with the people records.",
       feature="Staff accommodation: housing and beds, kept with the people records.",
       b=(ND, "Tracks company assets.", [2]), k=(ND, "", [14]),
       code=["apps/web/src/intel/ops/HousingPage.tsx"], api=[], ev=dict(bz="1.10", kk="Section 2", gap="BN-06")),
  dict(key="cars", thing="Car and fuel-card records", name="Company cars and fuel cards", why="Cars with charges and reminders, and fuel-card fills.",
       feature="Company cars with their charges and reminders, and fuel-card fills.",
       b=(ND, "Has vehicles as company assets.", [2]), k=(ND, "Has mileage claims.", [17]),
       code=["apps/web/src/fleet", "apps/web/src/desk/fuel"], api=[], ev=dict(bz="1.10", kk="Section 7", gap="AS-03")),
  dict(key="safety", thing="Incident records", name="Safety incidents recorded with reports", why="",
       feature="Safety incidents are recorded with reports, next to the people records.",
       b=(ND, "", [2]), k=(ND, "", [14, 19]),
       code=["apps/web/src/desk/safety", "apps/web/src/intel/ops/PpePage.tsx"], api=[], ev=dict(bz="1.2", kk="Section 2", gap="UC-11")),
  dict(key="contr", thing="Contractor signals", name="Contractor-as-employee signals", why="",
       feature="Contractor signals flag signs that a contractor may be working like an employee.",
       b=(ND, "", [2]), k=(ND, "", [19]),
       code=["apps/web/src/intel/ops/ContractorsPage.tsx"], api=[], ev=dict(bz="Section 1", kk="Section 2", gap="PR-31")),
  dict(key="sectors", thing="Sector profiles", hsrc="LEDGER 24w", name="Hospitality and logistics sector setups", why="Seed profiles next to the bank, insurer and construction setups.", handover=True,
       feature="Hospitality and logistics seed profiles (LEDGER 24w: deferred, not built).",
       b=(ND, "Has custom roles and approval flows.", [6, 11]), k=(ND, "Has plain-language policy set-up.", [25]),
       code=[], api=[], ev=dict(bz="Section 9", kk="Section 18", gap="AD-05")),
 ]),
 ("UAE rules and Arabic", [
  dict(key="law", thing="Law what-if and watch", name="Labour-law what-if and policy watch", why="Test a rule change on a copy; see where a law change touches company policy text.",
       feature="Labour-law what-if on a copy, and a law watch that tracks changes against the company's own policy text.",
       b=(ND, "States alignment with UAE and KSA labour law.", [3, 10]), k=(ND, "States statutory rules updated automatically.", [15]),
       code=["apps/web/src/intel/governance/LawPage.tsx", "apps/web/src/intel/workforce/WhatIf.tsx"], api=[], ev=dict(bz="3.4, 19.9", kk="6a", gap="UC-08")),
  dict(key="arpdf", thing="Arabic reports", name="Arabic reports and figure explanations", why="Reports and the working behind each figure as right-to-left PDFs. Arabic wording awaits native review.",
       feature="Reports and the explanation of each figure can be drawn as right-to-left Arabic PDFs (our Arabic wording awaits native review).",
       b=(P, "Documents Arabic payslips and an Arabic leave-salary PDF.", [1, 9]), k=(ND, "Arabic output is not documented on its UAE or mobile pages. G2 lists Arabic as supported; the Android app lists none.", [14, 22, 28]),
       code=["apps/web/src/pdf/make.ts", "apps/web/src/pdf/engine/mode.ts"], api=[], ev=dict(bz="5.11, 11.3, 14.2", kk="23.6", gap="AR-02")),
 ]),
]

# ---------------------------------------------------------------- where they are ahead (honest)
# One named feature per row; a module counts as one row only when it is one module (for example engagement).
def B(what, who, src, ours, say):
    return dict(what=what, who=who, src=src, ours=ours, say=say)


BEHIND = [
    B("Native mobile apps", "Bayzat on iOS and Android. Keka on Android; its app lists no Arabic.", [13, 22],
      "Phone layouts in the browser; no native app in the product today.", "Show the phone layout on the client's phone."),
    B("Paying the bank directly", "Bayzat: exchange-house and bank routes (its blog names Lulu). Keka: SIF file only.", [1, 7, 15],
      "Files are made and checked; a person records the bank's reply; demo channel only.", "We produce and check the file. We do not pay."),
    B("Applicant tracking depth", "Both: AI CV ranking, video interviews, job boards, career pages.", [9, 18],
      "Requisitions, pipeline, scorecards, offers; no board posting or CV parsing.", "Hiring through to the offer is covered."),
    B("Learning courses", "Bayzat LMS app. Keka Learn (add-on).", [9, 19],
      "Completion records and short safety trainings; no course library.", "Use the client's own LMS."),
    B("Engagement surveys and recognition", "Bayzat survey builder. Keka pulse surveys and rewards (add-on).", [9, 19],
      "Weekly pulse and closed results; no builder, no recognition wall.", "Show the weekly pulse."),
    B("360 feedback and nine-box", "Both document 360 reviews and calibration. Keka adds a nine-box grid.", [9, 19],
      "Appraisal cycles, calibration, goals and OKRs; no 360 or nine-box.", "Show calibration and goals."),
    B("Project billing", "Bayzat timesheet billing app. Keka project operations, Pro tier.", [9, 20],
      "Not in the product today.", "We stay with HR, payroll and the accounts that follow."),
    B("Insurance, cards and global accounts", "Bayzat: health and motor insurance, Mastercard cards, JP Morgan accounts.", [4, 5],
      "Insurance cover and cards are recorded; nothing is brokered or issued.", "Insurance is the broker's job; cards are a bank product."),
    B("Integrations count and API", "Bayzat 80+ named. Keka 100+, plus an API add-on (98 requests, no webhooks found).", [7, 21, 27],
      "Open API with keys and webhooks; no named connectors.", "Accounting is inside the product, so it needs no connector."),
    B("Biometric devices and face check-in", "Bayzat: devices and face recognition with liveness. Keka: 120+ devices, offline kiosks.", [3, 14],
      "Settings for the company's own devices; check-in on web, phone or kiosk; no device code.", "Ask which device the client uses."),
    B("Payroll for several entities", "Keka: a payroll per trade licence. Bayzat: multiple entities on its payroll page.", [1, 14, 15],
      "One legal entity per account.", "Ask how many licences the client holds."),
    B("Payroll in several currencies", "Bayzat: 130+ currencies.", [1],
      "One currency per account.", "Ask whether the client pays in more than one."),
    B("UAE-national pension", "Keka: GPSSA employee and employer contributions.", [15],
      "Shown as Not computed, on the screen and in the payslip's not-computed list.", "The payslip lists pension as Not computed. Quote no figure."),
    B("DEWS for DIFC", "Keka: help article on DEWS contributions. Bayzat: its blog.", [26, 10],
      "Not in the product today.", "Ask whether the client is in DIFC."),
    B("Annual-leave advance", "Keka: GCC help article. Bayzat: leave-salary policy and report.", [26, 11],
      "Not in the product today.", "Leave pay is part of the settlement at exit."),
    B("Duty resumption after long leave", "Keka: GCC help article.", [26],
      "Not in the product today.", "Ask how the client records a return to work."),
    B("Air tickets", "Bayzat: requests and policies. Keka: entitlements, multi-year claims, bookings.", [1, 11, 15, 26],
      "The entitlement is flagged at exit; no claim flow in the product today.", "The entitlement shows at exit."),
    B("Pay penalty for early leaving", "Keka: early-leaving penalisation and penalisation policies. Bayzat: attendance penalties.", [26, 3],
      "A short day is flagged to HR with no pay effect.", "The company decides the pay effect."),
    B("Pay benchmarks", "Keka: pay bands, benchmarks and pay-gap checks; the client imports its own survey data.", [17],
      "A slider for a pay change; drafts for share plans and bonus pools; no market data.", "Bring the client's own benchmark file."),
    B("Workflow builder", "Bayzat Studio workflows.", [7],
      "Configurable sign-off levels; no free-form builder.", "Show the sign-off levels."),
    B("AI assistants", "Bayzat assistants. Keka Copilot and an MCP server.", [8, 19],
      "Rule-based finders; no AI model.", "Our finders are rule-based and say so."),
    B("Receipt scanning", "Both scan receipts.", [4, 17],
      "Reads text already in a PDF; no image scanning.", "Show the PDF reader."),
    B("Scheduled reports", "Bayzat delivers scheduled reports. Keka says reports land in the inbox.", [11, 19],
      "Analysis builder and saved views; no scheduling.", "Run the report in the meeting."),
]

# ---------------------------------------------------------------- "when the client says..."  ([[n]] = source id, renumbered at build)
SAYS = [
    ("They are certified (ISO 27001, SOC 2).", "Bayzat states both [[6]]. Keka's security page names its hosts' certificates [[14]]. We have no independent attestation yet; offer the controls walk-through."),
    ("What does it cost against them?", "This sheet does not compare prices."),
    ("They have more integrations and AI.", "They list more. Our books are inside the product, so accounting needs no connector, and every AI-style feature of ours is rule-based and says so."),
]

# ---------------------------------------------------------------- rows considered and dropped (private; evidence map only)
DROPPED = [
    ("Step-up check before a full bank account number shows", "Bayzat documents MFA and re-authentication; Keka documents two-factor sign-in (help article 39946899604497)."),
    ("Sign-off chain where nobody signs twice; correction after sign-off", "Both document approval flows (Bayzat payroll approval flow, Keka maker-checker); corrections exist in both."),
    ("Audit trail with a tamper check", "Both state audit trails; dropped under the depth rule (tamper check is not a separate documented thing in either)."),
    ("One switch that hides pay; time-boxed auditor seat; Emirates ID masking", "Both document role-based access and custom roles; dropped under the depth rule."),
    ("Arabic interface; Arabic payslips", "Bayzat documents an Arabic interface and Arabic payslips; our Arabic wording awaits native review. Only Arabic reports and figure explanations remain, low in the table."),
    ("Compensation planning; career lattice; pay-parity report", "Keka documents compensation planning, career paths and pay-gap checks."),
    ("Cut-off day; non-payroll payouts; supplier invoices (as a whole)", "Bayzat custom payroll cycles, Keka payroll groups and Bayzat accounts payable are nearby in kind; evidence for a clean difference is thin."),
    ("Settlement by exit route; days of notice served; gratuity liability", "Keka documents gratuity, 365-day and 5/6-day-week gratuity and tracked liability; Bayzat documents notice-period enforcement and gratuity edge cases."),
    ("Leaver knowledge capture; concerns line", "Bayzat documents exit surveys; both document ticketing and helpdesk."),
    ("Sign-off levels; decisions by phone; overtime approval chain; expense approval chains", "Both document approval workflows; Bayzat a WhatsApp connector; Keka an overtime approval chain and category approval chains."),
    ("No-show flag; short-day flag; red flag for no payment account", "Keka documents early-leaving penalisation, regularisation and WPS salary checks; Bayzat documents attendance rules and pre-submission file validation."),
    ("Journal export with the client's own account codes", "Both export journals; folded into the ledger lead."),
    ("Bank statement matching", "Keka documents reconciliation reports and the gap table lists Keka (BP-05)."),
    ("Structure sandbox", "Gap table CH-15 lists Keka for an org restructure sandbox."),
    ("Licence register for regulated roles", "Gap table LD-02 lists Keka for compliance training with certificate expiry."),
    ("Owner brief and board report; requisition templates; live liability figures", "Both document AI reporting, requisitions with approvals, and (Keka) gratuity liability."),
    ("Work-from-home evidence by a desktop agent", "Keka documents remote clock-in with selfie and location and geo-location alerts; Bayzat states remote, field and hybrid support (inventory 4.11) and GPS check-in; evidence of remote work matches in kind."),
]

# gap-table rows that list a vendor while our cell says Not documented: why the cell stands
GAP_ALLOW = {
    ("wps", "Bayzat"): "WP-06 lists Bayzat from the owner-supplied secondary catalogue only; the Bayzat inventory (5.2) shows SIF generation and validation, no recorded route.",
    ("emi", "Keka"): "UC-01 is ratio reports, which Keka documents and the cell names; the row is the hiring-option optimiser and the Nafis list.",
    ("vat", "Bayzat"): "EX-01 is expense claims in general; the row is VAT and tax-number checks, which Bayzat does not document (inventory 7.1, 7.2).",
    ("vat", "Keka"): "EX-01 is expense claims in general; the row is VAT and tax-number checks (Keka inventory section 7: VAT not found).",
    ("supp", "Bayzat"): "EX-08 is accounts payable and supplier payments, which Bayzat documents and the cell names; the row is the bank-change verification and statement check ('ours is ahead on controls').",
    ("pro", "Bayzat"): "UC-07 is Bayzat's PRO services offering, which the cell names; the row is case tracking and a letter register inside the product.",
    ("law", "Bayzat"): "UC-08 is notice-period enforcement and labour-law updates, which Bayzat states and the cell names; the row is the what-if on a copy and the policy-text watch.",
}

# ---------------------------------------------------------------- numbered sources (retrieved 30 Nov 2026 unless stated)
SOURCES = [
 (1, "Bayzat: payroll, payroll-processing, accounting-integration"),
 (2, "Bayzat: hr-software, employee-records, onboarding, letters"),
 (3, "Bayzat: time-off, attendance, shift-scheduler, timesheets"),
 (4, "Bayzat: finance, accounts-payable, work-expenses, cards"),
 (5, "Bayzat: health-insurance, employee-benefits, car-insurance"),
 (6, "Bayzat: security, ar/ksa"),
 (7, "Bayzat: bayzat-studio, workflows, integrations, apps"),
 (8, "Bayzat: ai-reporting, ai-assistant"),
 (9, "Bayzat: applicant-tracking, performance, survey, app pages"),
 (10, "Bayzat blog, payroll software article, 25 May 2026"),
 (11, "Bayzat help centre, releases 2024 and 2025"),
 (13, "Bayzat app listings, App Store and Google Play"),
 (14, "Keka: keka.com/ae, ae/security"),
 (15, "Keka: ae/payroll-software, payroll-compliance, payroll-analytics"),
 (16, "Keka: ae/time-and-attendance, leave-management-system"),
 (17, "Keka: ae/expense, compensation-planning, hr-analytics"),
 (18, "Keka: ae/applicant-tracking, hiring, onboarding"),
 (19, "Keka: keka-ai, hris, hr-software, helpdesk, performance, learning"),
 (20, "Keka: payroll-software (India page), us/pricing (plan names)"),
 (21, "Keka: marketplace, developers.keka.com"),
 (22, "Keka Android app listing, Google Play"),
 (25, "Keka home page, keka.com"),
 (26, "Keka help centre: 98 article titles, bodies not read"),
 (27, "Keka API reference, apidocs.keka.com (98 requests)"),
 (28, "G2 listing for Keka (language support) and review sites"),
]
