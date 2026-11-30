"""Build the INTERNAL salesman guide: Salesman-Demo-Guide.md and build/guide.html (then render_guide.cjs makes the PDF).

Run from the repository root:  python3 docs/marketing/internal/build_guide.py
INTERNAL: do not give to the client. Statuses come from docs/marketing/inventory/MASTER-FEATURES.md and LEDGER 24df.
Owner direction: the one standard answer is exactly STD below.
"""
import html
import os

HERE = os.path.dirname(os.path.abspath(__file__))
STD = "This is a demo, not all workflows will run."
BANNER = "INTERNAL: do not give to the client"

# (claim in the client sheets, status, what to click)
CLAIMS = [
    ("Click a figure: its working, rules and source", "YES", "Pay run review or any payslip: click a figure (/#/pay-run/review, My payslip)."),
    ("Anything not calculated is marked Not computed", "YES", "A UAE national's payslip: pension reads Not computed with the reason."),
    ("Hash-chained audit trail; check, edit one entry, check again", "YES", "Reports, Audit trail (/#/reports/audit): Check the chain, edit an entry, check again."),
    ("Nobody signs a pay run twice; preparer cannot sign", "YES", "/#/pay-run/approve as HR, then switch to the GM (Khalid Al Nuaimi) and sign off."),
    ("Run checks hold out people with no valid account; entry fixes", "YES", "/#/pay-run/fix: Enter IBAN for the two people, Save and check; /#/pay-run/check."),
    ("Hide amounts masks screens and PDFs", "YES", "Switch on Hide amounts; open a payslip PDF; sign in as IT, then the auditor."),
    ("IT seat has no pay; time-boxed auditor seat", "YES", "Signed in as menu: IT, then the auditor; Setup, Auditor (/#/setup/auditor)."),
    ("Journal posts once; trial balance; periods and close", "YES", "After sign-off: /#/ledger/journals and /#/ledger/trial; periods."),
    ("WPS salary file generated and checked", "YES", "/#/pay-run/pay: Issue the file; Read the list; Record the result."),
    ("Bank statement import and match", "YES", "/#/pay-run/recon: Load and match."),
    ("Documents expiring; Start renewal; Share with PRO", "YES", "/#/people/papers/expiring."),
    ("PRO request: link to the case, quotation, comments, HR decision, timeline, reminders, case PDF", "YES", "/#/people/papers/pro: open a case, Share with PRO, open the PRO link."),
    ("PRO transaction A to Z: reference, duration, Finance acceptance, payment by transfer or cheque, invoice, close", "PARTLY", "Show steps 1 to 3 only. The screen says Ready to pay and nothing is linked to Finance; do not click through as if it paid."),
    ("Decisions inbox and sign-off chains", "YES", "Home, then Decisions; Setup, Who signs (/#/setup/who-signs)."),
    ("Resignation letter, salary letter, payslips, leave, expenses, rosters, tasks, messages, announcements", "YES", "My area (/#/me/...): Ask, Schedule, Shifts, Tasks; /#/home/messages."),
    ("Attendance by web, phone or kiosk; work-from-home days", "YES", "Clock (/#/me/clock) and Attendance (/#/me/attendance)."),
    ("Reports and dashboards, ask for a report by typing", "YES", "/#/reports, /#/reports/ask, /#/reports/dashboard-hr."),
    ("Emiratisation: what one hire or leaver changes", "YES", "Emiratisation page."),
    ("Sector profiles: bank, insurer, construction", "PARTLY", "Setup, sector profile (listed AT HANDOVER in the master inventory: show lightly)."),
    ("Arabic right to left; Arabic PDFs", "YES", "Press Arabic; download a payslip."),
    ("Open API with keys, scopes, expiry; signed webhooks", "YES", "Setup, API keys and webhooks."),
    ("Supplier payables with bank-change verification", "YES", "Payables, supplier bank change."),
    ("Several finance items: bank feeds, VAT and corporate-tax return preparation, e-invoicing readiness, sales invoicing, inventory, fixed assets, budgeting", "NO", "Show what exists: ledger, payables, bank match. Do not open a page for the others."),
    ("Pay the bank directly over the bank's channel", "PARTLY", "The Demo channel on the pay page shows the idea only; do not call it a bank payment."),
    ("UAE-national pension and DEWS calculated from the rules, with sources", "PARTLY", "Show Not computed on a UAE national's payslip. No figure is shown; DEWS is not in the demo."),
    ("AI assistants", "NO", "The rule-based finder and Ask a report (/#/reports/ask) are not AI assistants."),
    ("Receipt scanning", "PARTLY", "The sample-document reader and text PDFs only."),
    ("Reports sent on a schedule", "NO", "Show the analysis builder and saved views."),
    ("Learning courses and certificates", "PARTLY", "Completion records and short safety trainings only."),
    ("Engagement surveys, recognition, 360, nine-box", "PARTLY", "Weekly pulse and appraisal calibration are shown; 360, nine-box and recognition are not."),
    ("Several entities and currencies; chat across entities", "NO", "One entity, one currency in the demo; show direct messages."),
    ("Named connectors", "PARTLY", "Open API, webhooks and journal export (/#/ledger/export) only."),
    ("Staff schedule meetings; AI meeting assistant", "PARTLY", "Only a meeting link from an absence, if switched on. No scheduler, no minutes."),
    ("Half-day and hourly leave; loan request from the staff page", "NO", "Show leave requests and Loans and advances as they are."),
    ("Work-from-home desktop agent", "NO", "Show attendance and work-from-home days."),
    ("Temp-worker staffing; website and social insights", "NO", "Nothing to click."),
    ("iOS and Android apps on the App Store and Google Play", "NO", "Show the phone layout in a phone browser."),
    ("Single sign-on", "NO", "Show the step-up page (code simulated)."),
]

NEVER = [
    "Never say a not-yet-built thing works in the demo.",
    "Never claim a workflow runs end to end in the demo.",
    "Never say certified, compliant, or accepted by MOHRE, WPS or GPSSA. Independent certification is planned; say it only if asked about certificates.",
    "Never quote a price, and never give a date. Never go beyond the one standard sentence by describing delivery dates.",
    "Never say anything is filed with an authority, or that a VAT return or e-invoice is accepted.",
    "Never say a competitor lacks a feature; say 'not found in the pages we read'.",
    "Never use 'approved' for a pay run; say 'signed off'.",
    "Never offer insurance brokerage, US-style benefits, wellbeing challenges or giving campaigns.",
    "Never give this guide to the client.",
]

GM_ROUTE = [
    ("0:00", "Home as the GM", "What needs me, nothing else. /#/home"),
    ("1:30", "Click a figure", "Open the October review; click a figure; show the rule and source; find a UAE national's pension: Not computed."),
    ("3:30", "HR fixes the two bank details first", "Switch to HR: /#/pay-run/fix, Enter IBAN for both people, Save and check; /#/pay-run/check, Check the pay run."),
    ("5:30", "GM signs off", "Switch to Khalid Al Nuaimi: /#/pay-run/approve. The screen says the preparer cannot sign. Tick the box, Sign off pay run."),
    ("7:00", "The books", "/#/ledger/journals and /#/ledger/trial: the journal posted once."),
    ("8:00", "Trust", "Reports, Audit trail: Check the chain; edit one entry; check again."),
    ("9:00", "Hide the money", "Switch on Hide amounts; open a payslip PDF. Stop at 10:00."),
]
HR_ROUTE = [
    ("0:00", "Home as HR", "Decisions inbox and what is due. /#/home"),
    ("1:30", "Fix the two payment accounts", "/#/pay-run/fix: Enter IBAN, Save and check."),
    ("3:00", "Check before pay", "/#/pay-run/check: Check the pay run; show the reasons and the month's changes."),
    ("4:30", "Papers", "/#/people/papers/expiring: Start renewal; Share with PRO; open a PRO case (steps 1 to 3 only)."),
    ("6:30", "A letter and a request", "My area: resignation or salary letter; show the sign-off chain."),
    ("8:00", "Reports", "/#/reports: the analysis builder and a saved view."),
    ("9:00", "Salary file", "/#/pay-run/pay: show the file and its checks, Read the list. Do not present the Demo channel as a bank payment. Stop at 10:00."),
]


def H(s):
    return html.escape(s, quote=False)


def md():
    o = [f"# Salesman demo guide\n\n**{BANNER}**\n",
         f"Standard answer, always the same, when a client asks to see something that is not in today's demo:\n\n> **{STD}**\n",
         "Say it as it is, then show the nearest solid screen from the table. Do not add anything about delivery or dates.\n",
         "## 1. Claims, demo status and what to click\n",
         "| Claim in the client sheets | In today's demo? | What to click (route) | If the client asks to see it |",
         "|---|---|---|---|"]
    for c, st, clk in CLAIMS:
        o.append(f"| {c} | {st} | {clk} | {'Show it' if st == 'YES' else STD} |")
    o.append("\nStatus source: docs/marketing/inventory/MASTER-FEATURES.md (BUILT-DEMO, BUILT-WIRED = YES; AT HANDOVER or COMMITTED = NO or PARTLY) and LEDGER 24df for the PRO transaction.\n")
    for t, route in (("2. Ten-minute route for the GM", GM_ROUTE), ("3. Ten-minute route for the HR manager", HR_ROUTE)):
        o.append(f"## {t}\n\nOnly what is solid in the demo (the e2e pay-run story).\n")
        o.append("| Time | Step | What to do |\n|---|---|---|")
        for a, b, c in route:
            o.append(f"| {a} | {b} | {c} |")
        o.append("")
    o.append("## 4. Never say\n")
    o += [f"- {n}" for n in NEVER]
    o.append(f"\n**{BANNER}**\n")
    return "\n".join(o)


def table(rows, heads, cls=""):
    th = "".join(f"<th>{H(h)}</th>" for h in heads)
    tr = "".join("<tr>" + "".join(f'<td class="{ "st " + r[1].lower() if (i == 1 and len(r) == 4) else ""}">{H(x)}</td>' for i, x in enumerate(r)) + "</tr>" for r in rows)
    return f'<table class="{cls}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'


def doc():
    rows = [(c, st, clk, "Show it" if st == "YES" else STD) for c, st, clk in CLAIMS]
    half = (len(rows) + 1) // 2
    ban = f'<div class="ban">{BANNER}</div>'

    def pg(body, n):
        return f'<section class="pg">{ban}{body}<div class="ft"><span>{BANNER}. Sample data: Zarqan Demo Bank is fictional.</span><span>Page {n} of 4</span></div></section>'
    p1 = pg(f'<h1>Salesman demo guide</h1><p class="std">Standard answer when a client asks to see something that is not in today\'s demo: <b>{H(STD)}</b></p><p>Say it as it is, then show the nearest solid screen from the table. Say nothing about delivery or dates. Status: YES in the demo, PARTLY, NO.</p><h2>1. Claims and what to click</h2>'
            + table(rows[:half], ["Claim in the client sheets", "In today's demo?", "What to click (route)", "If asked to see it"]), 1)
    p2 = pg('<h2>1. Claims and what to click (continued)</h2>' + table(rows[half:], ["Claim in the client sheets", "In today's demo?", "What to click (route)", "If asked to see it"])
            + '<p class="cap">Source: inventory/MASTER-FEATURES.md and LEDGER 24df.</p>', 2)
    p3 = pg('<h2>2. Ten-minute route for the GM</h2><p>Only what is solid in the demo, from the e2e pay-run story.</p>' + table(GM_ROUTE, ["Time", "Step", "What to do"], "r")
            + '<h2>3. Ten-minute route for the HR manager</h2>' + table(HR_ROUTE, ["Time", "Step", "What to do"], "r"), 3)
    p4 = pg('<h2>4. Never say</h2><ul class="nv">' + "".join(f"<li>{H(n)}</li>" for n in NEVER) + f'</ul><div class="box"><b>If the client asks to see something that is not in the demo, say only:</b><p class="big">{H(STD)}</p></div>', 4)
    css = """:root{--ink:#15140f;--l:#dcd9d0;--g:#66635a}*{box-sizing:border-box}@page{size:A4;margin:0}
body{margin:0;font-family:Inter,system-ui,sans-serif;font-size:11px;line-height:1.35;color:var(--ink);background:#fff}
.pg{width:794px;height:1123px;padding:26px 36px 20px;display:flex;flex-direction:column;overflow:hidden;break-after:page;position:relative}
.ban{background:#15140f;color:#fff;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:12px;padding:5px 10px;margin-bottom:12px}
h1{font-size:26px;margin:0 0 8px}h2{font-size:15px;margin:12px 0 6px}p{margin:0 0 6px}.std{font-size:13px;border:2px solid var(--ink);padding:8px 10px}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.05em;border-bottom:1.5px solid var(--ink);padding:4px 4px}
td{border-bottom:1px solid var(--l);padding:4px;vertical-align:top;font-size:10.5px}td.st{font-weight:700;white-space:nowrap}td.no{text-decoration:underline}
.nv li{margin:0 0 8px;font-size:13px}.box{border:2px solid var(--ink);padding:12px;margin-top:20px}.big{font-size:20px;font-weight:700;margin:8px 0 0}
.cap{color:var(--g);font-size:10px;margin-top:8px}.ft{margin-top:auto;border-top:1px solid var(--l);padding-top:6px;font-size:10px;color:var(--g);display:flex;justify-content:space-between}"""
    return f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Salesman demo guide (INTERNAL)</title><style>{css}</style></head><body>{p1}{p2}{p3}{p4}</body></html>'


os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
open(os.path.join(HERE, "Salesman-Demo-Guide.md"), "w").write(md())
open(os.path.join(HERE, "build", "guide.html"), "w").write(doc())
print("guide built", len(CLAIMS), "claims")
