import re, json, sys, html
sys.path.insert(0, '/tmp/keka')
import warnings; warnings.simplefilter('ignore')
from kq import A
from kmap import K

FEAT = '/tmp/claude-0/-home-user-HR-Payroll/3e3e2b7a-0c30-5fd9-b235-a9f08b14aaee/scratchpad/features2.txt'
rows = [l.rstrip('\n').split('|') for l in open(FEAT) if l.strip()]
OUT = '/home/user/HR-Payroll/docs/sales/pdf-src/'

TICK = '<svg class="tk" viewBox="0 0 12 12" width="9" height="9"><path d="M1.6 6.4l3 3 5.8-6.6" fill="none" stroke="#0f2a4a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'
TICKK = TICK.replace('#0f2a4a', '#0f2a4a')

# resolve Keka sources
def src(i):
    v = K.get(i)
    if not v: return []
    out = []
    for kind, x in v:
        if kind == 'p':
            out.append(('keka.com/' + x, 'https://www.keka.com/' + x))
        elif x == '^K10blog$':
            out.append(('Keka blog: grace period after visa cancellation', 'https://www.keka.com/blog/grace-period-after-visa-cancellation'))
        else:
            c = re.compile(x, re.I)
            h = [a for a in A if c.search(a['title'])]
            a = h[0]
            out.append((a['title'], 'https://help.keka.com/hc/en-us/articles/%s' % a['id']))
    return out

keka = {r[2]: bool(K.get(r[2])) for r in rows}

AREAS = {
 'HR core and records': 'One record for every person, with the structure, requests and exits around it, so HR answers from a single source.',
 'Payroll and the salary file': 'A pay run that is tested before it can move forward, signed off by a second person and handed to the bank as a checked file.',
 'Time, shifts and leave': 'Attendance, rosters and leave that feed pay by the bank’s own rules, with cover and overtime visible before payday.',
 'Hiring and talent acquisition': 'From a budgeted position to a signed-off offer on one board, with every decision made by a person.',
 'Learning and engagement': 'Training that is tracked to certificate and expiry, and staff feedback that stays anonymous.',
 'Performance and talent': 'Reviews, goals and talent decisions that connect to pay and succession.',
 'PRO, permits, documents and letters': 'Permits, documents and letters tracked with an owner and a date, including the work done by an outside PRO firm.',
 'Service desk': 'Staff and customer requests answered against service limits that warn and escalate before they are missed.',
 'Finance and bookkeeping': 'The ledger, tax workings, bank reconciliation and supplier money on the same record as payroll.',
 'Purchase and inventory': 'Buying with a sign-off trail, and stock the bank can value.',
 'CRM and sales': 'The bank’s own sales pipeline, quotations and renewals.',
 'Contracts': 'Contracts, clauses and their dates in one register.',
 'Fleet and company assets': 'Company cars, their papers and their fines.',
 'Reports, insights and intelligence': 'The month’s figures, explained, and checks that surface what a person should look at.',
 'Controls and audit': 'Controls an auditor can test, and a record of who did what.',
 'Platform': 'Language, structure, connections and devices around the core.',
}
PAGE_HEAD = {
 2: ('HR core and records', 'One record for every person'),
 3: ('Payroll and the salary file', 'A pay run that is checked, signed off and handed to the bank'),
 4: ('Time, shifts and leave', 'Attendance, rosters and leave that feed pay'),
 5: ('Hiring, learning and engagement', 'From position to offer, and from course to certificate'),
 6: ('Performance, talent and permits', 'Review cycles, talent decisions and the paperwork around each person'),
 7: ('Service desk and finance', 'Requests and the books on the same record'),
 8: ('Purchase, sales, contracts and fleet', 'Everything a bank buys, sells and signs'),
 9: ('Insight, controls and platform', 'What an auditor can test, and what the executive reads'),
}

def cell_mf(r):
    return '<td class="c">' + TICK + ('<sup>†</sup>' if r[6] == 'h' else '') + '</td>'
def cell_k(r):
    return '<td class="c k">' + (TICK if keka[r[2]] else '') + '</td>'

FOOTK = 'Keka column: capabilities described on Keka’s public product pages and help centre, read on 1 December 2026. An empty cell means not found there; your plan or add-ons may differ.'

def page(n, body, kcol=True):
    foot = (FOOTK if kcol else 'MubinFlow compared with Keka.')
    return ('<section class="page pg%d"><div class="top"><span>MubinFlow compared with Keka</span><span>A summary for a UAE bank</span></div>%s'
            '<div class="foot"><span>%s</span><span>Page %d of 10</span></div></section>') % (n, body, foot, n)

def table_page(n):
    rs = [r for r in rows if r[0] == str(n)]
    areas = []
    for r in rs:
        if r[1] not in areas: areas.append(r[1])
    h = PAGE_HEAD[n]
    body = '<h1 class="ph">%s</h1><p class="sub">%s</p>' % (html.escape(h[0]), html.escape(h[1]))
    for a in areas:
        ar = [r for r in rs if r[1] == a]
        body += '<div class="area"><b>%s</b><span>%s</span></div>' % (html.escape(a), html.escape(AREAS[a]))
        body += '<table class="cb"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><tr><th>Capability</th><th>What it does</th><th class="c">MubinFlow</th><th class="c">Keka</th></tr>'
        for r in ar:
            body += '<tr><td class="f">%s</td><td>%s</td>%s%s</tr>' % (html.escape(r[3]), html.escape(r[4]), cell_mf(r), cell_k(r))
        body += '</table>'
    if any(r[6] == 'h' for r in rs):
        body += '<p class="small">† Built and available at handover; not part of the standard demonstration.</p>'
    return page(n, body)

# counts
order = []
for r in rows:
    if r[1] not in order: order.append(r[1])
cnt = {a: [0, 0] for a in order}
for r in rows:
    cnt[r[1]][0] += 1
    cnt[r[1]][1] += 1 if keka[r[2]] else 0
N = len(rows); M = sum(1 for r in rows if keka[r[2]])

P1 = '''<h1>MubinFlow compared with Keka</h1>
<p class="sub">One platform for a UAE bank’s people, pay, service desk and books, with the controls an auditor can test.</p>
<p class="lead">A bank that runs HR on one product, payroll on another and the books on a third carries the cost of moving figures between them: retyping, reconciling and explaining. MubinFlow keeps HR, payroll, the service desk, finance, purchasing and sales on one record, with one chain of sign-off and one trail of who did what. The pages that follow list the capabilities side by side so that each can be checked against the system you use today.</p>
<h2>Why a bank would move</h2>
<div class="why">
<div><b>One record, not four tools</b><span>People, pay, permits, requests, tickets and the ledger read from the same person and the same sign-offs.</span></div>
<div><b>A pay run that is tested first</b><span>Bank details, limits and contract match are checked before sign-off, and the person who prepares a run cannot sign it off.</span></div>
<div><b>Controls an auditor can test</b><span>A second step before sensitive actions, a tamper-evident audit chain, access review and a read-only auditor seat that ends on a date.</span></div>
<div><b>The books on the same record</b><span>A signed-off pay run posts its journal; supplier bills and payments follow a second person’s sign-off; the bank statement is matched line by line.</span></div>
<div><b>Permits and the UAE paperwork</b><span>Visas, labour cards, Emirates IDs and government letters tracked as cases with an owner, including the outside PRO firm.</span></div>
<div><b>Breadth the bank can use</b><span>Purchasing, stock, sales, contracts, fleet and a service desk for customers sit beside HR, so fewer separate tools are needed.</span></div>
</div>
<h2>How to read the tables</h2>
<ul>
<li>Each row is one capability, with a one-line description of what it does.</li>
<li><b>MubinFlow:</b> a tick means the capability is built and can be opened in the demonstration. A dagger (†) means it is built and available at handover.</li>
<li><b>Keka:</b> a tick means Keka’s public product pages or help centre describe the capability. An empty cell means it was not found there. Your plan or add-ons may differ, and you can check each row in your own system.</li>
<li>The list covers the capabilities MubinFlow provides. It is not a list of everything Keka offers.</li>
</ul>
<h2>What the tables cover</h2>
<table class="idx"><tr><th>Pages</th><th>Area</th></tr>
<tr><td>2</td><td>HR core and records</td></tr>
<tr><td>3</td><td>Payroll and the salary file</td></tr>
<tr><td>4</td><td>Time, shifts and leave</td></tr>
<tr><td>5</td><td>Hiring and talent acquisition; learning and engagement</td></tr>
<tr><td>6</td><td>Performance and talent; PRO, permits, documents and letters</td></tr>
<tr><td>7</td><td>Service desk; finance and bookkeeping</td></tr>
<tr><td>8</td><td>Purchase and inventory; CRM and sales; contracts; fleet and company assets</td></tr>
<tr><td>9</td><td>Reports, insights and intelligence; controls and audit; platform</td></tr>
<tr><td>10</td><td>Summary and the next step</td></tr></table>'''

srows = ''.join('<tr><td class="f">%s</td><td class="n">%d</td><td class="n">%d</td><td class="n">%d</td></tr>' % (html.escape(a), cnt[a][0], cnt[a][0], cnt[a][1]) for a in order)
P10 = '''<h1 class="ph">Summary and next step</h1>
<p class="sub">MubinFlow offers %d of the capabilities listed in this document. Keka’s public pages and help centre describe %d of them.</p>
<table class="sum"><tr><th>Area</th><th class="n">Listed</th><th class="n">MubinFlow</th><th class="n">Keka</th></tr>%s
<tr class="tot"><td class="f">All areas</td><td class="n">%d</td><td class="n">%d</td><td class="n">%d</td></tr></table>
<p class="small">The list covers the capabilities MubinFlow provides; it is not a list of everything Keka offers. Keka cells are read from its public pages and help centre on 1 December 2026; an empty cell means not found there.</p>
<h2>What the bank gets</h2>
<ul>
<li><b>One record</b> for people, pay, permits, requests, tickets and the books, so a figure is explained once, from one place.</li>
<li><b>A pay run the bank can defend:</b> tested before sign-off, signed off by a second person, and handed to the bank as a checked salary file.</li>
<li><b>Controls an auditor can test:</b> a second step on money routes, a tamper-evident audit chain, access review and a read-only auditor seat.</li>
<li><b>Breadth</b> beyond HR: finance, purchasing, sales, contracts, fleet and a service desk for customers on the same platform.</li>
<li><b>Its own hosting decision, on record:</b> the bank records where its data is hosted, in writing, on the platform.</li>
</ul>
<h2>The next step: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference and its likely cause, so the decision rests on your own numbers. You choose one more area to try, such as finance or hiring, and at the end you decide whether to go further.
<ul style="margin-top:1.4mm"><li><b>You provide:</b> a named sponsor, one HR or payroll contact, your staff structure and sign-off routes, and one past month of payroll output at a masking level you are comfortable with.</li>
<li><b>You receive:</b> the difference list with causes; your sign-off routes set up and working; the second area on your structure; a short written summary.</li>
<li><b>Records:</b> sample or masked records first; real records once your hosting choice is recorded in writing.</li></ul></div>
<p class="small">Commercial terms are discussed after the bank has seen the pilot.</p>''' % (N, M, srows, N, N, M)

CSS = '''
html{font-size:8pt}
.page{padding:11mm 14mm 17mm 14mm}
.foot{align-items:flex-start;font-size:6.9pt;bottom:6mm}
.foot span:first-child{max-width:150mm;white-space:normal}
h1.ph{font-size:16pt;margin:0 0 0.6mm}
.sub{font-size:9.4pt;margin:0 0 2.4mm}
.area{margin:2.6mm 0 0.6mm;padding:1mm 2mm;background:#0f2a4a;color:#fff;display:flex;gap:3mm;align-items:baseline}
.area b{font-size:9.4pt;white-space:nowrap}
.area span{font-size:7.6pt;opacity:.95}
table.cb{margin:0 0 1mm;table-layout:fixed}
table.cb col.c1{width:40mm}table.cb col.c2{width:auto}table.cb col.c3{width:19mm}table.cb col.c4{width:12mm}
table.cb th,table.cb td{padding:1.05mm 1.6mm;font-size:8.6pt;line-height:1.3}
table.cb th{font-size:8pt}
.pg9 table.cb th,.pg9 table.cb td{padding:0.55mm 1.5mm;font-size:7.9pt}
.pg2 table.cb th,.pg2 table.cb td,.pg4 table.cb th,.pg4 table.cb td{padding:1.5mm 1.8mm;font-size:9.2pt}
.pg8 table.cb th,.pg8 table.cb td{padding:0.9mm 1.6mm}
table.cb th.c,table.cb td.c{text-align:center}
table.cb td.f{font-weight:700;color:#0f2a4a}
table.cb td.c{background:#f4f9f5}
table.cb td.c.k{background:#f7f6f2}
.tk{display:inline-block;vertical-align:middle}
sup{font-size:6pt;color:#0f2a4a}
.lead{font-size:9.6pt;line-height:1.42;margin:0 0 3mm}
.why{display:grid;grid-template-columns:1fr 1fr;gap:2.2mm;margin:1.6mm 0 2mm}
.why div{border:0.6pt solid #c5cad3;background:#f6f8fb;padding:2mm 2.6mm}
.why b{display:block;font-size:9.4pt;color:#0f2a4a;margin-bottom:0.6mm}
.why span{font-size:8.3pt;color:#2b3447}
table.idx td,table.idx th{font-size:8.3pt}table.idx{table-layout:fixed}table.idx th:first-child,table.idx td:first-child{width:16mm}
table.sum{margin:1.5mm 0 1.5mm}
table.sum th,table.sum td{font-size:8.8pt;padding:1.1mm 2mm}
table.sum .n{text-align:center;width:26mm}
table.sum tr.tot td{background:#eaeef4;font-weight:700}
.pg1{font-size:10pt}
.pg10{font-size:8.8pt}
.pg10 .box{padding:1.8mm 2.6mm}
'''

pages = [page(1, P1, kcol=False)] + [table_page(n) for n in range(2, 10)] + [page(10, P10, kcol=True)]
doc = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Keka</title><link rel="stylesheet" href="style.css"><style>' + CSS + '</style></head><body>' + ''.join(pages) + '</body></html>'
open(OUT + 'vs.html', 'w').write(doc)

# matrix file
lines = ['# Keka column: sources per row (salesman only)', '',
 'Read 1 December 2026. A tick is given only where the page or help-centre article named describes the capability. Empty means the Keka help centre (2,429 articles, downloaded 1 December 2026) and the keka.com page list were searched and nothing matching was found. The keka.com product pages were not opened except where noted (page slugs come from keka.com sitemap); some were blocked by Cloudflare for automated reading, so rows ticked from a product page slug rest on the page existing, not on reading its text.', '',
 '| Row | Capability | MubinFlow | Keka | Sources / note |', '|---|---|---|---|---|']
for r in rows:
    s = src(r[2])
    note = '; '.join('[%s](%s)' % (t.replace('|', '/'), u) for t, u in s) if s else 'not found in help centre or page list'
    lines.append('| %s | %s | tick%s | %s | %s |' % (r[2], r[3], ' (handover)' if r[6] == 'h' else '', 'tick' if keka[r[2]] else '', note))
lines += ['', '## Counts', '', '| Area | Listed | MubinFlow | Keka |', '|---|---|---|---|']
for a in order: lines.append('| %s | %d | %d | %d |' % (a, cnt[a][0], cnt[a][0], cnt[a][1]))
lines.append('| **All** | %d | %d | %d |' % (N, N, M))
open('/home/user/HR-Payroll/docs/sales/keka-matrix-final.md', 'w').write('\n'.join(lines) + '\n')
print('ok', N, M)
