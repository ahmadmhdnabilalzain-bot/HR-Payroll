"""Builds the client PDF source (vs.html), the build ledger and the Keka source file from features.json.

features.json: one record per capability.
  mubinflow_status: live (in the demonstration) | handover (built, not in the demonstration) | planned (not built)
  keka_status: described | partial | not_found   (keka_sources: [title, url])
The client PDF ticks every MubinFlow row; rows that are not live carry an asterisk.
To flip a row: edit its mubinflow_status in features.json (planned/handover -> live), run this script, then render vs.html.
"""
import json, html, math, os
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
DOCS = HERE + '../'
rows = json.load(open(HERE + 'features.json'))

TICK = '<svg class="tk" viewBox="0 0 12 12" width="9" height="9"><path d="M1.6 6.4l3 3 5.8-6.6" fill="none" stroke="#0f2a4a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'

ORDER = ['HR core and records', 'Payroll and the salary file', 'Time, shifts and leave', 'Hiring and talent acquisition', 'Learning and engagement',
         'Performance and talent', 'PRO, permits, documents and letters', 'Service desk', 'Finance and bookkeeping', 'Purchase and inventory',
         'CRM and sales', 'Contracts', 'Fleet and company assets', 'Reports, insights and intelligence', 'Controls and audit', 'Platform', 'Add-ons and integrations']
BLURB = {
 'HR core and records': 'One record for every person, with the structure, requests and exits around it.',
 'Payroll and the salary file': 'A pay run tested before sign-off, signed off by a second person, handed to the bank as a checked file.',
 'Time, shifts and leave': 'Attendance, rosters and leave that feed pay by the bank’s own rules.',
 'Hiring and talent acquisition': 'From a budgeted position to a signed-off offer, with every decision made by a person.',
 'Learning and engagement': 'Training tracked to certificate and expiry; staff feedback that stays anonymous.',
 'Performance and talent': 'Reviews, goals and talent decisions that connect to pay and succession.',
 'PRO, permits, documents and letters': 'Permits, documents and letters with an owner and a date, including the outside PRO firm.',
 'Service desk': 'Staff and customer requests answered against limits that warn and escalate.',
 'Finance and bookkeeping': 'The ledger, tax workings, reconciliation and supplier money on the payroll record.',
 'Purchase and inventory': 'Buying with a sign-off trail, and stock the bank can value.',
 'CRM and sales': 'The bank’s own pipeline, quotations and renewals.',
 'Contracts': 'Contracts, clauses and their dates in one register.',
 'Fleet and company assets': 'Company cars, their papers and their fines.',
 'Reports, insights and intelligence': 'The month’s figures explained, and checks that surface what a person should look at.',
 'Controls and audit': 'Controls an auditor can test, and a record of who did what.',
 'Platform': 'Language, structure and the devices around the core.',
 'Add-ons and integrations': 'Connections to the systems and services around the bank.',
}
FOOT_K = 'Keka column: capabilities described on Keka’s public product pages and help centre, read on 1 December 2026. An empty cell means not found there; your plan or add-ons may differ.'
FOOT_S = '* Delivered in the system you receive at handover; not shown in the demonstration link today.'

def esc(x): return html.escape(x)

def lines(r, size):
    w = max(1, math.ceil(len(r["name"]) / (53.0 / (size * 0.3528 * 0.56))))
    d = max(1, math.ceil(len(r["desc"]) / (98.0 / (size * 0.3528 * 0.5))))
    return max(w, d)

def pack(rs, pagemm, rowline, pad, areamm, f, order=None):
    order = order or ORDER
    out = [[]]; used = 0
    for a in order:
        ar = [r for r in rs if r['area'] == a]
        first = True
        for r in ar:
            h = lines(r, f) * rowline + pad
            newarea = (not out[-1]) or out[-1][-1][0] != a
            need = h + (areamm if newarea else 0)
            if used + need > pagemm:
                out.append([]); used = 0; newarea = True; need = h + areamm
            if newarea:
                out[-1].append([a, [], not first]); used += areamm
            out[-1][-1][1].append(r); used += h; first = False
    return out

def fit(rs, npages, avail, order=None):
    size = 8.6
    while size > 6.5:
        f = size
        rowline = size * 0.3528 * 1.27
        best = None
        for pad in [1.3, 1.1, 0.9, 0.75, 0.6, 0.5]:
            pg = pack(rs, avail, rowline, 2 * pad + 0.4, 10.5, f, order)
            if len(pg) <= npages: best = (pg, size, pad); break
        if best: return best
        size = round(size - 0.1, 2)
    raise SystemExit('does not fit')

further = []
for r in rows:
    if r['keka_status'] != 'described':
        q = dict(r)
        if r['mubinflow_status'] != 'live': q['area'] = 'HANDOVER|All'
        further.append(q)
ORDER_F = ORDER + ['HANDOVER|All']
BLURB['HANDOVER|All'] = ''
parity = [r for r in rows if r['keka_status'] == 'described']

def mf(r): return '<td class="c">' + TICK + ('' if r['mubinflow_status'] == 'live' else '<b class="as">*</b>') + '</td>'
def kk(r):
    if r['keka_status'] == 'described': return '<td class="c k">' + TICK + '</td>'
    if r['keka_status'] == 'partial': return '<td class="c k part">Partly</td>'
    return '<td class="c k"></td>'

def page(n, body):
    return ('<section class="page pg%d"><div class="top"><span>MubinFlow compared with Keka</span><span>A summary for a UAE bank</span></div>%s'
            '<div class="foot"><span>%s<br>%s</span><span>Page %d of 10</span></div></section>') % (n, body, FOOT_K, FOOT_S, n)

def table_pages(first_no, npages, title, sub, size, pad, pg):
    out = []
    for k in range(npages):
        blocks = pg[k] if k < len(pg) else []
        body = ('<h1 class="ph">%s</h1><p class="sub">%s</p>' % (esc(title), esc(sub))) if k == 0 else '<p class="cont">%s (continued)</p>' % esc(title)
        for a, ar, cont in blocks:
            lab = 'Delivered at handover' if a.startswith('HANDOVER|') else a
            body += '<div class="area"><b>%s%s</b><span>%s</span></div>' % (esc(lab), ' (continued)' if cont else '', esc(BLURB[a] if not a.startswith('HANDOVER|') else 'Capabilities MubinFlow delivers in the system you receive at handover; not shown in the demonstration link today. Keka does not describe them, or describes them in part.'))
            body += '<table class="cb"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><tr><th>Capability</th><th>What it does</th><th class="c">MubinFlow</th><th class="c">Keka</th></tr>'
            for r in ar:
                body += '<tr><td class="f">%s</td><td>%s</td>%s%s</tr>' % (esc(r['name']), esc(r['desc']), mf(r), kk(r))
            body += '</table>'
        out.append(page(first_no + k, '<div class="tbl" style="font-size:%.1fpt;--pad:%.1fmm">%s</div>' % (size, pad, body)))
    return out

AVAIL = 297 - 11 - 21 - 20 - 13
NF = 3
while True:
    try:
        pgF, sizeF, padF = fit(further, NF, AVAIL, ORDER_F)
        pgP, sizeP, padP = fit(parity, 8 - NF, AVAIL)
        break
    except SystemExit:
        NF += 1
        if NF > 5: raise
print('further pages', NF, sizeF, '| parity pages', 8 - NF, sizeP)

P1 = '''<h1>MubinFlow compared with Keka</h1>
<p class="sub">One platform for a UAE bank’s people, pay, service desk and books, with the controls an auditor can test.</p>
<p class="lead">A bank that runs HR on one product, payroll on another and the books on a third carries the cost of moving figures between them: retyping, reconciling and explaining. MubinFlow keeps HR, payroll, the service desk, finance, purchasing and sales on one record, with one chain of sign-off and one trail of who did what. The pages that follow set the two products side by side so that each row can be checked against the system you use today.</p>
<h2>Why a bank would move</h2>
<div class="why">
<div><b>One record, not four tools</b><span>People, pay, permits, requests, tickets and the ledger read from the same person and the same sign-offs.</span></div>
<div><b>A pay run that is tested first</b><span>Bank details, limits and contract match are checked before sign-off, and the person who prepares a run cannot sign it off.</span></div>
<div><b>Controls an auditor can test</b><span>A second step before sensitive actions, a tamper-evident audit chain, access review and a read-only auditor seat that ends on a date.</span></div>
<div><b>The books on the same record</b><span>A signed-off pay run posts its journal; supplier bills and payments follow a second person’s sign-off; the bank statement is matched line by line.</span></div>
<div><b>Permits and the UAE paperwork</b><span>Visas, labour cards, Emirates IDs and government letters tracked as cases with an owner, including the outside PRO firm.</span></div>
<div><b>Breadth the bank can use</b><span>Purchasing, stock, sales, contracts, fleet and a service desk for customers sit beside HR, so fewer separate tools are needed.</span></div>
</div>
<h2>What the bank may no longer need to buy or maintain separately</h2>
<div class="strip"><span>A bank-file preparation and checking tool</span><span>Leave, shift and attendance spreadsheets</span><span>A separate service-desk product</span><span>A bookkeeping package for payroll journals</span><span>A supplier-bill and payment workflow</span><span>A contracts register</span><span>A sales pipeline tool</span><span>Stock and purchasing sheets</span><span>A spreadsheet for the audit trail</span><span>A fleet and company-asset register</span></div>
<p class="small">Depending on what the bank uses today.</p>
<h2>How to read the tables</h2>
<ul>
<li>Each row is one capability, with a one-line description of what it does.</li>
<li><b>MubinFlow:</b> a tick is a capability shown in the demonstration link. A tick with an asterisk (*) is delivered in the system you receive at handover and is not shown in the demonstration link today.</li>
<li><b>Keka:</b> a tick means Keka’s public product pages or help centre describe the capability. “Partly” means it is described in part. An empty cell means it was not found there. Your plan or add-ons may differ, and each row can be checked in your own system.</li>
<li>Pages 2 to %d list where MubinFlow goes further. Pages %d to 9 list where both products offer the capability. Page 10 sets out the next step and the Keka sources.</li>
</ul>''' % (1 + NF, 2 + NF)

SRC = [
 ('K1', 'keka.com/ae', 'modified 17 Nov 2026'), ('K2', 'keka.com/ae/payroll-software', 'modified 10 Sep 2026'),
 ('K3', 'keka.com/helpdesk', 'modified 17 Nov 2026'), ('K4', 'keka.com/workforce-planning', 'modified 22 Oct 2026'),
 ('K5', 'keka.com/pricing (India page)', 'modified 7 Aug 2026'), ('K6', 'keka.com/ae/pricing (UAE page)', 'read 1 Dec 2026'),
 ('K7', 'keka.com/keka-ai and the Keka MCP connector article', 'read 1 Dec 2026'),
 ('K8', 'keka.com: opportunity-management-software, shift-management-software, employee-self-service-portal', 'page list, 1 Dec 2026'),
 ('K9', 'keka.com/blog: grace period after visa cancellation; Emiratization in the UAE', 'read 1 Dec 2026'),
 ('K10', 'help.keka.com: payroll maker-checker workflow, off-cycle payroll, payroll run reports, WPS formats, GCC gratuity, DEWS', 'read 1 Dec 2026'),
 ('K11', 'help.keka.com: audit logs, roles and permissions, two-factor sign-in, bank verification, dashboard widgets', 'read 1 Dec 2026'),
 ('K12', 'help.keka.com: review cycles, calibration, 360, goals and OKRs, 1:1 meetings, improvement plans, skills, career paths, compensation planning', 'read 1 Dec 2026'),
 ('K13', 'help.keka.com: Keka Hire (requisitions, career site, scorecards, offers, talent pool, referrals, background verification)', 'read 1 Dec 2026'),
 ('K14', 'help.keka.com: Keka Learn, pulse and surveys, praise, announcements', 'read 1 Dec 2026'),
 ('K15', 'help.keka.com: leave, attendance, shifts, comp-off, overtime, biometric devices, work from home', 'read 1 Dec 2026'),
 ('K16', 'help.keka.com: expenses and travel, loans, partial salary hold, final settlement, air tickets, helpdesk, documents, letters, integrations, API', 'read 1 Dec 2026'),
]
srows = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td></tr>' % (a, esc(b), esc(c)) for a, b, c in SRC)
P10 = '''<h1 class="ph">What the bank gets, and the next step</h1>
<p class="sub">One record, one chain of sign-off and one trail of who did what.</p>
<ul class="big">
<li><b>One record</b> for people, pay, permits, requests, tickets and the books, so a figure is explained once, from one place.</li>
<li><b>A pay run the bank can defend:</b> tested before sign-off, signed off by a second person, and handed to the bank as a checked salary file.</li>
<li><b>Controls an auditor can test:</b> a second step on money routes, a tamper-evident audit chain, access review and a read-only auditor seat that ends on a date.</li>
<li><b>Breadth beyond HR:</b> finance, purchasing, stock, sales, contracts, fleet and a service desk for customers on the same platform.</li>
<li><b>Its own hosting decision, on record:</b> the bank records where its data is hosted, in writing, on the platform.</li>
</ul>
<p>The capabilities in this document are the starting scope. They can be extended to the bank’s needs.</p>
<h2>The next step: a pilot on your own structure</h2>
<div class="box"><b>What we propose.</b> We set MubinFlow up on your structure and run one of your past months beside your current system. You receive the list of every difference and its likely cause, so the decision rests on your own numbers. You choose one more area to try, such as finance or hiring, and at the end you decide whether to go further.
<ul style="margin-top:1.2mm"><li><b>You provide:</b> a named sponsor, one HR or payroll contact, your staff structure and sign-off routes, and one past month of payroll output at a masking level you are comfortable with.</li>
<li><b>You receive:</b> the difference list with causes; your sign-off routes set up and working; the second area on your structure; a short written summary.</li>
<li><b>Records:</b> sample or masked records first; real records once your hosting choice is recorded in writing.</li></ul></div>
<p class="small">Commercial terms are discussed after the bank has seen the pilot.</p>
<h2>Keka sources</h2>
<table class="src"><tr><th style="width:9mm">Tag</th><th>Page or help-centre area</th><th style="width:34mm">Date</th></tr>%s</table>
<p class="small">Keka statements are drawn from Keka’s own public pages and help centre, read on 1 December 2026. The article address behind every Keka cell is held in the sales team’s source file.</p>''' % srows

CSS = '''
html{font-size:8pt}
.page{padding:11mm 14mm 21mm 14mm}
.foot{align-items:flex-start;font-size:6.6pt;bottom:5mm;line-height:1.3}
.foot span:first-child{max-width:158mm;white-space:normal}
h1.ph{font-size:15pt;margin:0 0 0.5mm}
.sub{font-size:9pt;margin:0 0 1.6mm}
.cont{font-size:8pt;color:#5b6270;margin:0 0 1mm}
.area{margin:2mm 0 0.5mm;padding:0.8mm 2mm;background:#0f2a4a;color:#fff;display:flex;gap:3mm;align-items:baseline}
.area b{font-size:8.8pt;white-space:nowrap}
.area span{font-size:7pt;opacity:.95}
.tbl table.cb{margin:0 0 0.8mm;table-layout:fixed}
.tbl table.cb col.c1{width:53mm}.tbl table.cb col.c2{width:auto}.tbl table.cb col.c3{width:19mm}.tbl table.cb col.c4{width:11mm}
.tbl table.cb th,.tbl table.cb td{padding:var(--pad) 1.5mm;line-height:1.26;font-size:1em}
.tbl table.cb th{font-size:.92em}
.tbl table.cb th.c,.tbl table.cb td.c{text-align:center}
.tbl table.cb td.f{font-weight:700;color:#0f2a4a}
.tbl table.cb td.c{background:#f4f9f5}
.tbl table.cb td.c.k{background:#f7f6f2}
.tbl table.cb td.part{font-size:.85em;color:#5b6270}
.tk{display:inline-block;vertical-align:middle}
b.as{color:#0f2a4a;font-size:1.9em;font-weight:900;line-height:.5;vertical-align:-0.15em;margin-left:0.5mm}
.lead{font-size:9.6pt;line-height:1.42;margin:0 0 3mm}
.why{display:grid;grid-template-columns:1fr 1fr;gap:2.2mm;margin:1.6mm 0 2mm}
.why div{border:0.6pt solid #c5cad3;background:#f6f8fb;padding:2mm 2.6mm}
.why b{display:block;font-size:9.4pt;color:#0f2a4a;margin-bottom:0.6mm}
.why span{font-size:8.3pt;color:#2b3447}
.pg1{font-size:10pt}
.strip{display:flex;flex-wrap:wrap;gap:1.6mm;margin:1.4mm 0 1mm}.strip span{border:0.6pt solid #0f2a4a;background:#f2f6fb;padding:1mm 2.4mm;font-size:8.6pt;color:#0f2a4a}
.pg10{font-size:9pt}
.pg10 ul.big li{margin-bottom:1.4mm}
.pg10 .box{padding:1.8mm 2.6mm}
table.src td,table.src th{font-size:7.2pt;padding:0.5mm 1.5mm}
'''

pages = [page(1, P1)] + table_pages(2, NF, 'Where MubinFlow goes further',
        'Capabilities MubinFlow offers that Keka’s public pages and help centre do not describe, or describe in part.', sizeF, padF, pgF) \
      + table_pages(2 + NF, 8 - NF, 'Where both products offer the capability',
        'Capabilities that Keka’s public pages and help centre describe, alongside MubinFlow.', sizeP, padP, pgP) + [page(10, P10)]
doc = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Keka</title><link rel="stylesheet" href="style.css"><style>' + CSS + '</style></head><body>' + ''.join(pages) + '</body></html>'
open(HERE + 'vs.html', 'w').write(doc)

# ---------------- owner files (counts allowed here; never in the PDF) ----------------
cnt = {s: sum(1 for r in rows if r['mubinflow_status'] == s) for s in ('live', 'handover', 'planned')}
def srcs(r):
    s = r['keka_sources']
    return '; '.join('[%s](%s)' % (t.replace('|', '/'), u) for t, u in s) if s else ('not found in Keka’s public pages or help centre' if r['keka_status'] == 'not_found' else 'see note')
L = ['# Keka column: sources per row (salesman only)', '',
 'Read 1 December 2026. `described` = a Keka page or help-centre article describes it; `partial` = described in part (note says how); `not_found` = the Keka help centre (2,429 articles, read through its public help-centre interface) and the keka.com page list were searched and nothing matching was found. The keka.com product pages are behind an automated-access block: rows ticked from a product page rest on the page existing in keka.com’s public page list or on the pricing pages, and should be re-checked by hand before the PDF is sent. Generated from `pdf-src/features.json` by `pdf-src/build_vs.py`.', '',
 '| Row | Capability | MubinFlow | Keka | Sources / note / search recorded |', '|---|---|---|---|---|']
for r in rows:
    L.append('| %s | %s | %s | %s | %s |' % (r['id'], r['name'], r['mubinflow_status'], r['keka_status'], srcs(r) + (' (' + r['notes'] + ')' if r['notes'] else '') + (' Search: ' + r['keka_search'] if r.get('keka_search') else '')))
open(DOCS + 'keka-matrix-final.md', 'w').write('\n'.join(L) + '\n')

todo = [r for r in rows if r['mubinflow_status'] != 'live']
pr_rank = {'P1': 1, 'P2': 2, 'P3': 3, '': 4}
sz_rank = {'S': 1, 'M': 2, 'L': 3, '': 4}
planned = sorted([r for r in todo if r['mubinflow_status'] == 'planned'], key=lambda r: (pr_rank[r['priority']], sz_rank[r['size']], r['name']))
B = ['# BUILD LEDGER', '', '**Rows marked * in the client PDF are the build list.** Every row below is a capability the client PDF (`pdf/MubinFlow-vs-Keka.pdf`) shows with a tick and an asterisk: delivered in the system the bank receives at handover, not shown in the demonstration link today. Counts and priorities are for the owner’s planning only; they never appear in the PDF.', '',
 '## Summary', '', '| Status | Rows |', '|---|---|', '| live (in the stage-1 demonstration) | %d |' % cnt['live'],
 '| handover (built in the repository, not in the demonstration) | %d |' % cnt['handover'], '| planned (not built yet; to build) | %d |' % cnt['planned'], '| not applicable in the UAE (India-only Keka items, listed at the end) | 4 groups |', '',
 '## The ten highest-priority planned items', '', '| # | Capability | Priority | Size | Suggested module | Why a UAE bank wants it |', '|---|---|---|---|---|---|']
for k, r in enumerate(planned[:10], 1):
    B.append('| %d | %s | %s | %s | %s | %s |' % (k, r['name'], r['priority'], r['size'], r['module'], r['why']))
B += ['', '## How to work from this file with no memory of the project', '',
 '- **Repository:** `ahmadmhdnabilalzain-bot/hr-payroll` (moved to `MubinFlow`), branch `claude/deal-kit-stage1`. The web app is `apps/web` (hash-routed React, Vite); modules live in `apps/web/src/<module>/module.ts`; the server in `packages/api`; rules and sums in `packages/engine`; the demo company in `packages/demo-data`. Inventory of what exists: `docs/catalogue/mubinflow-baseline.md`, `docs/catalogue/erp-port-inventory-*.md`, `docs/verification/2026-11-29-feature-gap-table.md`.',
 '- **The data file** is `docs/sales/pdf-src/features.json`: one record per capability (`id`, `area`, `name`, `desc`, `mubinflow_status`, `evidence` route, `keka_status`, `keka_sources`, `priority`, `size`, `module`, `why`).',
 '- **To flip a row:** build the feature and make it open in the demonstration, set `evidence` to the address that shows it and set `mubinflow_status` to `live` (the asterisk then disappears from the PDF). If it is built but not in the demonstration, set `handover`.',
 '- **To rebuild:** `python3 docs/sales/pdf-src/build_vs.py`, then render `docs/sales/pdf-src/vs.html` to `docs/sales/pdf/MubinFlow-vs-Keka.pdf` with Chromium (A4, backgrounds on, no margins). The script also rewrites `docs/sales/keka-matrix-final.md` and this file.',
 '- **Rules for the PDF:** UAE only; British spelling; never the word that sign-off replaces (use sign off, book, decline); no prices, dates or durations; no compliance, certification or acceptance claims; no counts of capabilities in the PDF; no “coming soon”, “planned” or “roadmap” wording; the Keka column must stay true to Keka’s public pages (sources in `keka-matrix-final.md`).',
 '- **Important:** the client sees a tick and an asterisk for every row below. Build each row, or take it out of the PDF, before the PDF goes to the client.', '']
B += ['## Depends on third parties, not only on building', '', 'The owner decides which of these to keep. Each needs an agreement, an account or a public interface outside our control.', '',
 '| Item | Rows | What it depends on |', '|---|---|---|',
 '| Job boards | Live job boards (LinkedIn, Bayt, GulfTalent, Indeed) | Each board\u2019s partner terms and posting interface |',
 '| UAE Pass | UAE Pass sign-in | Registration with the UAE Pass service |',
 '| Biometric readers | Live biometric reader sync | The reader vendors\u2019 interfaces and the bank\u2019s devices |',
 '| Accounting connectors | Accounting connectors; journal export | Each vendor\u2019s API and partner terms |',
 '| Government portals | MOHRE and other government connections, where public interfaces exist | Availability of a public interface and access rights |',
 '| SMS and WhatsApp | WhatsApp and SMS notices | A messaging provider account and template approval by the provider |',
 '| Bank agreements | Direct bank payment; bank statement formats | Agreements and technical onboarding with each bank |',
 '| E-invoicing | E-invoicing provider exchange | An accredited service provider |',
 '| Background checks and signatures | Background verification link; digital signature providers | Provider contracts and interfaces |',
 '| Identity and chat | Microsoft 365 and Google directory sync; single sign-on; Slack and Teams | The bank\u2019s directory and chat tenancy |', '']
for a in ORDER:
    ar = [r for r in todo if r['area'] == a]
    if not ar: continue
    B += ['## ' + a, '', '| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |', '|---|---|---|---|---|---|---|---|']
    for r in ar:
        B.append('| %s: %s | %s | %s | %s | %s | %s | %s | %s |' % (r['name'], r['desc'], r['mubinflow_status'], r['priority'], r['size'], r['module'], r['why'], srcs(r) if r['keka_status'] != 'not_found' else 'not in Keka', ('Read `' + r['module'] + '` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild.') if r['mubinflow_status'] == 'planned' else ('Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild.')))
    B.append('')
B += ['## Not applicable in the UAE (Keka items left out of the PDF)', '',
 '| Keka item | Reason |', '|---|---|',
 '| Statutory compliance for PF (provident fund) | India-only statute |', '| Statutory compliance for ESI (employees’ state insurance) | India-only statute |',
 '| Statutory compliance for LWF (labour welfare fund) and professional tax | India-only statute |', '| Statutory compliance for TDS; employee tax management (declarations, proofs, Form 16, 24Q) and any GST items | India-only tax regime |', '']
open(DOCS + 'BUILD-LEDGER.md', 'w').write('\n'.join(B) + '\n')
print('ok', cnt)
