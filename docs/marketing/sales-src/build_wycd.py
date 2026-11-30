"""Build MubinFlow-What-You-Can-Do (HTML) into sales-src/build/wycd.html.

Run from the repository root: python3 docs/marketing/sales-src/build_wycd.py
Then: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers nice -n 10 node docs/marketing/sales-src/render.cjs wycd
"""
import html
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import wycd_data as D  # noqa: E402

OUT = os.path.join(HERE, "build")
os.makedirs(OUT, exist_ok=True)
N = 8
FOOT = ("Sample data: Zarqan Demo Bank is fictional. Items marked at handover are not part of today's "
        "demonstration; the full scope is set in the agreement.")


def H(s):
    return html.escape(s, quote=False)


def top(label):
    return f'<div class="top"><img src="../wordmark-ink.svg" alt="MubinFlow"><span>{H(label)}</span></div>'


def foot(i, extra=""):
    return f'<div class="foot"><span>{H(extra + FOOT)}</span><span>Page {i} of {N}</span></div>'


def mk(tag):
    return {"H": '<span class="mk h">at handover</span>', "L": '<span class="mk l">coming later</span>'}.get(tag, "")


CK = '<svg class="ck" viewBox="0 0 16 16" aria-label="yes"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>'


def cell(v):
    return f'<td class="c">{CK if v else "–"}</td>'


def card(q, a, t, a2, t2):
    more = f'<p class="a2">{H(a2)} {mk(t2)}</p>' if a2 else ""
    return (f'<div class="qc"><h3>{H(q)}</h3><p class="a">{H(a)} {mk(t)}</p>{more}</div>')


def cards(lst):
    return '<div class="qg">' + "".join(card(*x) for x in lst) + "</div>"


def day(title, steps):
    rows = "".join(f'<li><b>{H(k)}.</b> {H(v)}</li>' for k, v in steps)
    return f'<div class="day"><p class="hd">{H(title)}</p><ol>{rows}</ol></div>'


def pg(i, label, body, extra=""):
    return f'<section class="page" id="p{i}">{top(label)}{body}{foot(i, extra)}</section>'


half = (len(D.STAFF) + 1) // 2
pages = []

# 1 cover
pages.append(pg(1, "What you can do", f'''
<p class="kick">For general managers and HR managers</p>
<h1>Everything your people team does, in one place.</h1>
<p class="lead">MubinFlow brings the daily jobs of a people team into one app: hiring, records, leave, attendance, pay,
letters, visas, reviews, expenses and reports. Your staff ask for things in their own portal. Your managers sign off from
one list. Your GM sees what matters and signs knowing what is in it. Nothing is typed twice.</p>
<h2 class="dh">A day with MubinFlow</h2>
<div class="days">{day("The general manager", D.GM_DAY)}{day("The HR manager", D.HR_DAY)}</div>
<div class="pro"><p class="hd">Our headline</p>
<h2>From an expiring visa to a paid PRO invoice, without one phone call.</h2>
<p>HR presses Send to PRO. The PRO gets a link to that one case, adds a quotation and comments, and HR decides, with a timeline and reminders.</p>
<p>A PRO request is traced from the day HR raises it to the day the PRO is paid and invoices, on one reference. <span class="mk h">at handover</span></p></div>
<div class="inside"><div><b>{len(D.STAFF)}</b><span>everyday jobs your staff can do, asked as plain questions</span></div>
<div><b>{len(D.MANAGER) + len(D.HR)}</b><span>jobs for managers and HR</span></div>
<div><b>{sum(len(r) for g, r in D.REPORTS)}</b><span>reports and dashboards, compared with the others</span></div></div>
'''))

legend = ('<p class="legend"><b>How to read this.</b> No marker: ready to show today. '
          '<span class="mk h">at handover</span> included in the full product, not part of today\'s demonstration. '
          '<span class="mk l">coming later</span> the store apps, no date.</p>')

pages.append(pg(2, "Can my staff...?", f'''
<p class="kick">The staff portal</p><h1 class="m">Can my staff...?</h1>
<p class="lead">Questions a manager asks, with the one-line answer.</p>{legend}{cards(D.STAFF[:half])}'''))
pages.append(pg(3, "Can my staff...?", f'''
<p class="kick">The staff portal, continued</p>{cards(D.STAFF[half:])}'''))
pages.append(pg(4, "Can my manager...?", f'''
<p class="kick">Managers and HR</p><h1 class="m">Can my manager...? Can HR...?</h1>
<p class="lead">Sign-offs, cover, hiring and the PRO, without the chasing.</p>
{cards(D.HR + D.MANAGER)}
<div class="pro"><p class="hd">Our headline</p><h2>From an expiring visa to a paid PRO invoice, without one phone call.</h2>
<p>The PRO sees only that employee's case: no salary, no bank account, no full ID number. The quotation, HR's decision, the timeline and the case PDF are built today. Payment to the PRO and the invoice on the same reference are included at handover. <span class="mk h">at handover</span> MubinFlow does not file anything with any authority; the PRO does that work.</p></div>'''))

# 5 reports list
rg = "".join(
    f'<div class="rgp"><h3>{H(g)}</h3><ul>' + "".join(f'<li><b>{H(n)}.</b> {H(d)}</li>' for n, d in r) + "</ul></div>"
    for g, r in D.REPORTS)
pages.append(pg(5, "Reports", f'''
<p class="kick">What a manager sees</p><h1 class="m">What reports does a manager get?</h1>
<p class="lead">{sum(len(r) for g, r in D.REPORTS)} reports and dashboards, listed in plain names. The GM sees a few more than HR.</p>
<div class="rgs">{rg}</div>'''))

# 6 report grid
rows = "".join(f'<tr><td>{H(n)}</td>{cell(b)}{cell(k)}{cell(z)}<td class="c us">{CK}{mk(t if t == "H" else "")}</td></tr>'
               for n, b, k, z, t in D.RGRID)
only = "".join(f'<li><b>{H(a)}</b> {H(b)}</li>' for a, b in D.ONLY)
pages.append(pg(6, "Reports compared", f'''
<p class="kick">Reports compared with the others</p><h1 class="m">Report by report, side by side.</h1>
<table class="cmp"><tr><th>What the report tells you</th><th class="c">Bayzat</th><th class="c">Keka</th><th class="c">Zoho</th><th class="c us">MubinFlow</th></tr>{rows}</table>
<p class="cap">A tick means the vendor documents it in the pages we read. A dash means we did not find it in the pages we read (30 Nov 2026).</p>
<div class="only"><p class="hd">Reports we did not find in the pages we read</p><ul>{only}</ul></div>''',
                "A dash means we did not find it in the pages we read (30 Nov 2026). "))

# 7 everyday grid
rows = "".join(f'<tr><td>{H(n)}</td>{cell(b)}{cell(k)}{cell(z)}<td class="c us">{CK}{mk(t if t == "H" else "")}</td></tr>'
               for n, b, k, z, t in D.GRID)
pages.append(pg(7, "Everything in one place", f'''
<p class="kick">Everything in one place</p><h1 class="m">The everyday jobs, side by side.</h1>
<table class="cmp"><tr><th>What you can do</th><th class="c">Bayzat</th><th class="c">Keka</th><th class="c">Zoho</th><th class="c us">MubinFlow</th></tr>{rows}</table>
<p class="cap">A tick means the vendor documents it in the pages we read. A dash means we did not find it in the pages we read (30 Nov 2026).
Phone: it works in the phone's browser today; the store apps are coming later.</p>'''))

feel = "".join(f'<div><h3>{H(a)}</h3><p>{H(b)}</p></div>' for a, b in D.FEEL)
why = "".join(f'<div class="rs"><div class="rn">{i}</div><div><h3>{H(a)}</h3><p>{H(b)}{mk("H") if a.startswith("Set up") else ""}</p></div></div>'
              for i, (a, b) in enumerate(D.WHY, 1))
ho = "".join(f'<li>{H(x)}</li>' for x in D.HANDOVER)
pages.append(pg(8, "Why MubinFlow", f'''
<p class="kick">What it feels like</p><h1 class="m">Calm mornings. Clear answers.</h1>
<div class="feel">{feel}</div>
<h2 class="dh">Why teams choose MubinFlow</h2><div class="whys">{why}</div>
<div class="hov"><p class="hd">Included at handover</p><ul>{ho}</ul><p class="cap">Native iOS and Android apps follow later.</p></div>
<div class="contact"><div><h2>Talk to us</h2><p class="g" style="margin:0">See your own day in MubinFlow, on sample data.</p></div>
<div class="f"><div><b>Name</b></div><div><b>Phone</b>+971 ·· ··· ····</div><div><b>Email</b>name@company.ae</div></div></div>'''))

doc = ('<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow: what you can do</title>'
       '<link rel="stylesheet" href="../sales.css"><link rel="stylesheet" href="../wycd.css"></head><body>'
       + "".join(pages) + "</body></html>")
bad = [w for w in [r"\bapprov", r"complian", r"certif", r"\bsecure", r"\blegal", r"\bprice", r"\bAPI\b", r"\bSIF\b", r"IBAN", r"hash", r"webhook",
                    r"wellbeing", r"charity", r"giving", r"brokerage", r"\b20\d\d\b(?<!2026)"] if re.search(w, re.sub(r"<[^>]+>", " ", doc), re.I)]
open(os.path.join(OUT, "wycd.html"), "w").write(doc)
nab = len(D.STAFF) + len(D.MANAGER) + len(D.HR)
allq = D.STAFF + D.MANAGER + D.HR
today = sum(1 for x in allq if x[2] == "")
print("questions", nab, "today-lead", today, "handover/later lead", nab - today, "reports", sum(len(r) for g, r in D.REPORTS), "banned hits", bad)
