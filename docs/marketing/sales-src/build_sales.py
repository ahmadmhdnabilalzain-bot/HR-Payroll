"""Build the three sales sheets (HTML) into sales-src/build/.

Run from the repository root:  python3 docs/marketing/sales-src/build_sales.py
Then:  bash docs/marketing/sales-src/make.sh   (renders the PDFs and checks the pages)

Every claim here is taken from docs/marketing/src/evidence-map.md, screen-verification.md and
features-src/manifest.txt. Vendor cells reuse compare_rows.py (status and printed source numbers).
"""
import html
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "src"))
sys.dont_write_bytecode = True
import compare_rows as R  # noqa: E402
sys.path.insert(0, HERE)
import tech_pages as TP  # noqa: E402

OUT = os.path.join(HERE, "build")
os.makedirs(OUT, exist_ok=True)
SRC = {old: i + 1 for i, (old, _) in enumerate(R.SOURCES)}
SRC_TEXT = {SRC[o]: t for o, t in R.SOURCES}
CELLS = {r["key"]: r for r in R.LEAD + R.TABLE}
DATE = "30 November 2026"
BANNED = [r"\bapprov(?:ed|es|e)\b", r"complian", r"certified", r"\bkeka\b.*\bdoes not\b", r"\bprice\b"]


def H(s):
    return html.escape(s, quote=False)


def page(title, body):
    return (f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{H(title)}</title>'
            f'<link rel="stylesheet" href="../sales.css"></head><body>{body}</body></html>')


def top(label):
    return f'<div class="top"><img src="../wordmark-ink.svg" alt="MubinFlow"><span>{H(label)}</span></div>'


def foot(left, right):
    return f'<div class="foot"><span>{H(left)}</span><span>{H(right)}</span></div>'


import json  # noqa: E402
_C = json.load(open(os.path.join(HERE, "counts.json")))
API_N, WEB_N = _C["api"], _C["web"]
TP.set_counts(API_N, WEB_N)
TESTS_TOTAL = TP.total()

NOTE = ("MubinFlow as delivered. Scope and delivery are set in the agreement. "
        "Sample data: Zarqan Demo Bank is fictional.")

# ------------------------------------------------------------------ Why MubinFlow (2 pages)
PAINS = [
    ("Pay errors surface after the file has gone.",
     "Problems stop the file, not follow it.",
     "Anyone with no valid payment account is held out of the file, with the reason. Each person's net pay "
     "change since last month is listed. Entry fixes propose a corrected IBAN, name or date.",
     "Run checks · file check before pay · WPS route per company · net pay change breakdown. Proof: step 2"),
    ("The auditor asks: prove it.",
     "Hand over a test, not a promise.",
     "Check the audit trail and see whether any entry was changed. Give the auditor a read-only seat that "
     "ends on a date.",
     "Hash-chained audit trail with a verify check · time-boxed auditor seat. Proof: step 5"),
    ("The GM signs a number he cannot trace.",
     "Sign knowing what is in it.",
     "Click a figure for its working, rules and source. What the engine did not calculate, such as a UAE "
     "national's pension, is marked Not computed. Whoever prepared a run cannot sign it.",
     "Figure explanations · Not-computed marks · nobody signs twice. Proof: steps 1 and 3"),
    ("Visas and papers lapse unnoticed.",
     "Renewals in a list, with the next step beside each.",
     "Visas, labour cards, Emirates IDs, passports and licences that have ended or end within 90 days are "
     "listed, expired first. Each row offers Start renewal and Share with PRO.",
     "Documents expiring · visas and residence papers · PRO cases"),
    ("HR chases by email and phone.",
     "One inbox, with the route set.",
     "Requests and decisions land in one inbox. Each kind of letter follows the signing chain set for it, "
     "and the record shows who signed and when. Each inbox item opens the record, or the nearest page, that the person's role may open.",
     "Decisions inbox routed by role · sign-off chains · letters with fixed signing rules"),
]


def why():
    rows = "".join(
        f'<div class="pr"><div class="pain">{H(p)}</div><div class="out"><h3>{H(o)}</h3><p>{H(d)}</p></div>'
        f'<div class="how">{H(m)}</div></div>' for p, o, d, m in PAINS)
    p1 = f'''<section class="page" id="p1">{top("Why MubinFlow")}
<p class="kick">Payroll and HR for UAE mainland banks and mid-size companies</p>
<h1>Payroll you can prove.</h1>
<p class="sub"><b>Figures explained.</b> Actions recorded. Nobody signs blind.</p>
<p class="lead">For HR, finance, the GM, IT and the auditor: five problems you know, and what MubinFlow does about each.
Everything here is part of the product as delivered.</p>
<div class="pains"><div class="ph hd"><span>The usual way</span><span>With MubinFlow</span><span>Where to find it</span></div>{rows}</div>
<div class="also">
<div><h3>The books are inside</h3><p>A signed-off pay run posts its journal once to the ledger. Journals, trial balance, periods and close are in the product.</p></div>
<div><h3>One switch hides pay</h3><p>Hide amounts masks money on screens and PDFs and holds it out of exports. The IT seat has no page that shows pay.</p></div>
<div><h3>Made to be audited</h3><p>The sign-off rule is enforced on the server, and every action is a hash-chained entry. {TESTS_TOTAL} passing tests; see the Technical Brief.</p></div>
</div>
{foot(NOTE, "Page 1 of 2")}</section>'''
    steps = [
        ("3", "Click a figure", "Open a settlement or payslip and click a worked-out figure. Then find a UAE national's pension.",
         "Rule, inputs, source status. Pension reads Not computed, with the reason.", "Nothing is hidden or guessed."),
        ("3", "Review the month", "Open the October review as HR and fix the two payment accounts.",
         "People with no valid account are held out of the file until fixed; a reason for each change since September.", "Errors stop before the file."),
        ("4", "Sign off as the GM", "Switch to the GM, tick the review box and sign off.",
         "The screen says the preparer cannot sign; the chain shows who prepared, checked and is waiting.", "Nobody signs twice."),
        ("3", "Open the ledger", "Open the journals and trial balance right after the sign-off.",
         "The run's journal posted once, debits equal to credits, and periods and close.", "The books are inside."),
        ("3", "Test the audit trail", "Check the chain, edit one entry, check again.",
         "Every entry fits; after the edit, the break is named by entry number.", "Changes are detectable."),
        ("4", "Hide the money", "Switch on Hide amounts; open a payslip PDF; sign in as IT, then the auditor.",
         "Amounts masked. IT is turned away from pay pages. The auditor seat reads the trail and changes nothing.", "Pay stays private."),
    ]
    srows = "".join(
        f'<div class="st"><div class="n">{i}</div><div><h3>{H(t)} <span class="g">· {m} min</span></h3><p>{H(do)}</p>'
        f'<p class="g">See: {H(see)}</p></div><div class="proves"><span class="hd">Proves</span>{H(pr)}</div></div>'
        for i, (m, t, do, see, pr) in enumerate(steps, 1))
    p2 = f'''<section class="page" id="p2">{top("Why MubinFlow")}
<p class="kick">Ask for this at the first meeting</p>
<h1 class="m">Your 20-minute proof.</h1>
<p class="lead">Six steps on sample data, one claim each. If one fails, you have learned something.</p>
<div class="steps">{srows}</div>
<div class="two">
<div><p class="hd">Who it is for</p><ul>
<li><b>HR manager.</b> Pay run, letters and exits, no chasing.</li>
<li><b>Finance head.</b> Ledger, reconciliation, a second-signed close.</li>
<li><b>General manager.</b> A sign-off screen that shows what is signed.</li>
<li><b>IT manager.</b> Seats and access review; no pay on IT screens. Test list: Technical Brief.</li>
<li><b>Auditor.</b> A read-only seat and the working behind each figure.</li></ul></div>
<div><p class="hd">Set up for your sector</p><ul>
<li><b>Three profiles:</b> bank, insurer, construction.</li>
<li><b>Each sets</b> modules, wording and rule values offered.</li>
<li><b>Construction</b> adds site crews, trades and crew papers.</li>
<li><b>Insurer</b> adds regulated roles and commission pages.</li>
<li><b>You confirm</b> each rule value; changes preview first.</li></ul></div>
</div>
<div class="contact"><div><h2>Book the 20 minutes</h2><p class="g" style="margin:0">Tell us the date and who should be in the room.</p></div>
<div class="f"><div><b>Contact</b>Name</div><div><b>Phone</b>+971 ·· ··· ····</div><div><b>Email</b>name@company.ae</div></div></div>
{foot(NOTE, "Page 2 of 2")}</section>'''
    return page("MubinFlow: why MubinFlow", p1 + p2)


# ------------------------------------------------------------------ Comparison (2 pages)
MARK = {"M": ("b", "in MubinFlow"), "D": ("h", "documented by the vendor"), "N": ("n", "not documented in the pages we read")}


def vcell(key, who):
    if key in CUSTOM:
        st, old = CUSTOM[key][0 if who == "b" else 1]
        return st, sorted(SRC[x] for x in old)
    r = CELLS[key]
    st, _, srcs = r["b" if who == "b" else "k"]
    return st, sorted(SRC[x] for x in srcs)


ROWS = [  # (group or None, key for cells, label, override status per vendor)
    ("Technical depth: what an IT manager and an auditor can test", None, None, None),
    (None, "why", "Explain every figure; rule values show source and status", None),
    (None, "notcomp", "A payslip marks what the engine did not calculate", None),
    (None, "audit", "Tamper-evident audit trail with a verify check", None),
    (None, "nosigner", "Nobody signs a pay run twice, enforced on the server", None),
    (None, "seats", "Duties kept apart: pairs one person may not hold", None),
    (None, "ledger", "In-product ledger: journal posts once, trial balance", None),
    (None, "close", "Close signed by a second person; closed month locked", None),
    (None, "hide", "One switch masks pay on screens, PDFs, exports", None),
    (None, "auditor", "Time-boxed read-only auditor seat", None),
    (None, "api", "Open API with keys, scopes and expiry", None),
    (None, "arpdf", "Arabic right-to-left report and payslip PDFs", None),
    ("Where we are level", None, None, None),
    (None, "wps", "WPS salary file generated and checked", ("D", "D")),
]

# Cells not in compare_rows.py: (Bayzat, Keka), each (status, old source ids). Sources are the evidence sheet's.
CUSTOM = {
    "api": (("N", [7]), ("D", [21, 27])),
    "hooks": (("N", [7]), ("N", [27])),
    "leak": (("N", [6, 11]), ("N", [14, 19])),
}


def mark(st, srcs):
    cls = {"M": "b", "D": "h", "N": "n"}[st]
    s = "".join(f"<sup>{n}</sup>" for n in [", ".join(map(str, srcs))]) if srcs else ""
    return f'<span class="s {cls}"></span>{s}'


def compare_table():
    out = []
    used = set()
    for grp, key, label, ov in ROWS:
        if grp:
            out.append(f'<tr class="grp"><td colspan="4">{H(grp)}</td></tr>')
            continue
        cells = []
        for who in ("b", "k"):
            st, srcs = vcell(key, who)
            if key == "wps" and ov:
                st = "D"
            elif st == "P":
                st = "D"
            else:
                st = "N" if st == "ND" else st
            used.update(srcs)
            cells.append(mark(st, srcs))
        out.append(f'<tr><td>{H(label)}</td><td class="c us">{mark("M", [])}</td><td class="c">{cells[0]}</td><td class="c">{cells[1]}</td></tr>')
    return "".join(out), used


BEH = {b["what"]: sorted(SRC[x] for x in b["src"]) for b in R.BEHIND}


def bsrc(*keys):
    ids = sorted({n for k in keys for n in BEH[k]})
    return "[" + ", ".join(map(str, ids)) + "]"


AHEAD = [  # (title, what they document, MubinFlow)
    ("A native mobile app",
     "Bayzat: iOS and Android; Keka: Android " + bsrc("Native mobile apps") + ".",
     "iOS and Android apps on the App Store and Google Play, and phone layouts in the browser."),
    ("Paying the bank directly",
     "Bayzat: exchange-house routes; Keka: SIF file " + bsrc("Paying the bank directly") + ".",
     "The salary file is checked and can be paid over your bank's channel; the bank's result lines come back and are matched."),
    ("AI, receipts, scheduled reports",
     "Bayzat: assistants, scheduled reports; Keka: Copilot " + bsrc("AI assistants", "Receipt scanning", "Scheduled reports") + ".",
     "AI assistants, receipt scanning into claims, and reports sent on a schedule."),
    ("Learning, engagement, 360",
     "Both: learning, surveys, 360; Keka: nine-box " + bsrc("Learning courses", "Engagement surveys and recognition", "360 feedback and nine-box") + ".",
     "Learning courses, engagement surveys, recognition, 360 feedback and nine-box."),
    ("Several entities and currencies",
     "Keka: payroll per licence; Bayzat: 130+ currencies " + bsrc("Payroll for several entities", "Payroll in several currencies") + ".",
     "Payroll for several legal entities and several currencies, with chat across entities."),
    ("Connectors and applicant tracking",
     "Bayzat 80+, Keka 100+ integrations; both AI CV ranking " + bsrc("Integrations count and API", "Applicant tracking depth") + ".",
     "An open API, a journal export and connectors to the systems you name; hiring from requisition to offer."),
    ("Pension and DEWS",
     "Keka: GPSSA; both describe DEWS " + bsrc("UAE-national pension", "DEWS for DIFC") + ".",
     "UAE-national pension and DEWS for DIFC companies, calculated from the rules, each value shown with its source."),
]


def compare():
    rows, used = compare_table()
    ahead = "".join(
        f'<div><h3>{H(t)}</h3><p>{H(a)}</p><p><b>MubinFlow: {H(u)}</b></p></div>'
        for t, a, u in AHEAD)
    p1 = f'''<section class="page" id="c1">{top("Comparison · MubinFlow, Bayzat, Keka")}
<p class="kick">Side by side, on what a bank audits</p>
<h1 class="m">Ahead where banks audit. Honest where not.</h1>
<table class="cmp"><thead><tr><th>What a bank can test</th><th class="us">MubinFlow</th><th>Bayzat</th><th>Keka</th></tr></thead><tbody>{rows}</tbody></table>
<div class="legend"><span><i class="s b"></i> in MubinFlow</span><span><i class="s h"></i> documented by the vendor</span>
<span><i class="s n"></i> not documented in the pages we read</span></div>
<p class="cap" style="margin:4px 0 0">An empty mark does not mean the vendor lacks the feature. Keka's half mark on signing is its India page. Numbers are sources, overleaf; retrieved {DATE}.</p>
<h2 style="margin-top:14px;font-size:17px">Where the others are strong, and what MubinFlow does</h2>
<div class="ahead">{ahead}</div>
{foot(NOTE, "Front")}</section>'''
    qs = [
        ("Show me how an auditor tests that the audit trail was not changed.",
         "Check the chain; edit one entry and check again, and the break is named by entry. The page says it detects a change and is not a legal proof."),
        ("Can the person who prepared a pay run also sign it off? Where is that enforced?",
         "No. The preparer cannot sign; the rule is enforced on the server, not only on screen. Who signs each step is set per company."),
        ("Pick a payslip figure. Show the rule, the inputs and where the rule came from. What if it cannot be calculated?",
         "Click the figure for its working, the rules used with a status label, and a PDF. A UAE national's pension reads Not computed, with the reason."),
        ("Before the salary file leaves, what checks it, and where is our WPS route recorded?",
         "A run check holds out anyone with no valid account; the file is checked on account numbers, routing and totals. The route is recorded per company (required, excluded or not yet confirmed) and the due date and late alert follow from it."),
        ("Can I give my external auditor access that expires, with the papers in one place?",
         "A read-only seat with an end date and an evidence room. The page lists what the seat can and cannot open."),
        ("Who in IT can see salaries? Can I hide amounts on screens, PDFs and exports?",
         "The IT seat has no page that shows pay. One Hide amounts switch masks money on screens and PDFs and holds it out of exports."),
        ("Where does payroll land in my books, and can I lock a closed month?",
         "A signed-off run posts its journal once. A closed month is locked in the ledger, and a second person signs the close."),
        ("How do you record personal data held and requests from individuals?",
         "A register of personal data held, individuals' requests with decisions, a retention run and privacy settings."),
    ]
    qrows = "".join(f'<div class="q"><div class="n">{i}</div><div><h3>{H(q)}</h3></div><div class="a"><p>{H(a)}</p></div></div>'
                    for i, (q, a) in enumerate(qs, 1))
    switch = [
        ("Draft before you commit.", "A pay-structure change is tried in a sandbox before it is committed."),
        ("Start from a sector profile.", "Then confirm each rule value, and preview a rule change before it applies."),
        ("Post to your own accounts.", "Journals export with your own account codes."),
        ("Agree the plan with us.", "Data migration and timing are agreed with the bank."),
    ]
    sw = "".join(f"<p><b>{H(a)}</b> {H(b)}</p>" for a, b in switch)
    srcs = " · ".join(f"<b>{n}</b> {H(SRC_TEXT[n])}" for n in sorted(used | {n for k in ("Native mobile apps","Paying the bank directly","AI assistants","Receipt scanning","Scheduled reports","DEWS for DIFC","Learning courses","Engagement surveys and recognition","360 feedback and nine-box","Integrations count and API","Applicant tracking depth","Payroll for several entities","Payroll in several currencies","UAE-national pension") for n in BEH[k]}))
    p2 = f'''<section class="page" id="c2">{top("Comparison · questions to ask any vendor")}
<h1 class="m">Eight questions to ask any vendor, us included.</h1>
<p class="lead" style="margin-bottom:8px">Ask for the answer on a screen, not a slide. Here is what MubinFlow shows.</p>
<div class="qs">{qrows}</div>
<div class="strip"><h2 style="font-size:17px;margin:0">Switching is smaller than you think</h2><div class="l">{sw}</div></div>
<p style="margin:10px 0 0;font-size:15px;font-weight:600">Ask for the 20-minute proof: page 2 of MubinFlow-Why-MubinFlow.pdf.</p>
<p class="hd" style="margin:8px 0 0">Vendor sources, public pages, retrieved {DATE}</p>
<p class="srcs">{srcs}</p>
{foot(NOTE, "Back")}</section>'''
    return page("MubinFlow: comparison", p1 + p2)


# ------------------------------------------------------------------ Features (4 pages)
def shot(img, tag="Sample data", pos=""):
    return f'<div class="shot"><img src="../../img/{img}" alt="Product screen on sample data"><span class="tag" style="{pos}">{tag}</span></div>'


def manifest_modules():
    mods = []
    for raw in open(os.path.join(HERE, "..", "features-src", "manifest.txt"), errors="ignore").read().splitlines():
        if raw.startswith("## "):
            f = [x.strip() for x in raw[3:].split("|")]
            mods.append(f)
    return mods


OUTCOMES = [
    ("Pay the right people the right amount", [
        "A monthly run with steps and signers set per company",
        "Payslips as PDFs, with anything not computed marked",
        "Corrections after sign-off: one asks, another decides, the difference is paid next run",
        "Gratuity and final settlement from the contract, the service and the rule pack",
        "Several legal entities and several currencies",
        "UAE-national pension and DEWS, calculated from the rules, each value shown with its source"]),
    ("Send a salary file that is already checked", [
        "The WPS salary file, and a bank file in your bank's layout",
        "A check on account numbers, routing and totals before the file is used",
        "The route recorded per company, with due date and late alert",
        "Payment over your bank's channel, with the result lines matched to the file",
        "A record of where the file went"]),
    ("Close the month with the books already in", [
        "Journals, trial balance, periods and close inside the product",
        "Bank feeds and statement import, matched and signed by someone other than the preparer",
        "Supplier bills with bank-change verification and a statement check",
        "VAT and corporate-tax returns prepared for filing, and e-invoicing readiness",
        "Sales invoicing, inventory, fixed assets and budgeting",
        "Journal export with your own account codes"]),
    ("Show control to the people who ask", [
        "A hash-chained audit trail with a verify check",
        "A read-only auditor seat that ends on a date",
        "A page of duties kept apart, and a second-step code check on sensitive routes",
        "One switch that hides amounts on screens, PDFs and exports",
        "Reports you build, share and send on a schedule"]),
    ("Know your people and your papers", [
        "Expiry lists for labour card, Emirates ID, passport and visa dates",
        "A PRO request traced on one reference: quotation, HR and Finance sign-off, payment by bank transfer or cheque, invoice, close",
        "Emiratisation: what one hire or one departure changes",
        "Courses, engagement surveys, recognition, 360 feedback and nine-box",
        "A register of personal data held, with individuals' requests"]),
    ("Run joining, leaving and daily requests", [
        "Onboarding and exit checklists, a settlement document signed in the app",
        "Leave, attendance and shifts, with the hours that become pay inputs",
        "Staff schedule meetings from the portal: people, time and agenda, then invite and link; an AI meeting assistant helps with minutes and actions land as tasks",
        "One decisions inbox, with sign-off chains; AI assistants and receipt scanning",
        "Letters from templates with a check code; temp-worker staffing with timesheets and invoices"]),
]


MORE_MODULES = [
    ("AI assistants and receipts", "Assistants answer from your own records; receipts are read into expense claims."),
    ("Meetings", "Staff schedule meetings from the portal with an agenda; the AI meeting assistant drafts minutes and actions land as tasks."),
    ("Finance breadth", "Bank feeds, VAT and corporate-tax returns prepared for filing, e-invoicing readiness, sales invoicing, inventory, fixed assets, budgeting."),
    ("Temp-worker staffing", "Schedule temporary workers, take their timesheets and invoice for them."),
    ("Several entities and currencies", "Payroll for several legal entities and currencies, and chat across entities."),
    ("Connectors", "Connectors to the systems you name, beside the open API and webhooks."),
    ("Learning, engagement, 360", "Courses, surveys, recognition, 360 feedback and the nine-box grid."),
    ("The PRO transaction", "Request, quotation, sign-off, payment, invoice and close, on one case reference."),
    ("Website and social insights", "See which job pages and social posts bring applicants."),
    ("Pension and DEWS", "Calculated from the rules, each value shown with its source."),
]


def features():
    cover_top = top("Features")
    p1 = f'''<section class="page">{cover_top}
<p class="kick">What MubinFlow does for you</p>
<h1 class="m">Run the month so that it can be defended.</h1>
<p class="lead">Four things a reader can see on screen. Every screen below is the product on sample data.</p>
<div class="hero"><h2>See why a figure is what it is</h2>
<p class="t">Click a figure and see how it is worked out, step by step, and what the rules behind it are. What is not worked out is said so. Export it as a PDF for the file.</p>{shot("explain.jpg")}</div>
<div class="hero"><h2>Catch the error before the file exists</h2>
<p class="t">The review holds out anyone who cannot be paid, says why, and lists what moved since last month. Hide amounts keeps the money off the screen.</p>{shot("hide.jpg", "Sample data · Hide amounts on")}</div>
{foot(NOTE, "Page 1 of 4")}</section>'''
    p2 = f'''<section class="page">{cover_top}
<div class="hero side"><div><h2>Make sign-off a decision, not a gamble</h2>
<p class="t" style="font-size:15px">The sign-off screen shows what is being signed, the checks, and who prepared, who checked and who is waiting. The preparer cannot sign, and the server enforces it.</p></div>{shot("approve.jpg", pos="left:auto;right:8px")}</div>
<div class="hero" style="margin-top:22px"><h2>Give the auditor a test</h2>
<p class="t">Every action is a linked entry. Check the chain; edit one entry to see the break named by number. The page says the check detects a change and is not a legal proof.</p>{shot("audit-broken.jpg", "Sample data · after one entry was edited")}</div>
<div class="two" style="margin-top:6px"><div><p class="hd">Also included</p><ul>
<li><b>The ledger.</b> A signed-off run posts its journal once.</li>
<li><b>Not computed.</b> Gaps are marked, never guessed.</li>
<li><b>Entry fixes.</b> A corrected IBAN, name or date is proposed beside the field; nothing changes until someone accepts.</li></ul></div>
<div><p class="hd">&nbsp;</p><ul>
<li><b>Auditor seat.</b> Read-only, ends on a date.</li>
<li><b>IT seat.</b> No page that shows pay.</li>
<li><b>Sector setup.</b> Bank, insurer or construction profile.</li></ul></div></div>
{foot(NOTE, "Page 2 of 4")}</section>'''
    INTRO = ["The monthly run, with the working visible.", "A file that is checked before it leaves.",
             "Payroll posts to the ledger; a second person signs the close.", "Answers ready for the auditor, the GM and IT.",
             "Papers, renewals and UAE workforce records together.", "From offer to settlement, and the requests between."]
    oc = "".join(f'<div><h2>{H(t)}</h2><ul>{"".join(f"<li>{H(x)}</li>" for x in items)}</ul></div>'
                 for i, (t, items) in enumerate(OUTCOMES))
    p3 = f'''<section class="page">{cover_top}
<p class="kick">Modules by outcome</p>
<h1 class="m">What you get, in the order you feel it.</h1>
<p class="lead">Six outcomes, each made of features that come with the product.</p>
<div class="mods">{oc}</div>
{foot(NOTE, "Page 3 of 4")}</section>'''
    mods = [m for m in manifest_modules() if m[0] != "handover"]
    grid = "".join(f"<div><h3>{H(m[1])}</h3><p>{H(m[2].replace('a paid run posts once', 'a signed-off run posts once'))}</p></div>" for m in mods)
    grid += "".join(f"<div><h3>{H(a)}</h3><p>{H(b)}</p></div>" for a, b in MORE_MODULES)
    p4 = f'''<section class="page">{cover_top}
<p class="kick">Every module</p>
<h1 class="m">The whole product at a glance.</h1>
<div class="grid3" style="margin-top:8px;row-gap:5px">{grid}</div>

<div class="contact"><div><h2>See it on sample data</h2><p class="g" style="margin:0">Ask for the 20-minute proof.</p></div>
<div class="f"><div><b>Contact</b>Name</div><div><b>Phone</b>+971 ·· ··· ····</div><div><b>Email</b>name@company.ae</div></div></div>
{foot(NOTE, "Page 4 of 4")}</section>'''
    return page("MubinFlow: features", p1 + p2 + p3 + p4)


def check_words(name, text):
    plain = re.sub(r"<[^>]+>", " ", text)
    for b in BANNED:
        for m in re.finditer(b, plain, re.I):
            print("BANNED", name, plain[max(0, m.start() - 40):m.end() + 40].replace("\n", " "))


GL = globals()
for name, fn in (("why", why), ("compare", compare), ("features", features),
                 ("tech", lambda: TP.tech(GL)), ("reasons", lambda: TP.reasons(GL)[0])):
    t = fn()
    check_words(name, t)
    open(os.path.join(OUT, name + ".html"), "w").write(t)
print("built")
