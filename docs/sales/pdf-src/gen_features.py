"""One-off generator: merges the verified feature rows with the Keka help-centre corpus
and writes features.json (the single data file the PDF and the build ledger are built from).
Needs /tmp/keka corpus (downloaded 1 Dec 2026); features.json is the committed result."""
import re, json, sys, warnings
warnings.simplefilter('ignore')
sys.path.insert(0, '/tmp/keka')
from kq import A
from kmap import K
S = '/tmp/claude-0/-home-user-HR-Payroll/3e3e2b7a-0c30-5fd9-b235-a9f08b14aaee/scratchpad/'
PRICE_IN = ('Keka pricing page (India), modified 7 Aug 2026', 'https://www.keka.com/pricing')
PRICE_AE = ('Keka pricing page (UAE)', 'https://www.keka.com/ae/pricing')

def art(rx):
    c = re.compile(rx, re.I)
    h = [a for a in A if c.search(a['title'])]
    a = h[0]
    return (a['title'], 'https://help.keka.com/hc/en-us/articles/%s' % a['id'])
def src_old(i):
    out = []
    for kind, x in (K.get(i) or []):
        if kind == 'p': out.append(('keka.com/' + x, 'https://www.keka.com/' + x))
        elif x == '^K10blog$': out.append(('Keka blog: grace period after visa cancellation', 'https://www.keka.com/blog/grace-period-after-visa-cancellation'))
        else: out.append(art(x))
    return out

rows = []
# existing rows
for l in open(S + 'features2.txt'):
    if not l.strip(): continue
    p = l.rstrip('\n').split('|')
    i = p[2]
    rows.append(dict(id=i, area=p[1], name=p[3], desc=p[4], evidence=p[5], mubinflow_status='handover' if p[6] == 'h' else 'live',
                     keka_status='described' if K.get(i) else 'not_found', keka_sources=src_old(i), priority='', size='', module='', why='', notes=''))
R = {r['id']: r for r in rows}
PART = {'hr03': 'Keka Hire tracks positions under a job; no seat-level structure found',
        'hr19': 'Only a Keka blog on Emiratisation; no product document found',
        'py16': 'Keka bulk settlement excludes gratuity, loans and arrears',
        'py21': 'Keka compares finalised months; no variance by cause found',
        'pf09': '9-box and career paths described; no succession module found',
        'pr02': 'Keka marketing says a PRO is notified on renewal; no case workflow with an outside firm found',
        'pr03': 'Keka blog describes visa tracking and cancellation workflows',
        'cr01': 'Keka PSA holds opportunities; leads only partly described',
        'cr03': 'No customer quotation document found',
        'cr05': 'Pipeline reports described; forecast only partly',
        'fn01': 'Expense GL codes described; no chart of accounts',
        'fn04': 'Month-end close only partly described',
        'fn08': 'Keka tracks assets given to employees; no depreciation',
        'ca06': 'Keka custom roles can be read-only (Audit Manager role); no auditor seat that ends on a date',
        'ca08': 'Keka hides salary on a profile with an eye icon',
        'ca09': 'Keka offers hosting regions including the UAE; no hosting record in the product',
        'pl02': 'Multiple legal entities and pay groups are an add-on; no single group view',
        'hi02': 'Keka estimates budgets by department and role; per-requisition budget not confirmed'}
for i, n in PART.items():
    R[i]['keka_status'] = 'partial'; R[i]['notes'] = n
    if not R[i]['keka_sources']: R[i]['keka_sources'] = [art('^Estimating Compensation Budgets$')] if i == 'hi02' else []
R['pr02']['keka_sources'] = [('Keka blog: grace period after visa cancellation', 'https://www.keka.com/blog/grace-period-after-visa-cancellation')]
R['hr19']['keka_sources'] = [('Keka blog: Emiratization in the UAE', 'https://www.keka.com/blog/emiratization-in-uae')]
R['pl02']['keka_sources'] = [PRICE_IN]
R['ca06']['keka_sources'] = [art('^Overview- Roles & Permissions$')]
R['ca09']['keka_sources'] = [('Keka MCP connector article (hosting regions)', 'https://help.keka.com/hc/en-us/articles/52711896556433')]
R['pf09']['keka_sources'] = [art('^Use Calibration in Keka for Fair Reviews: Bell Curve')]
R['pr03']['keka_sources'] = R['pr02']['keka_sources']
R['fn08']['keka_sources'] = [art('^How can we collect asset damage charges\\?$')]
R['hr03']['keka_sources'] = [art('^Introducing Headcount Planning$')]
R['py21']['keka_sources'] = [art('^Payroll Run Reports . FAQs$')]
R['py16']['keka_sources'] = [('Keka help centre: bulk exit settlement', 'https://help.keka.com/hc/en-us/articles/39946765523473')]
for i in ['cr01', 'cr03', 'cr05']: R[i]['keka_sources'] = [('keka.com/opportunity-management-software', 'https://www.keka.com/opportunity-management-software')]
R['fn01']['keka_sources'] = []; R['fn04']['keka_sources'] = []
R['ca08']['keka_sources'] = [art('^Setting Up Payment Information for an Employee in Keka$')]
# renames / splits
R['hi04']['desc'] = 'Postings on a public careers page and a job board'
R['ca01']['desc'] = 'A second code can be required of each user'
R['pl01']['name'] = 'Arabic and English interface'; R['pl01']['desc'] = 'The whole interface in Arabic and in English'
R['pl01']['keka_status'] = 'partial'; R['pl01']['notes'] = 'Keka mobile app offers languages; Arabic interface only partly described'
R['pl01']['keka_sources'] = [('Keka help centre: mobile language selection', 'https://help.keka.com/hc/en-us/search?query=language')]
R['pl03']['name'] = 'Journal export for any accounting system'; R['pl03']['desc'] = 'A journal file for the bank\'s own accounting system'
R['pl03']['keka_status'] = 'described'; R['pl03']['keka_sources'] = [art('^Accounting Integration with Zoho Books$')]
R['pl07']['mubinflow_status'] = 'handover'
R['pl02']['mubinflow_status'] = 'handover'
R['tm09']['keka_status'] = 'described'
R['ca04']['keka_status'] = 'not_found'; R['ca04']['keka_sources'] = []; R['ca04']['notes'] = 'Keka audit logs record changes; a check that shows the log itself was altered was not found'
# new rows
SRC_N = {'n22': [art('^Managing DEWS Contributions in Keka')], 'n20': [art('^Configuring Distance Calculation for Fuel Reimbursement in Keka$')],
         'n06': [art('^Creating and Managing Benefits in Keka$')], 'n24': [art('^PAYROLL: WPS formats for RAK Bank')],
         'n25': [art('^PAYROLL: WPS formats for RAK Bank')], 'n27': [art('^Managing Earnings and Deductions in Keka$')],
         'n45': [art('^Creating and Managing Job Description Templates$')], 'n34': [art('^Creating and Managing Benefits in Keka$')],
         'n52': [art('^Comparing Employee Competitiveness$')], 'n17': [art('^End of Service Gratuity in GCC Countries$')],
         'n58': [art('^Keka MCP Connector$')], 'n59': [art('^Payroll Run Reports . FAQs$')], 'n60': [art('^Payroll Run Reports . FAQs$')],
         'n72': [art('^Audit Logs: Track Key Changes Across Your Organisation$')], 'n78': [art('^Accounting Integration with Zoho Books$')],
         'n79': [art('^NetSuite integration with keka$')], 'n12': [art('^Integrate Xoxoday with Keka to Power Employee Rewards$')],
         'n69': [art('^Set Up Microsoft Active Directory SSO \\(OIDC\\) with Keka$')], 'n75': [art('^Frequently Asked Questions . Keka API Usage and Integration$')],
         'n88': [('Keka PSA: timesheets and billing', 'https://help.keka.com/hc/en-us/articles/39946813428369')],
         'n08': [PRICE_AE], 'n37': [art('^Expiry settings for Org documents$')], 'n57': [PRICE_AE], 'n21': [art('^Understanding Social Insurance Contributions for GCC Countries$')],
         'n47': [art('^Calibrate Employee Ratings with Filters and Bell Curve Comparison$')], 'n46': [art('^Navigating the Performance Improvement Plan \\(PIP\\) Module in Keka HR$')],
         'n48': [art('^Managing competencies for your employees$')], 'n49': [art('^How to Automate Salary Revisions and Promotions After Performance Reviews\\?$')],
         'n11': [PRICE_IN], 'n40': [('Keka Hire integration with Indeed', 'https://help.keka.com/hc/en-us/articles/39946792320401')],
         'n80': [art('^Set Up Microsoft Active Directory SSO \\(OIDC\\) with Keka$')], 'n84': [], 'n04': [art('^Using the dashboard Widgets, Posts, and Interaction Made Simple$')],
         'n05': [art('^Using the dashboard Widgets, Posts, and Interaction Made Simple$')], 'n09': [art('^Using Announcements to Engage Your Employees$')],
         'n03': [art('^Overview- Roles & Permissions$')], 'n02': [PRICE_AE], 'n01': [PRICE_AE], 'n13': [PRICE_AE], 'n14': [PRICE_IN], 'n15': [PRICE_IN], 'n16': [PRICE_IN],
         'n18': [PRICE_AE], 'n19': [PRICE_IN], 'n23': [PRICE_IN], 'n10': [PRICE_AE], 'n07': [PRICE_IN], 'n39': [PRICE_IN], 'n41': [PRICE_IN], 'n42': [PRICE_IN],
         'n43': [PRICE_IN], 'n44': [PRICE_IN], 'n50': [PRICE_AE], 'n51': [PRICE_AE], 'n70': [PRICE_AE], 'n71': [art('^FAQ.*API|Frequently Asked Questions . Keka API Usage and Integration$')] if False else [],
         'n73': [art('^Keka MCP Connector$')], 'n74': [art('^Keka MCP Connector$')], 'n77': [PRICE_IN], 'n81': [PRICE_IN], 'n82': [PRICE_IN], 'n85': [art('^How to integrate slack notification \\?$')],
         'n89': [PRICE_IN], 'n90': [PRICE_IN], 'n91': [PRICE_IN], 'n56': [], 'n33': []}
for l in open(S + 'newrows.txt'):
    if not l.strip() or l.startswith('#'): continue
    p = l.rstrip('\n').split('|')
    i = p[0]
    ks = {'Y': 'described', 'P': 'partial', 'N': 'not_found'}[p[6]]
    area = p[1]
    if i in ('n75', 'n77', 'n78', 'n79', 'n80', 'n81', 'n82', 'n83', 'n84', 'n85', 'n86', 'n87', 'n88', 'n89', 'n90', 'n91'): area = 'Add-ons and integrations'
    rows.append(dict(id=i, area=area, name=p[2], desc=p[3], mubinflow_status=p[4], evidence=p[5], keka_status=ks, keka_sources=SRC_N.get(i, []),
                     priority=p[7], size=p[8], module=p[9], why=p[10] if len(p) > 10 else '', notes=''))
R = {r['id']: r for r in rows}
# overrides on new rows
R['n22']['keka_status'] = 'described'
R['n27']['keka_status'] = 'partial'; R['n27']['notes'] = 'Keka pays commissions as an earning; no separate signed-off commission run found'
R['n34']['keka_status'] = 'partial'; R['n34']['notes'] = 'Keka describes benefits (US-style); no UAE health-insurance register found'
R['n71']['keka_sources'] = [('Keka help centre: IP restrictions (research matrix B)', 'https://help.keka.com/hc/en-us/search?query=IP+restriction')]
R['n20']['keka_status'] = 'described'
# priority for existing handover rows
for i, (pr, sz, mod, why) in {'pl07': ('P1', 'M', 'apps/mobile (Expo; built and tested)', 'Staff expect a phone app; builds exist, store release not done'),
                              'pl02': ('P2', 'S', 'entities', 'Group view exists but is off by default; turn on and demonstrate')}.items():
    R[i].update(priority=pr, size=sz, module=mod, why=why)
for r in rows:
    r['uae_relevant'] = True
json.dump(rows, open('/home/user/HR-Payroll/docs/sales/pdf-src/features.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(len(rows), Counter(r['mubinflow_status'] for r in rows), Counter(r['keka_status'] for r in rows))
