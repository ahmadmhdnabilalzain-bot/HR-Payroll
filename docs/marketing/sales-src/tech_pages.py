"""Technical Brief (3 pages) and 25 Reasons (3 pages). Called from build_sales.py.

Every claim is a row of evidence-tech.md. Counts were taken on 30 Nov 2026 by running each package's own test command.
"""
import html

# Counted by running each package's test command (see evidence-tech.md).
TESTS = {"engine": 1097, "demo-data": 800, "contract": 202, "wps": 176, "tenant": 78, "time-client": 40,
         "monitor": 36, "api": None, "web": None}
FACTS = {"specs": 99, "shards": 42, "devices": 18, "paths": 295, "ops": 358, "migrations": 94, "seats": 14}


def set_counts(api, web):
    TESTS["api"], TESTS["web"] = api, web


def total():
    return f"{sum(TESTS.values()):,}"


def H(s):
    return html.escape(s, quote=False)


def tag(kind):
    cls = {"BUILT": "t-b", "INCLUDED AT HANDOVER": "t-p", "COMING LATER": "t-l"}[kind]
    return f'<span class="tag2 {cls}">{kind}</span>'


def tech(g):
    page, top, foot, NOTE, DATE = g["page"], g["top"], g["foot"], g["NOTE"], g["DATE"]
    strip = "".join(f'<div><b>{v}</b><span>{H(k)}</span></div>' for v, k in [
        (total(), "passing unit and integration tests, eight packages and the web app"),
        (str(FACTS["specs"]), f"browser test files in {FACTS['shards']} named groups"),
        (str(FACTS["seats"]), "seats walked by the hidden-amount leak scan"),
        ("0", "open gaps in the Arabic parity audit"),
        (f'{FACTS["paths"]} / {FACTS["ops"]}', "API paths and operations (OpenAPI 3.1)"),
        (str(FACTS["migrations"]), "database migrations")])
    arch = """<div class="arch">
<div class="lay"><div class="box"><h3>Seats and web app</h3><p>Role seats, desktop and phone browser, English and Arabic. The demonstration runs here, on in-browser sample data.</p></div></div>
<div class="arrow">calls only through</div>
<div class="lay"><div class="box"><h3>Contract layer</h3><p>One set of typed routes and wire formats, imported by the web app from a single file. The OpenAPI 3.1 description is generated from it.</p></div></div>
<div class="arrow">served by</div>
<div class="lay four">
<div class="box"><h3>Engine and rule packs</h3><p>Pay, gratuity, settlement, leave, Emiratisation. Each value has a source and a status. Whole fils, no floating point.</p></div>
<div class="box"><h3>WPS file</h3><p>Salary file layouts, field and account checks, totals. The route is set per company.</p></div>
<div class="box"><h3>Ledger</h3><p>Journals post once and balance, in periods that close and lock. Journal export with your account codes.</p></div>
<div class="box"><h3>Audit trail</h3><p>Append-only, one hash chain per company, with a verify check. Holds no pay figures.</p></div>
</div>
<div class="arrow">on</div>
<div class="lay two">
<div class="box"><h3>API server and database</h3><p>Row-level security on company tables, field encryption, second-step code, rate limits, security headers, single sign-on (OIDC).</p></div>
<div class="box"><h3>Open API and webhooks</h3><p>Keys stored hashed, with scopes and expiry. Webhooks signed, retried, and paused after repeated failure.</p></div>
</div></div>"""
    p1 = f"""<section class="page">{top("Technical brief")}
<p class="kick">For the IT manager and the auditor</p>
<h1>Built to be audited.</h1>
<p class="sub"><b>Every figure shows its working.</b> Every action is a linked entry. The rules that matter are enforced on the server, not only on the screen.</p>
<p class="lead" style="margin-bottom:12px">What is in the code, how it is tested, and how to test it in 30 minutes.</p>
<div class="estrip">{strip}</div>
<p class="cap" style="margin:4px 0 10px">Passing tests, counted on {DATE}. In the same run 4 API tests failed (a test with a fixed 2027 date, refused on today's date) and 50 were skipped. Not an independent attestation.</p>
<h2 style="font-size:17px">How it fits together</h2>
{arch}
<div class="prom"><div><b>Source and status.</b> Each rule value is official, secondary, convention, hypothetical or unsourced; an unsourced value shows no number.</div>
<div><b>Not computed.</b> What the engine did not calculate is marked, never guessed.</div>
<div><b>Whole fils.</b> Amounts are whole minor units, with named rounding modes.</div></div>
<p class="cap" style="margin-top:8px">The API server and ledger worker are built and tested in the repository. The online demonstration is a static web app on sample data; no API or database is deployed with it.</p>
{foot(NOTE, "Page 1 of 3")}</section>"""
    rows = [
        ("Nobody signs a pay run twice", "The handler, and a database unique key and trigger. A revoked grant no longer signs. The last step needs a recent second-step code. No recall after the file is issued.", "pay-run-chain", "Sign-off screen as the GM", "BUILT"),
        ("An audit trail that cannot be edited quietly", "A database trigger refuses update and delete. Each entry stores the previous hash; verify recomputes every hash. It detects a change; it is not a legal proof.", "audit", "Check, edit one entry, check again", "BUILT"),
        ("Second-step code on sensitive routes", "A password-only session reaches nothing but the second step; a stale code is refused.", "second-step, recent-mfa-and-jobs", "Step-up page (code simulated)", "BUILT"),
        ("Journals post once and balance", "No update or delete grant on journals; a trigger refuses an unbalanced journal; a head lock orders postings and period moves; the person who requests a close cannot sign it.", "journal-core, pay-journal, ledger-control-pg", "Ledger after sign-off; periods", "BUILT"),
        ("Company data is kept apart", "Row-level security is forced on every company table; a test fails if one lacks it, and another if a query has no company scope.", "rls-catalog, no-query-without-tenant, tenant-isolation", "Not on screen: ask for the test output", "BUILT"),
        ("Fields encrypted per company", "AES-256-GCM, one data key per company, bound to company, table, column and row so a value cannot be moved.", "keyring, employee-crypto", "Not on screen", "BUILT"),
        ("Rate limits and login throttle", "Counted in the database, so they survive restarts and several instances; a refused request still counts.", "throttle-shared, auth-throttle", "Not on screen", "BUILT"),
        ("Supplier bank change by a second person", "A different person signs off a supplier's bank change. For an employee's account the person needs a recent code; there is no second person on the server for that case.", "payables-routes", "Payables: supplier bank change", "BUILT"),
        ("Amounts hidden for every seat", "Money is masked by what a field is. A browser scan walks every route of 14 seats and fails on any figure in text, labels, charts, the explain panel, search or a toast.", "leak-scan (browser)", "Hide amounts on; payslip PDF; IT seat", "BUILT"),
        ("Keys and webhooks", "API keys shown once, stored hashed, with scopes, expiry and rotation. Webhooks signed with HMAC-SHA256 and retried over about 45 hours.", "apikeys, webhooks", "Setup: keys and webhooks", "BUILT"),
        ("Single sign-on", "OIDC on the server: state and ID-token checks, company domains. Not shown in the demonstration; set up with the bank's provider at handover.", "sso", "Not in the demonstration", "BUILT"),
    ]
    trs = "".join(f'<tr><td><b>{H(a)}</b><br>{tag(e)}</td><td>{H(b)}</td><td class="mono">{H(c)}</td><td>{H(d)}</td></tr>'
                  for a, b, c, d, e in rows)
    p2 = f"""<section class="page">{top("Technical brief")}
<p class="kick">Controls and tests</p>
<h1 class="m">Controls enforced on the server, not the screen.</h1>
<p class="lead" style="margin-bottom:8px">Each row names how the rule is enforced and the test that fails if it breaks. The demonstration shows the behaviour; the enforcement is in the server code.</p>
<table class="ctl"><colgroup><col style="width:150px"><col><col style="width:140px"><col style="width:150px"></colgroup><thead><tr><th>Control</th><th>How it is enforced</th><th>Tested by</th><th>See it</th></tr></thead><tbody>{trs}</tbody></table>
{foot(NOTE, "Page 2 of 3")}</section>"""
    steps = [
        ("5", "Click a figure", "Open a settlement or payslip, click a figure, open its rule.", "Rule, inputs, source and status. A UAE national's pension reads Not computed."),
        ("5", "Open the sign-off", "Switch to the GM and open the October sign-off.", "The screen says the preparer cannot sign; the chain shows who prepared, who checked and who is waiting."),
        ("5", "Break the audit trail", "Check the chain, edit one entry, check again.", "The break is named by entry number."),
        ("5", "Hide the money", "Switch on Hide amounts. Open a payslip PDF, then sign in as IT and as the auditor.", "Masked on screen and in the PDF. IT has no page with pay. The auditor changes nothing."),
        ("5", "Run the server tests", "Ask us to run the audit, pay-run-chain and rls-catalog tests in the repository, and to open 002_audit.sql.", "The tests pass; the migration shows the trigger that refuses update and delete."),
        ("5", "Open the books and the interface", "Open journals, trial balance and periods after a sign-off. Then open Setup: API keys, webhooks, duties kept apart.", "The journal posted once and balances. Keys, signed webhooks and the pairs of duties one person may not hold."),
    ]
    sr = "".join(f'<div class="st"><div class="n">{i}</div><div><h3>{H(t)} <span class="g">· {m} min</span></h3><p>{H(do)}</p></div>'
                 f'<div class="proves"><span class="hd">Look for</span>{H(see)}</div></div>'
                 for i, (m, t, do, see) in enumerate(steps, 1))
    today = [
        "No independent attestation or certificate today. Independent certification is planned. Today we offer the controls walk-through, this checklist and your own security review.",
        "The bank hosts the product on its own server. Our own security review is done in-house on the finished build, with no outside test company, and has not been run yet. The bank's requirements list is mapped line by line and any line not met is reported as it is. We do not say the bank will accept an in-house review.",
        "The online demonstration holds sample data only; no API or database is deployed with it. Records are kept, not deleted: tables that grow are archived and stay readable.",
        "Not in the demonstration: the served developer guide, the ledger integrity anchor and ledger statements, which are set up at handover.",
        "The full product at handover includes, and today's demonstration does not show: payment over your bank's channel, named accounting connectors and the other items on the Reasons sheet. Native iOS and Android apps are coming later.",
    ]
    tl = "".join(f"<li>{H(x)}</li>" for x in today)
    p3 = f"""<section class="page">{top("Technical brief")}
<p class="kick">Test it yourself</p>
<h1 class="m">What your IT manager and auditor can test in 30 minutes.</h1>
<p class="lead">Five steps on sample data in the demonstration, and a sixth on the code. Each says what to look for.</p>
<div class="steps wide">{sr}</div>
<div class="today"><h2 style="font-size:17px;margin:0 0 6px">Where we are today</h2><ul>{tl}</ul></div>
<p style="margin:10px 0 0;font-size:15px;font-weight:600">Book the 30 minutes: tell us the date and who should be in the room.</p>
{foot(NOTE, "Page 3 of 3")}</section>"""
    return page("MubinFlow: technical brief", p1 + p2 + p3)


R, HO, CL = "BUILT", "INCLUDED AT HANDOVER", "COMING LATER"


def reasons_data():
    return [
        ("Trust and proof", [
            ("Know why every figure is what it is.", "The engine returns the rule, the inputs and the steps behind each payslip and settlement figure.", "Click a figure on a payslip.", R),
            ("See where each rule value came from.", "Every rule value carries a source and a status; an unsourced value shows no number, and a UAE national's pension reads Not computed, with the reason.", "Open the rule behind a figure.", R),
            ("Hand the auditor a test, not a promise.", "The audit trail is append-only and hash-chained, with a verify check that names the entry that changed. It detects a change; it is not a legal proof.", "Check the chain, edit one entry, check again.", R),
            ("Count the checks.", f"{total()} passing automated tests across eight packages and the web app, and {FACTS['specs']} browser test files, counted on 30 November 2026. Not an independent attestation.", "Ask for the test summary.", R),
            ("Find a leak before a client does.", f"A browser scan walks every route of {FACTS['seats']} seats with Hide amounts on and fails on any figure in text, labels, charts or toasts.", "Switch on Hide amounts; open any seat.", R),
        ]),
        ("Control and approvals", [
            ("Nobody signs a pay run twice.", "A database key and trigger refuse a second signature by the same person, as well as the handler.", "Open the sign-off as the GM.", R),
            ("Sign knowing what is in it.", "The sign-off screen shows what is signed, the checks, and who prepared, who checked and who is waiting.", "Sign off as the GM.", R),
            ("Close the month with a second person.", "The person who requests a close cannot sign it; a closed month is locked in the ledger.", "Open periods in the ledger.", R),
            ("Fix a paid month without editing it.", "A correction is asked for by one person and decided by another; the paid run is not edited.", "Ask for the correction walk-through.", R),
            ("Keep duties apart.", "Setup lists the pairs of duties one person may not hold.", "Setup, duties kept apart.", R),
            ("Keep company data apart.", "Row-level security is forced on every company table, and a test fails if one lacks it.", "Ask for the test output.", R),
        ]),
        ("Money and the books", [
            ("Stop errors before the file exists.", "Anyone with no valid payment account is held out of the WPS file with the reason; the file is checked on layout, accounts, routing and totals. We state no acceptance by any authority.", "Open Checks before pay.", R),
            ("Keep the books in the same system.", "A signed-off run posts its journal once; a database trigger refuses an unbalanced journal.", "Open journals and the trial balance.", R),
            ("Match the bank statement, by someone else.", "A statement is imported and matched, and the person who signs is not the person who prepared.", "Open the bank match.", R),
            ("Add up to the fils.", "Amounts are whole minor units: in the sample run, 908,430.94 in the file plus 25,300.00 held equals 933,730.94 net. Sample data.", "Compare the pay run totals.", R),
        ]),
        ("People, security and openness", [
            ("Renew before it lapses.", "Visas, labour cards, Emirates IDs, passports and licences that end within 90 days are listed, expired first, with the next step beside each.", "Open Documents expiring.", R),
            ("Test a hire before you make it.", "Emiratisation shows what one hire or one departure changes before it is made.", "Open Emiratisation.", R),
            ("Start from your sector.", "A bank, insurer or construction profile switches on the modules, wording and rule values offered; you confirm each value and preview each change.", "Open Setup, sector profile.", R),
            ("Payslips and reports in Arabic.", "Right-to-left Arabic PDFs, and an audit that compares English and Arabic text and reports 0 open gaps against the committed list. Not natively reviewed.", "Press Arabic; download a payslip.", R),
            ("Give IT everything except pay.", "The IT seat has no page that shows an amount; Hide amounts also masks PDFs, exports and document reading.", "Sign in as IT.", R),
            ("Give the auditor a seat that ends.", "A read-only auditor seat with an end date and an evidence room.", "Sign in as the auditor.", R),
            ("Plug in through an open API.", f"{FACTS['paths']} paths, keys stored hashed with scopes and expiry, and webhooks signed with HMAC-SHA256 and retried.", "Setup, API keys and webhooks.", R),
        ]),
        ("The full product at handover includes", [
            ("HR, payroll, finance and operations in one system.", "Bank feeds, VAT and corporate-tax filing support, e-invoicing readiness, sales invoicing, inventory, fixed assets, budgeting, and temp-worker staffing. No filing or e-invoice is claimed to be accepted by an authority.", "Not in today's demonstration.", HO),
            ("Payment over your bank's own channel.", "Connected once the bank is known. Today the salary file is made and checked, and a labelled Demo channel shows the idea.", "Show the Demo channel.", HO),
            ("AI assistants, receipt scanning, scheduled reports.", "Today the finders are rule-based, the demonstration reads sample documents and text PDFs, and reports run on screen.", "Open a finder; run a report.", HO),
            ("Learning, engagement, 360 feedback and nine-box.", "Today: completion records, a weekly pulse, appraisal cycles and calibration.", "Show the weekly pulse.", HO),
            ("Several entities and currencies, and chat across entities.", "Today: one legal entity and one currency per account, and direct messages.", "Not in today's demonstration.", HO),
            ("UAE-national pension and DEWS for DIFC companies.", "Today a UAE national's pension reads Not computed. No figure is shown until the rule source is confirmed.", "Open a UAE national's payslip.", HO),
            ("Connectors to named systems.", "Set up when you name your system. Today: an open API and a journal export with your account codes.", "Export a journal.", HO),
            ("Native iOS and Android apps.", "Native iOS and Android apps, on the App Store and Google Play, are coming. The product runs in a phone browser today.", "Open it on a phone browser.", CL),
        ]),
    ]


OBJ = [
    ("\u201cDo you hold certificates?\u201d", "No. Independent certification is planned. Today we offer the controls walk-through and your own security review."),
    ("\u201cWhat does it cost?\u201d", "These sheets quote no figures and compare none. Ask for a written proposal."),
    ("\u201cWhere is the native app?\u201d", "The product runs on any phone browser today; the App Store and Google Play apps are coming."),
    ("\u201cDoes it connect to our systems?\u201d", "An open API with signed webhooks and a journal export with your account codes are built. Connectors to named systems are included at handover."),
    ("\u201cYou are new.\u201d", "Yes. Judge it by what you can test: the 20-minute proof, the 30-minute test, and the working behind each figure."),
    ("\u201cWhere is it hosted?\u201d", "Your bank hosts it on its own server, under its own rules. The online demonstration is hosted for the demonstration only, with sample data."),
]


def reasons(g):
    page, top, foot, NOTE = g["page"], g["top"], g["foot"], g["NOTE"]
    n = 0
    secs = []
    for gname, items in reasons_data():
        cards = []
        for h, pr, sh, k in items:
            n += 1
            cls = "planned" if k == HO else ""
            cards.append(f'<div class="rs {cls}"><div class="rn">{n}</div><div><h3>{H(h)}</h3><p>{H(pr)}</p>'
                         f'<p class="show"><b>Show it:</b> {H(sh)} <span class="rt">{tag(k)}</span></p></div></div>')
        if gname.startswith("The full product"):
            secs.append(f'<div class="grp2"><h2>{H(gname)}</h2><div class="rgrid">{"".join(cards[:2])}</div></div>')
            secs.append(f'<div class="grp2"><h2>{H(gname)} (continued)</h2><div class="rgrid">{"".join(cards[2:])}</div></div>')
        else:
            secs.append(f'<div class="grp2"><h2>{H(gname)}</h2><div class="rgrid">{"".join(cards)}</div></div>')
    legend = (f'<p class="cap">{tag("BUILT")} shown in today\'s demonstration or tested in the code. '
              f'{tag("INCLUDED AT HANDOVER")} promised in the full product; not part of today\'s demonstration. '
              f'{tag("COMING LATER")} after handover; no date.</p>')
    p1 = f"""<section class="page">{top("Reasons")}
<p class="kick">For the salesman and the buyer</p>
<h1 class="m">{n} reasons to choose MubinFlow.</h1>
<p class="lead" style="margin-bottom:6px">Each reason is something the product does, with the click that shows it. The first two groups are what an IT manager and an auditor ask for.</p>
{legend}
{secs[0]}{secs[1]}
{foot(NOTE, "Page 1 of 3")}</section>"""
    p2 = f"""<section class="page">{top("Reasons")}
{secs[2]}{secs[3]}{secs[4]}
{foot(NOTE, "Page 2 of 3")}</section>"""
    ob = "".join(f'<div><h3>{H(q)}</h3><p>{H(a)}</p></div>' for q, a in OBJ)
    p3 = f"""<section class="page">{top("Reasons")}
{secs[5]}
<div class="objs"><h2 style="font-size:17px;margin:0">Six objections a bank raises, and honest answers</h2><div class="og">{ob}</div></div>
<p class="cap" style="margin-top:8px">Items marked Included at handover are not part of today\'s demonstration; the full scope is set in the agreement. No date is promised.</p>
{foot(NOTE, "Page 3 of 3")}</section>"""
    return page("MubinFlow: reasons", p1 + p2 + p3), n
