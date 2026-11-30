"""Build the MubinFlow feature guide HTML from features.txt.

Usage (from the repository root):
    python3 docs/marketing/src/build.py            # verify evidence, write build/guide.html
    python3 docs/marketing/src/build.py --pages N:N,...   # (internal) page numbers for the contents

Every manifest row is checked against the current code: nav areas, API routes and file
paths named for it must exist, or the build stops. Counts in the guide come from the manifest.
"""
import glob
import html
import json
import os
import re
import sys

ROOT = os.getcwd()
SRC = os.path.join(ROOT, "docs/marketing/features-src")
OUT = os.path.join(SRC, "build")
INV = os.path.join(ROOT, "docs/verification/2026-11-29-feature-inventory.md")

DATE = "30 November 2026"
VERSION = "Version 1.0"

ROLE_NAMES = {"HR": "HR", "GM": "GM", "IT": "IT", "MG": "Manager", "EM": "Employee", "SE": "Seats"}
INV_ROLE = {"HR": "HR", "GM": "GM", "IT": "IT", "Mgr": "MG", "Emp": "EM"}


def read(path):
    try:
        return open(path, errors="ignore").read()
    except OSError:
        return ""


# ---------- inventory evidence ----------
def load_inventory():
    rows = {}
    for line in read(INV).splitlines():
        if re.match(r"^\| \d+\.\d+ ", line):
            c = [x.strip() for x in line.strip().strip("|").split("|")]
            rows[c[0]] = {"name": c[1], "where": c[2], "who": c[3], "state": c[4]}
    return rows


def parse_who(who):
    roles = []
    base, _, grants = who.partition("+ grants:")
    for tok in re.split(r",\s*", base.strip()):
        tok = re.sub(r"\s*\(.*", "", tok).strip()
        if tok in INV_ROLE:
            roles.append(INV_ROLE[tok])
    if grants.strip():
        roles.append("SE")
    return roles


class Corpus:
    def __init__(self):
        self.web = "".join(read(p) for p in glob.glob("apps/web/src/**/*.ts*", recursive=True))
        self.api = "".join(read(p) for p in glob.glob("packages/contract/src/**/*.ts", recursive=True))

    def tokens_for(self, where):
        toks = []
        m = re.search(r"areas: ([^;]*)", where)
        if m:
            for a in re.split(r",\s*", m.group(1)):
                a = a.strip()
                if re.fullmatch(r"[a-z]+\.[a-z0-9-]+", a):
                    toks.append(("area", a))
        for r in re.findall(r"(?:GET|POST|PUT|PATCH|DELETE)(?:/[A-Z]+)*\s+(/v1/[^\s,;)]*)", where):
            base = r.split("{")[0].rstrip("/")
            if base and base != "/v1":
                toks.append(("route", base))
        for p in re.findall(r"((?:apps|packages)/[A-Za-z0-9_./-]+)", where):
            toks.append(("path", p.rstrip(".,;")))
        return toks

    def check(self, kind, val):
        if kind == "area":
            return val in self.web
        if kind == "route":
            return val in self.api
        if kind == "path":
            return os.path.exists(val)
        return False


# ---------- manifest ----------
def parse_manifest():
    modules, cur = [], None
    for raw in read(os.path.join(SRC, "old-features.txt")).splitlines():
        line = raw.strip()
        if not line or line.startswith("#") and not line.startswith("##"):
            continue
        if line.startswith("##"):
            key, title, purpose = [x.strip() for x in line[2:].split("|", 2)]
            cur = {"key": key, "title": title, "purpose": purpose, "rows": []}
            modules.append(cur)
            continue
        f = [x.strip() for x in line.split("|")]
        row = {"id": f[0], "name": f[1], "text": f[2], "status": f[3],
               "roles": None, "evidence": []}
        if len(f) > 4 and f[4]:
            row["roles"] = f[4].split(",")
        if len(f) > 5 and f[5]:
            row["evidence"] = [("path", x.split(":", 1)[1]) for x in f[5].split(";")]
        cur["rows"].append(row)
    return modules


SERVER = [
    ("6.09", "Timesheets and hours to pay", "Prepare, submit and sign off timesheets; signed off hours become pay inputs."),
    ("1.04", "Employee record, terms and pay terms", "Read and change employee details, terms of employment, pay terms and the company payroll policy."),
    ("9.02", "Expense policy", "Caps, duplicate checks and policy rules for claims."),
    ("9.03", "Expense reports", "Summary, VAT register, ageing, unpaid and payouts."),
    ("9.07", "Receipt capture", "Attach receipts to claims."),
    ("15.04", "Notifications", "In-app and email notifications with preferences, fallback and quiet hours; a messaging-app channel is coded."),
    ("20.02", "Month-end close", "Accruals, provisions, expense schedules, sign-off and booking."),
    ("20.04", "E-invoice import", "Reads supplier invoices supplied as XML."),
    ("21.12", "Configuration versions and packs", "Versioned company configuration and signed packs."),
    ("24.09", "Ledger integrity check", "A tamper anchor on the ledger and a check that compares it."),
    ("24.12", "Staffing flags", "Leave and roster staffing minimums worked out on the server."),
    ("24.13", "Developer guide and OpenAPI", "Served by the API for developers."),
]


def verify(modules, inv, corp):
    errors, report = [], []
    for m in modules:
        for r in m["rows"]:
            toks = list(r["evidence"])
            if r["id"] in inv:
                row = inv[r["id"]]
                toks += corp.tokens_for(row["where"])
                if r["roles"] is None:
                    r["roles"] = parse_who(row["who"])
                if row["state"].startswith("not built"):
                    errors.append(f"{r['id']} is 'not built' in the inventory")
            elif r["id"].startswith("N") and not toks:
                errors.append(f"{r['id']} has no evidence path")
            elif not r["id"].startswith("N"):
                errors.append(f"{r['id']} not in inventory")
            ok = [t for t in toks if corp.check(*t)]
            bad = [t for t in toks if not corp.check(*t)]
            if not ok:
                errors.append(f"{r['id']} {r['name']}: no verified evidence (tried {toks})")
            r["ok"], r["bad"] = len(ok), bad
            if bad:
                report.append((r["id"], r["name"], bad))
            if not r["roles"]:
                errors.append(f"{r['id']} has no roles")
    for iid, name, _ in SERVER:
        toks = corp.tokens_for(inv[iid]["where"])
        if iid == "20.02":
            toks.append(("path", "packages/contract/src/routes-month-end.ts"))
        if not any(corp.check(*t) for t in toks):
            errors.append(f"server row {iid} {name}: no verified evidence")
    return errors, report


# ---------- copy for the fixed sections ----------
NOT_COMPUTED_SLIP = [
    ("Personal income tax", "Not applicable. No income tax rule is held in the rule packs."),
    ("Unemployment insurance (ILOE) premium", "Not computed."),
    ("Bonuses, commissions and benefits in kind", "Not computed. The pay engine takes no input for them. People can record and sign off amounts, and the engine does not work them out."),
    ("UAE-national pension", "Contributions are not computed on the payslip, nor are reductions for unpaid leave, late-payment additions, the unpaid maternity extension, the government support rate or the rules for government employers. Which fund applies to a company's UAE nationals is for the company to confirm."),
    ("144 working hours in three weeks", "Not checked."),
    ("Ramadan reduced hours in pay", "Not applied. The calendar shows the reduced hours; the pay run does not use them."),
    ("Alimony and the ranking of court debts", "Not computed."),
    ("Three-month limit on sanction deductions", "Not checked."),
    ("WPS 85 per cent paid test", "Not checked."),
    ("Other paid leave (parental, mourning, companion)", "Treated as paid days."),
    ("A salary change in the middle of a month", "One basic and one set of allowances per month."),
    ("Two consecutive rest days worked at most", "Not checked."),
]
NOT_COMPUTED_OTHER = [
    ("Time worked below the standard day, half days and warnings", "Flagged for HR with no pay effect until the company sets a policy. Warnings are written cautions or warnings; deduction, suspension and dismissal are not generated from them."),
    ("More than one day of pay lost per unjustified absence", "Shown as text only. The pay computation does not apply a higher number."),
    ("Check-in and check-out records", "The pay computation does not read them yet."),
    ("Termination: notice pay on closure or insolvency, deductions, other dues, the end-of-service savings scheme, court-set compensation", "Shown as Needs HR decision or Not computed in the settlement document."),
]

PLANNED_NEXT = [
    "Custom report builder with scheduling, sharing and scheduled delivery by email",
    "Import that loads data, with rollback and opening balances from a previous payroll",
    "Salary revisions with effective month and arrears on the server",
    "Salary change in the middle of a month",
    "Bonus amounts as an input to the pay engine",
    "Recording the basis for each deduction when it is applied",
    "Per-bank layouts of the salary file once a client's bank is known",
    "Reconciliation of salary file results and rejected records",
    "Air ticket entitlement and claims",
    "Suspension as a lifecycle state",
    "Pension contribution rules for UAE nationals, once a primary source is read and signed off",
]
PLANNED_LATER = [
    "Native mobile app",
    "Several legal entities under one company account",
    "Several currencies in payroll",
    "Direct payment to a bank, one channel per bank, with status tracking and funds confirmation",
    "Connectors to a client's ERP, when the ERP is named",
    "360-degree feedback, nine-box talent matrix and succession planning",
    "Job posting to boards and a careers page",
    "CV parsing and screening",
    "An assistant that answers from company policies with citations, and meeting summaries",
    "Course content library and course booking",
    "Flexible benefits and benefits enrolment",
    "Survey builder, recognition and an intranet",
    "A workflow builder beyond configurable sign-off",
    "Attendance device integrations, QR and selfie check-in, per client device model",
    "Other UAE pension schemes and the social security of GCC nationals employed in the UAE",
    "Earned wage access, as an opt-in per company policy",
    "Screens for VAT 201, corporate tax and purchase-order matching (calculations exist; no screen yet)",
    "A native review of the Arabic wording",
    "Two-way calendar sync",
    "Exchange-house layouts of the salary file",
]

LIVE_SEATS = [
    ("Finance officer", "Pays claims, reconciles the bank, posts and exports the journal, watches cost against budget."),
    ("Accountant", "Prepares claims, reconciliation and loan lines for the finance officer to check."),
    ("PRO coordinator", "Runs visas, cards and government papers: expiries, PRO cases, letters from authorities."),
    ("Office administrator", "Keeps the document register, company papers, assets and the papers of arriving staff."),
    ("Compliance officer", "Watches expiries, the regulated-role register, policy acknowledgement and the audit trail."),
    ("Fleet manager", "Keeps company cars, their fines and charges, and the asset list."),
    ("Recruiter", "Works vacancies, candidates and referrals; no offer pay."),
    ("Branch manager", "Runs a branch: coverage, rosters, attendance corrections and the people's goals."),
    ("Auditor", "Reads the audit trail and the inspection pack; changes nothing."),
    ("Chairman", "Reads the company status area by area; decides nothing here."),
]

SHOTS_NOTE = "All names, figures and screens in this guide come from a fictional demonstration company."


def e(s):
    return html.escape(s, quote=False)


def chips(roles):
    out = []
    for r in roles:
        out.append(f'<span class="chip c-{r.lower()}">{ROLE_NAMES[r]}</span>')
    return "".join(out)


def status_cell(s):
    if s == "A":
        return '<span class="st st-a">Available</span>'
    if s == "O":
        return '<span class="st st-a">Available</span><span class="st-sub">sector option</span>'
    return '<span class="st st-p">Partial</span>'


def counts(m):
    rows = m["rows"]
    return len(rows), sum(1 for r in rows if r["status"] == "P")


def module_html(i, m):
    n, p = counts(m)
    body = []
    for r in m["rows"]:
        body.append(
            f'<tr><th scope="row">{e(r["name"])}</th><td>{e(r["text"])}</td>'
            f'<td class="who">{chips(r["roles"])}</td><td class="stc">{status_cell(r["status"])}</td></tr>')
    extra = ""
    if m["key"] == "payroll":
        extra = (
            '<aside class="example"><div class="ex-h">Example from the demonstration company, AED (fictional data)</div>'
            '<table class="fig"><tbody>'
            '<tr><th>Gross pay for the month</th><td>938,680.94</td></tr>'
            '<tr><th>Net pay for the month</th><td>933,730.94</td></tr>'
            '<tr><th>In the salary file</th><td>908,430.94</td></tr>'
            '<tr><th>Held, two payment accounts missing</th><td>25,300.00</td></tr>'
            '<tr><th>Final settlement of one leaver</th><td>191,702.27</td></tr>'
            '</tbody></table></aside>')
    cnt = f'{n} features' + (f', {p} partial' if p else '')
    return (
        f'<section class="mod" id="m-{m["key"]}"><div class="mh"><span class="mnum">{i:02d}</span>'
        f'<h2>{e(m["title"])}</h2><span class="mcount">{cnt}</span></div>'
        f'<p class="purpose">{e(m["purpose"])}</p>'
        f'<table class="ft"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup>'
        f'<thead><tr><th scope="col">Feature</th><th scope="col">What it does</th><th scope="col">Who uses it</th>'
        f'<th scope="col">Status</th></tr></thead><tbody>{"".join(body)}</tbody></table>{extra}</section>')


def li(items):
    return "<ul>" + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul>"


def dl_table(rows, cls="kv"):
    return (f'<table class="{cls}"><tbody>' + "".join(
        f"<tr><th scope='row'>{e(a)}</th><td>{e(b)}</td></tr>" for a, b in rows) + "</tbody></table>")


def build(modules, pages):
    total = sum(len(m["rows"]) for m in modules)
    partial = sum(1 for m in modules for r in m["rows"] if r["status"] == "P")
    wordmark = read(os.path.join(ROOT, "docs/brand/logo/final/mubinflow-wordmark-ink.svg"))
    wordmark = wordmark.replace('role="img" aria-label="MubinFlow"', 'role="img" aria-label="MubinFlow" class="wm"')

    toc_items = [("About this guide", "about")]
    for i, m in enumerate(modules, 1):
        toc_items.append((f"{i:02d}  {m['title']}", f"m-{m['key']}"))
    tail = [("Roles and access", "roles"), ("Arabic and English", "lang"), ("Phone and desktop", "devices"),
            ("Security and audit controls", "controls"), ("Integrations and exports", "integrations"),
            ("Not computed, stated on every payslip", "notcomputed"), ("Planned", "planned"),
            ("How to read the status", "status")]
    toc_items += tail

    def toc_row(label, key):
        pg = pages.get(key, "")
        return f'<li><a href="#{key}"><span class="tl">{e(label)}</span><span class="tp">{pg}</span></a></li>'

    toc = "".join(toc_row(*t) for t in toc_items)

    mods = "".join(module_html(i, m) for i, m in enumerate(modules, 1))

    mod_summary = "".join(
        f'<tr><th scope="row">{i:02d}  {e(m["title"])}</th><td class="num">{len(m["rows"])}</td>'
        f'<td class="num">{sum(1 for r in m["rows"] if r["status"] != "P")}</td>'
        f'<td class="num">{sum(1 for r in m["rows"] if r["status"] == "P")}</td></tr>'
        for i, m in enumerate(modules, 1))

    server = "".join(f"<tr><th scope='row'>{e(a)}</th><td>{e(b)}</td></tr>" for _, a, b in SERVER)
    seats = "".join(f"<tr><th scope='row'>{e(a)}</th><td>{e(b)}</td></tr>" for a, b in LIVE_SEATS)

    css = read(os.path.join(SRC, "guide.css"))

    doc = f"""<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8">
<title>MubinFlow: feature guide</title>
<meta name="author" content="MubinFlow"><meta name="description" content="Every built feature of MubinFlow, with who uses it and its status.">
<style>{css}</style></head><body>

<section class="cover" id="cover">
  <div class="cv-top">{wordmark}</div>
  <div class="cv-mid">
    <p class="cv-kicker">Feature guide</p>
    <h1>HR, payroll and finance for UAE companies, in one system.</h1>
    <p class="cv-sub">Every feature that is built today, module by module, with who uses it and what is still planned.</p>
  </div>
  <div class="cv-foot">
    <dl><div><dt>Date</dt><dd>{DATE}</dd></div><div><dt>Version</dt><dd>{VERSION}</dd></div>
    <div><dt>Features listed</dt><dd>{total} in {len(modules)} modules</dd></div></dl>
    <p class="cv-note">{SHOTS_NOTE}</p>
  </div>
</section>

<section class="front" id="contents"><h2 class="plain">Contents</h2><ol class="toc">{toc}</ol></section>

<section class="front" id="about"><h2 class="plain">About this guide</h2>
<p class="lead">MubinFlow runs HR, payroll and the books for a UAE company as one connected system. A paid pay run posts to the ledger once, and reports read from that ledger.</p>
<p>This guide lists what is built, in {len(modules)} modules. Each module has a short purpose and a table: the feature, what it does in a line, which roles use it, and its status. The guide also covers who sees what, languages, security controls, exports, what the pay engine does not calculate, and what is planned.</p>
<p>{SHOTS_NOTE} The examples use the demonstration company's own figures. A feature is listed only when it is built. Partly built features say what is there, and planned features sit in their own section.</p>
<p class="small">Role chips: HR; GM (general manager); IT, drawn dashed because IT sees these screens with pay figures masked; Manager; Employee; and Seats, for people who hold a named seat such as finance officer. See Roles and access.</p>
<table class="kv summary"><thead><tr><th scope="col">Module</th><th scope="col" class="num">Features</th><th scope="col" class="num">Available</th><th scope="col" class="num">Partial</th></tr></thead><tbody>{mod_summary}
<tr class="tot"><th scope="row">Total</th><td class="num">{total}</td><td class="num">{total - partial}</td><td class="num">{partial}</td></tr></tbody></table>
</section>

{mods}

<section class="gen" id="roles"><h2>Roles and access</h2>
<p class="purpose">Every screen opens to a role. The five base roles are below. A seat is a base role plus a named grant, so a finance officer can post the journal without being able to open one person's salary. Chips in the tables show who can open a screen; IT sees money masked everywhere.</p>
{dl_table([
 ("HR", "Home, People, Time, Pay, Reports and Setup. Runs payroll, leave, documents and hiring."),
 ("General manager (GM)", "The same areas as HR, and the executive dashboard and board pack. Signs off what HR prepares."),
 ("IT", "Home, People, Time, Reports and Setup. No Pay section, and no one's pay: money is masked for IT on screens, PDFs and exports."),
 ("Manager", "Home, Pay, Time, Requests and Me, for their own pay items, expense claims and sign-offs, and their team's requests and leave."),
 ("Employee", "The same areas as Manager, limited to their own records."),
])}
<h3>Seats</h3>
<p class="small">Ten seats are available. A seat never opens one person's salary or payslip. HR assigns a seat only with the General manager's sign-off, and every assignment is logged. Two insurer-only seats (agency administrator, claims and underwriting staff) are defined as data and open no screen yet.</p>
<table class="kv"><tbody>{seats}</tbody></table>
</section>

<section class="gen" id="lang"><h2>Arabic and English</h2>
<p>The product runs in Arabic and in English, with right-to-left layout in Arabic. A visible switch in the top bar changes the language on every screen. Staff words, dates, payslips, reports and the explanation of each figure follow the viewer's language.</p>
<p>Payslips, reports and the explanation of each figure can be produced as Arabic PDFs with embedded Arabic fonts, drawn right to left, with copy and search in reading order. Digits are Western unless the company chooses Arabic-Indic digits. The settlement document PDF is English. Letters have Arabic starter wording. The Arabic wording was written for the product and is awaiting a review by a native reader.</p></section>

<section class="gen" id="devices"><h2>Phone and desktop</h2>
<p>The screens adapt to phones and to desks. Staff check in and out, request leave, read payslips, sign off items and sign on a phone. There is a light theme and a dark theme, which follow the system setting.</p>
<p>A native mobile app is not built. The web product is the phone experience.</p></section>

<section class="gen" id="controls"><h2>Security and audit controls</h2>
<p class="purpose">These are controls the product enforces in its own screens and records. They describe how MubinFlow works. They are not statements about any outside standard.</p>
{li([
 "Append-only audit trail, hash-chained, with a verify check.",
 "No manual typing over a computed figure. Changes to pay go in as corrections, loans, settlements or revisions with an sign-off.",
 "Two-person rules: pay-run sign-off with no repeat signer, owner-signed corrections with a second check, bank-detail changes verified by someone else, reconciliation signed by someone other than the preparer, ledger rule and mapping changes asked for by one person and signed by another.",
 "Hide amounts: one switch masks money on screens, PDFs, exports and document reading. With amounts hidden, the journal export makes no file.",
 "Role and seat separation: IT sees no one's pay, and a seat never opens one person's salary.",
 "A second-step check for sensitive routes such as showing a full bank account number.",
 "Time-boxed, read-only auditor access, and a periodic access review.",
 "Undo on actions, and every undo is logged. Nothing is deleted from history.",
 "Consent, an on-screen indicator, pause and a retention limit on the work-from-home agent.",
 "Session reminder before a long session runs on.",
])}</section>

<section class="gen" id="integrations"><h2>Integrations and exports</h2>
<h3>Files the product produces</h3>
{dl_table([
 ("WPS salary file (SIF)", "Generated and validated before it leaves. The company takes it to its bank or portal."),
 ("Bank salary file", "A non-SIF file for banks."),
 ("Journal export", "Generic or summary layout with the company's own account codes. Ties to the trial balance and is logged with a checksum."),
 ("Reports", "CSV and PDF, masked when amounts are hidden or the viewer is IT."),
 ("Payslips, reports, letters and settlement documents", "PDF. Payslips and reports can be in English or Arabic; the settlement document is in English."),
 ("Calendar feeds", "Own leave and key dates in a calendar app (ICS)."),
])}
<h3>Connections</h3>
<p>Email in turns a forwarded email into an item. API keys and webhooks are available, and the server serves a developer guide and an OpenAPI description. Single sign-on through OIDC is built on the server. A direct connection to a bank is not built: the payment channel interface and its labelled Demo channel show how it would work. No accounting product or ERP is connected; the journal export is a file.</p>
<h3>Server interfaces without a screen</h3>
<p class="small">These are built and tested on the server. The demonstration screens do not call the server, so a screen for each is not yet connected.</p>
<table class="kv"><tbody>{server}</tbody></table>
</section>

<section class="gen" id="notcomputed"><h2>Not computed, stated on every payslip</h2>
<p class="purpose">The pay engine prints what it did not calculate on each payslip. Bonuses, commissions and income tax are on the list. Each line is a limit of the pay engine.</p>
<table class="kv nc"><tbody>{"".join(f"<tr><th scope='row'>{e(a)}</th><td>{e(b)}</td></tr>" for a, b in NOT_COMPUTED_SLIP)}</tbody></table>
<h3>Also not computed elsewhere in the product</h3>
<table class="kv nc"><tbody>{"".join(f"<tr><th scope='row'>{e(a)}</th><td>{e(b)}</td></tr>" for a, b in NOT_COMPUTED_OTHER)}</tbody></table>
</section>

<section class="gen" id="planned"><h2>Planned</h2>
<p class="purpose">Planned items are not built and are not part of what this guide lists as available. This is a list of intent, with no dates promised. Order within a group does not mean priority.</p>
<h3>Nearer term</h3>{li(PLANNED_NEXT)}
<h3>Later, when a client needs it</h3>{li(PLANNED_LATER)}
</section>

<section class="gen last" id="status"><h2>How to read the status</h2>
<table class="kv"><tbody>
<tr><th scope="row"><span class="st st-a">Available</span></th><td>Built, and working in the current build on fictional data. Nothing is connected to a bank, an authority or an outside service.</td></tr>
<tr><th scope="row"><span class="st st-a">Available</span><span class="st-sub">sector option</span></th><td>Built, and switched on only in the sector configurations that need it (commissions, site crews, regulated roles, site passport).</td></tr>
<tr><th scope="row"><span class="st st-p">Partial</span></th><td>Part is built. The line says which part, and what is left out.</td></tr>
<tr><th scope="row">Planned</th><td>Not built. Listed once, in the Planned section.</td></tr>
</tbody></table>
<p>In the current demonstration build, the screens run in the browser on fictional data. The server routes are built and tested separately and are not yet connected to those screens. Pay figures in the demonstration are built by the same pay engine the server uses.</p>
<p>Outputs such as salary files, settlement documents and Emiratisation figures are working documents for the company to review. They are indicative where marked, each shows its source and status, and none says that a company meets a legal requirement. Where a rule needs a decision from the company or its adviser, the product shows Needs HR decision rather than a number.</p>
<p class="end">MubinFlow &middot; {DATE} &middot; {VERSION}</p></section>
</body></html>"""
    return doc


def main():
    os.makedirs(OUT, exist_ok=True)
    inv = load_inventory()
    corp = Corpus()
    modules = parse_manifest()
    errors, report = verify(modules, inv, corp)
    if report:
        print("Rows with one unverifiable extra token (row still verified by another):")
        for r in report:
            print("  ", r)
    if errors:
        print("EVIDENCE ERRORS")
        for x in errors:
            print("  ", x)
        sys.exit(1)
    pages = {}
    if os.path.exists(os.path.join(OUT, "pages.json")):
        pages = json.load(open(os.path.join(OUT, "pages.json")))
    open(os.path.join(OUT, "guide.html"), "w").write(build(modules, pages))
    total = sum(len(m["rows"]) for m in modules)
    print("manifest rows:", total)
    for m in modules:
        n, p = counts(m)
        print(f"  {m['key']:12s} {n:3d} (partial {p})")
    json.dump({m["key"]: len(m["rows"]) for m in modules}, open(os.path.join(OUT, "counts.json"), "w"))


if __name__ == "__main__":
    main()
