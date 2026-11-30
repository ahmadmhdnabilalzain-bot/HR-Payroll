"""Build MASTER-FEATURES.md, .csv and .xlsx from the catalogue spine plus the curated rows.

Run from the repository root:  nice -n 10 python3 -B docs/marketing/inventory/master-src/build_master.py
Every count, tally and list in the output is computed here. The build stops if an Evidence path does not exist.
"""
import collections
import csv
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import sources as S  # noqa: E402
import wired as W  # noqa: E402
import data_manifest as DM  # noqa: E402
import data_extra as DX  # noqa: E402

R = S.R
OUT = R + "docs/marketing/inventory/"
LABEL = {"D": "BUILT-DEMO", "W": "BUILT-WIRED", "H": "AT HANDOVER", "C": "COMMITTED FOR HANDOVER", "L": "COMING LATER",
         "X": "EXCLUDED", "T": "CERTIFICATION LATER", "Q": "OPEN QUESTION"}
STATUS_ORDER = ["BUILT-DEMO", "BUILT-WIRED", "AT HANDOVER", "COMMITTED FOR HANDOVER", "COMING LATER", "EXCLUDED",
                "CERTIFICATION LATER", "OPEN QUESTION"]
MODS = ["People and records", "Organisation", "Documents and letters", "Joining and leaving", "Leave and time",
        "Attendance and shifts", "Payroll", "Salary file and payments", "Expenses and benefits", "Hiring",
        "Performance, learning and engagement", "Communication and tasks", "Assets and IT", "Reports and dashboards",
        "UAE workforce", "Accounting and finance", "Security, access and audit", "Workspace, language and display",
        DM.PLATFORM]
CODE = dict(zip(MODS, ["PEO", "ORG", "DOC", "JOI", "LEA", "ATT", "PAY", "WPS", "EXP", "HIR", "PER", "COM", "AST", "REP",
                       "UAE", "FIN", "SEC", "WRK", "PLT"]))
COV_ND = "not documented in the pages we read"
COV_NM = "not mapped (not searched)"
HAVE = {"BUILT-DEMO", "BUILT-WIRED", "AT HANDOVER"}
PROMISED = {"COMMITTED FOR HANDOVER", "COMING LATER"}

man, _ = S.load_manifest()
gap = S.load_gap()
inv = S.load_inv()
cmpr = S.load_compare()
areas = S.nav_areas()
errors = []


def cov_from(spec):
    """-> (bayzat, keka, zoho) each one of D, P, ND, U"""
    if spec is None:
        return ("U", "U", "U")
    if isinstance(spec, tuple):
        return spec
    if spec.startswith("cmp:"):
        c = cmpr[spec[4:]]
        return (c["b"][0], c["k"][0], c["z"][0] if c["z"] else "U")
    g = gap[spec]
    return tuple("D" if v in g["vend"] else "ND" for v in ("BZ", "KK", "ZO"))


def cov_word(c):
    return {"D": "documented", "P": "partial", "ND": COV_ND, "U": COV_NM}[c]


def check_paths(paths, who):
    for p in paths:
        if not os.path.exists(R + p):
            errors.append("%s: evidence path missing: %s" % (who, p))


rows = []
seen = collections.Counter()
merged = collections.defaultdict(list)
for r in man:
    if r["ids"] in DM.MERGE:
        merged[DM.MERGE[r["ids"]]].append(r["ids"])
for r in man:
    mid = r["ids"]
    if mid in DM.MERGE:
        continue
    seen[mid] += 1
    key = mid + ("b" if seen[mid] > 1 else "")
    ids = mid.split("+")
    ivs = [inv[i] for i in ids if i in inv]
    # module
    if r["mod"] == "handover":
        mod = DM.HANDOVER_MOD[mid.split("-")[1]]
    else:
        mod = DM.MODMAP[r["mod"]]
    mod = DM.MOVE.get(key, mod)
    # status
    st = DM.STATUS.get(key) or ("C" if r["tag"] == "H" else "D")
    note = [DM.NOTE[key]] if DM.NOTE.get(key) else []
    wnote = ""
    if st == "W":
        spec = DM.WIRED[key]
        ok, basis = W.check(spec[0], spec[1], spec[2], spec[3])
        if ok:
            wnote = "Wired basis: " + basis + "."
        else:
            st = "D"
            wnote = "Kept BUILT-DEMO: " + basis + "."
    if mid == "N9" and seen[mid] > 1:
        st = "D"
    status = LABEL[st]
    # evidence
    ev = []
    for v in ivs:
        ev += S.paths_from(v["ev"])
    ev += S.paths_from(r["ev"])
    ev += DM.EVID.get(key, [])
    for v in ivs:
        for a in S.areas_from(v["ev"]):
            if a in areas and areas[a] not in ev:
                ev.append(areas[a])
    ev = [p for i, p in enumerate(ev) if p not in ev[:i]]
    ev = sorted(ev, key=lambda p: (not p.startswith("apps/web/src/") or p.startswith("apps/web/src/nav/"), 0))[:4]
    if st in ("D", "W", "H") and not ev:
        errors.append("%s: no evidence found for %s" % (key, r["name"]))
    if st in ("D", "W") and not any(p.startswith("apps/web/src/") and not p.startswith("apps/web/src/api") for p in ev):
        errors.append("%s: BUILT row without a web screen path: %s" % (key, r["name"]))
    check_paths(ev, key)
    # server note
    states = {v["state"] for v in ivs}
    if st == "D" and ivs and states & {"built, both"}:
        note.append("A server route exists and is tested separately; the demonstration screen does not call it.")
    if st == "C" and r["tag"] == "H" and not ev:
        note.append("No code found on this branch.")
    if wnote:
        note.append(wnote)
    src = ["Catalogue " + "; ".join([mid] + merged.get(mid, []))]
    if ivs:
        src.append("inventory " + ", ".join(v["id"] for v in ivs))
    if DM.SRC.get(key):
        src.append(DM.SRC[key])
    spec = DM.COV.get(key if key in DM.COV else mid)
    if isinstance(spec, str):
        src.append("comparison sheet row '%s'" % spec[4:] if spec.startswith("cmp:") else "gap table " + spec)
    if r["tag"] == "H":
        src.append("catalogue 'Available at handover'")
    cv = list(cov_from(DM.COV.get(key if key in DM.COV else mid)))
    for who, val in DM.COVPATCH.get(key if key in DM.COVPATCH else mid, {}).items():
        cv["bkz".index(who)] = val
    basis = "searched" if isinstance(spec, str) and spec.startswith("cmp:") else ("gap" if spec else "none")
    if DM.COVPATCH.get(key if key in DM.COVPATCH else mid) and basis == "none":
        basis = "sheet"
    rows.append(dict(mod=mod, feature=r["name"], outcome=r["sent"], status=status, evidence="; ".join(ev) if ev else "none found",
                     source="; ".join(src), cov=tuple(cv), note=" ".join(note), basis=basis,
                     cmp=spec[4:] if isinstance(spec, str) and spec.startswith("cmp:") else ""))

for x in DX.ROWS:
    st = x["status"]
    wnote = ""
    if st == "W":
        sp = x["wired"]
        ok, basis = W.check(sp[0], sp[1], sp[2], sp[3])
        if ok:
            wnote = "Wired basis: " + basis + "."
        else:
            st = "D"
            wnote = "Kept BUILT-DEMO: " + basis + "."
    check_paths(x["evidence"], x["feature"])
    ev = x["evidence"]
    note = (x["note"] + " " + wnote).strip()
    if st in ("D", "W", "H") and not ev:
        errors.append("no evidence for extra row " + x["feature"])
    if st == "D" and not any(p.startswith("apps/web/src/") for p in ev):
        errors.append("BUILT-DEMO extra row without a web screen path: " + x["feature"])
    spec = x["cov"]
    if st == "C" and "standing rule" in x["source"]:
        note = (note + " Added under the 24cv standing rule from the gap table; it is not one of ledger rows 1 to 41.").strip()
    rows.append(dict(mod=x["mod"], feature=x["feature"], outcome=x["outcome"], status=LABEL[st],
                     evidence="; ".join(ev) if ev else ("none: ruling only" if st in ("C", "L", "X", "T", "Q") else "none found"),
                     source=x["source"] + ("; gap table " + spec if isinstance(spec, str) and not spec.startswith("cmp:") else
                                           "; comparison sheet row '%s'" % spec[4:] if isinstance(spec, str) else ""),
                     cov=cov_from(spec), note=note, basis=("searched" if isinstance(spec, str) and spec.startswith("cmp:") else
                                                           "gap" if isinstance(spec, str) else "ruling" if spec else "none"),
                     cmp=spec[4:] if isinstance(spec, str) and spec.startswith("cmp:") else ""))

if errors:
    print("BUILD STOPPED:\n" + "\n".join(errors))
    sys.exit(1)

# ---- order, ids
mi = {m: i for i, m in enumerate(MODS)}
for i, r in enumerate(rows):
    r["_o"] = i
rows.sort(key=lambda r: (mi[r["mod"]], r["_o"]))
cnt = collections.Counter()
for r in rows:
    cnt[r["mod"]] += 1
    r["id"] = "%s-%03d" % (CODE[r["mod"]], cnt[r["mod"]])
    r["bz"], r["kk"], r["zo"] = (cov_word(c) for c in r["cov"])

# ---- tallies
by_status = collections.Counter(r["status"] for r in rows)
by_mod = {m: collections.Counter(r["status"] for r in rows if r["mod"] == m) for m in MODS}


def position(r, idx):
    c = r["cov"][idx]
    s = r["status"]
    if c == "U" or s not in HAVE | PROMISED:
        return None
    if s in HAVE:
        return "ahead" if c == "ND" else "level"
    return "behind" if c in ("D", "P") else None


tally = {}
for idx, name in enumerate(["Bayzat", "Keka", "Zoho"]):
    t = collections.Counter()
    mapped = 0
    for r in rows:
        if r["cov"][idx] != "U":
            mapped += 1
        p = position(r, idx)
        if p:
            t[p] += 1
            if r["basis"] == "searched":
                t[p + "_s"] += 1
    tally[name] = (t, mapped)

diff, _seen = [], set()
for r in rows:
    if r["cmp"] and r["cmp"] not in _seen and r["status"] in HAVE and all(c == "ND" for c in r["cov"]):
        diff.append(r)
        _seen.add(r["cmp"])
diff_committed = [r for r in rows if r["cmp"] and r["status"] in PROMISED and all(c == "ND" for c in r["cov"])]
unmapped = sum(1 for r in rows if r["cov"] == ("U", "U", "U"))
open_q = [r for r in rows if r["status"] == "OPEN QUESTION"]

# ---- CSV
COLS = ["ID", "Feature", "Module", "Customer outcome", "STATUS", "Evidence", "Source", "Bayzat", "Keka", "Zoho", "Note"]
with open(OUT + "MASTER-FEATURES.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f)
    w.writerow(COLS)
    for r in rows:
        w.writerow([r["id"], r["feature"], r["mod"], r["outcome"], r["status"], r["evidence"], r["source"], r["bz"], r["kk"],
                    r["zo"], r["note"]])

# ---- XLSX
try:
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Features"
    ws.append(["ID", "Feature", "Module", "One-line customer outcome", "STATUS", "Evidence", "Source (ledger section / plan / catalogue)",
               "Competitor coverage: Bayzat", "Competitor coverage: Keka", "Competitor coverage: Zoho", "Note"])
    for r in rows:
        ws.append([r["id"], r["feature"], r["mod"], r["outcome"], r["status"], r["evidence"], r["source"], r["bz"], r["kk"], r["zo"], r["note"]])
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="1F2A44")
        c.alignment = Alignment(wrap_text=True, vertical="center")
    widths = [10, 38, 26, 54, 24, 46, 40, 22, 22, 22, 60]
    for i, wd in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = wd
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "C2"
    ws.auto_filter.ref = ws.dimensions
    s2 = wb.create_sheet("Summary")
    s2.append(["Status", "Rows"])
    for k in STATUS_ORDER:
        s2.append([k, by_status[k]])
    s2.append(["Total", len(rows)])
    s2.append([])
    s2.append(["Module"] + STATUS_ORDER + ["Total"])
    for m in MODS:
        s2.append([m] + [by_mod[m][k] for k in STATUS_ORDER] + [sum(by_mod[m].values())])
    s2.append([])
    s2.append(["Competitor", "Ahead", "Level", "Behind", "Rows mapped"])
    for n, (t, mp) in tally.items():
        s2.append([n, t["ahead"], t["level"], t["behind"], mp])
    s2.column_dimensions["A"].width = 40
    for c in s2[1]:
        c.font = Font(bold=True)
    wb.save(OUT + "MASTER-FEATURES.xlsx")
    xlsx = True
except ImportError:
    xlsx = False


# ---- Markdown
def esc(s):
    return (s or "").replace("|", "/").replace("\n", " ")


L = []
A = L.append
A("# MubinFlow master feature inventory")
A("")
A("One deduplicated list of what MubinFlow is, does and promises, built on 30 Nov 2026 from the feature catalogue, the three working inventories (ledger sections 1 to 24cu, plans and research), the Zoho research and the owner rulings in LEDGER.md sections 24cv to 24db. Branch `claude/affectionate-carson-0qoxdu`. Companion files: `MASTER-FEATURES.csv` and `MASTER-FEATURES.xlsx` (filters, frozen header). Rebuild: `python3 -B docs/marketing/inventory/master-src/build_master.py`.")
A("")
A("Internal working document. Not for customers: it names competitors and open questions. Sales wording stays 'Included at handover' for promises and 'not documented in the pages we read' for competitor comparisons; nothing here claims legal compliance, certification or regulator acceptance.")
A("")
A("## Summary")
A("")
A("**%d rows.** Counts are computed by the build script from the table below." % len(rows))
A("")
A("| Status | Rows |")
A("|---|---|")
for k in STATUS_ORDER:
    A("| %s | %d |" % (k, by_status[k]))
A("| **Total** | **%d** |" % len(rows))
A("")
std = sum(1 for r in rows if "Added under the 24cv standing rule" in r["note"])
A("%d of the COMMITTED rows were added under the 24cv standing rule from the gap table and are not among ledger rows 1 to 41 (each says so in its Note); the owner has not named them one by one." % std)
A("")
A("### Rows per module and status")
A("")
A("| Module | " + " | ".join(["Demo", "Wired", "At handover", "Committed", "Later", "Excluded", "Cert.", "Open"]) + " | Total |")
A("|---|" + "---|" * 9)
for m in MODS:
    A("| %s | %s | %d |" % (m, " | ".join(str(by_mod[m][k]) for k in STATUS_ORDER), sum(by_mod[m].values())))
A("| **Total** | %s | **%d** |" % (" | ".join(str(by_status[k]) for k in STATUS_ORDER), len(rows)))
A("")
A("### Where MubinFlow is ahead, level or behind each competitor")
A("")
A("Computed from the three coverage columns. Rule, so the numbers can be checked:")
A("- **Ahead**: our row is BUILT-DEMO, BUILT-WIRED or AT HANDOVER and the competitor is 'not documented in the pages we read' for that mechanism.")
A("- **Level**: our row is built and the competitor documents it, or documents a genuine subset (partial counts as level, which understates us).")
A("- **Behind**: our row is only COMMITTED FOR HANDOVER or COMING LATER and the competitor documents it (fully or in part).")
A("- Not counted: rows where our row is promised and the competitor does not document it; EXCLUDED, CERTIFICATION LATER and OPEN QUESTION rows; rows whose coverage was not mapped.")
A("- 'Not documented in the pages we read' never means the competitor lacks the feature.")
A("")
A("| Competitor | Ahead | of which on keyword-searched rows | Level | Behind | Rows with coverage mapped (of %d) |" % len(rows))
A("|---|---|---|---|---|---|")
for n, (t, mp) in tally.items():
    A("| %s | %d | %d | %d | %d | %d |" % (n, t["ahead"], t["ahead_s"], t["level"], t["behind"], mp))
A("")
A("Read the 'ahead' column with care: only the keyword-searched rows (the 46 rows of the comparison sheet) show a competitor as 'not documented' after a targeted search. On the other rows 'not documented' means the vendor was not listed in the 29 Nov gap table, a weaker basis; where the comparison sheet's dropped-rows list or the Zoho research says a vendor documents the mechanism, the cell was corrected to documented or partial.")
A("")
A("Coverage sources: the 46 rows of the comparison sheet (Bayzat and Keka cells from `compare_rows.py`, searched by keyword in the vendor inventories; Zoho cells from `zoho-research.md`), and the gap table's vendor codes for the rows it covers (a vendor named there is 'documented'). %d rows are in neither; they show 'not mapped (not searched)' and are left out of every tally. The gap table dates from 29 Nov; its 'documented' means a vendor listed the feature, not that its mechanism matches ours." % unmapped)
A("")
A("### Features no competitor documents")
A("")
A("Our differentiators: built, and Bayzat, Keka and Zoho are all 'not documented in the pages we read' for the specific mechanism (comparison-sheet rows only, which were searched by keyword). %d rows." % len(diff))
A("")
for r in diff:
    A("- %s (%s, %s)" % (r["feature"], r["id"], r["status"]))
A("")
if diff_committed:
    A("Also all three 'not documented', but only promised so far: " + "; ".join("%s (%s)" % (r["feature"], r["id"]) for r in diff_committed) + ".")
    A("")
A("### Settled unclear items")
A("")
A("| Item | Settled as | What the code shows |")
A("|---|---|---|")
A("| Arabic | BUILT-DEMO, visible now | Language switch rendered unconditionally in `apps/web/src/shell/TopBar.tsx` (no flag); 23 Arabic catalogue files in `apps/web/src/i18n/ar`; `e2e/arabic-rtl.spec.ts`. Text is Claude-authored, not native-reviewed; Arabic PDFs for payslips and reports are built, Arabic letter templates are not reviewed. Hidden under ruling S12 (26 Nov); un-hidden by 24u and 24bz (29 Nov). |")
A("| Pension | Page BUILT-DEMO; computation COMMITTED (24cx) | `PensionPage.tsx` is a status page. `computeGpssa` exists in `packages/engine/src/payroll/gpssa.ts` with `payroll-gpssa.test.ts`, but `run-payslip.ts` passes `gpssaShare: null`, so the payslip reads Not computed. |")
A("| Attendance feeding pay | COMMITTED | The API reads approved timesheets (`packages/api/src/payroll/run-load-inputs.ts`; `pay-inputs.test.ts`); the demonstration pay run does not read check-ins. |")
A("| Cut-off day | Setting AT HANDOVER; reaching pay COMMITTED | `hrflags/cutoff.ts` states payfx is not re-routed; server `payroll/cutoff.ts` exists; no test names `cutoffDay` or `inputsAsOf`. |")
A("| Error monitoring | COMMITTED (24cy) | `packages/monitor` is built with tests and started by `start-server.ts` and `apps/web/src/monitor/init.ts`; no backend is installed. `/healthz`, `/readyz` exist with tests (AT HANDOVER). |")
A("| Meeting links | AT HANDOVER | `absence/calls.ts`, setting `calls.provider` default off, no test names it; no in-app video. |")
A("| VAT 201, corporate tax, e-invoicing, accruals | COMMITTED, engine only | Engine code under `packages/engine/src/{vat,tax,ledger}` with tests; no route and no screen for VAT 201 or corporate tax. Accrual and month-end routes exist on the server; no screen. |")
A("| Purchase-order matching | COMMITTED, engine only | `threeWayMatch` in `packages/engine/src/ledger/match.ts`, tested in `ledger-bill.test.ts`, called from payables bill code; no PO screen. |")
A("| ops.messages vs me.messages | One feature, a note | `ops.messages` is the only registry entry with status `planned`, route to the same Messages screen; recorded on the Messages row. |")
A("| Plans 10 to 14 and 17 | Not on this branch | `origin/claude/wip-api-plan-10, 11, 12, 13, 14, 17` are not ancestors of HEAD (15, 12, 45, 9, 8 and 6 commits outside it). Plan 12 engine code (vat, tax) and the Plan 13 channel, webhook, calendar and API-key folders are here by other routes. Plans 10, 11, 14, 15, 17 have no API code here; OKRs and appraisals exist only as web demo screens. |")
A("| Social media insights | OPEN QUESTION | No code; plan 15 never built; no ruling. In-app meetings: EXCLUDED, the owner ruled no in-app video (24bh). |")
A("| Desktop agent | COMMITTED (H-TA-15) | `packages/time-client/src/desktop-agent.ts` and `/v1/wfh` routes with tests exist; no installable agent and no screen. |")
A("")
A("## Legend")
A("")
A("- **BUILT-DEMO**: a screen exists on the demonstration build and was shown there (catalogue tag A; routes checked against the nav registry). Runs on fictional in-memory data. Most rows also have a server route that is tested separately; no screen calls the server (`useApi` has no caller outside `apps/web/src/api`).")
A("- **BUILT-WIRED**: BUILT-DEMO plus the figures or decisions come from real engine code that a package test names. Basis is stated in the Note. Kept only after the build script confirms (a) the engine symbol is imported by a screen or by `@payroll/demo-data`, and (b) an `engine` or `wps` test mentions it. Not granted for a server route alone.")
A("- **AT HANDOVER**: built, switched on at set-up (client policy, sector option or the client's environment). Inventory A's 'AT HANDOVER' (demo scene) is BUILT-DEMO here.")
A("- **COMMITTED FOR HANDOVER**: a promise (24cv, 24cx, 24cy, 24da, 24db). Includes every competitor gap, partly wired items, and engine or server code that has no screen yet (the Note says what exists). Sales wording: 'Included at handover (not in today's demonstration)'; no dates.")
A("- **COMING LATER**: native iOS and Android apps on the App Store and Google Play, and the phone device matrix (24cz, 24cy).")
A("- **EXCLUDED**: insurance brokerage, cards and global accounts; US-style benefits; telehealth and pharmacy; other countries; in-app video.")
A("- **CERTIFICATION LATER**: SOC 2, ISO 27001 and similar; the owner applies later (24db).")
A("- **OPEN QUESTION**: needs the owner.")
A("- Coverage columns: documented, partial, or 'not documented in the pages we read'; 'not mapped (not searched)' where neither the comparison sheet nor the gap table covers the row.")
A("")
A("## Features")
A("")
for m in MODS:
    mr = [r for r in rows if r["mod"] == m]
    A("### %s (%d)" % (m, len(mr)))
    A("")
    A("| ID | Feature | Customer outcome | STATUS | Evidence | Source | Bayzat | Keka | Zoho | Note |")
    A("|---|---|---|---|---|---|---|---|---|---|")
    for r in mr:
        A("| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (r["id"], esc(r["feature"]), esc(r["outcome"]), r["status"], esc(r["evidence"]),
                                                               esc(r["source"]), r["bz"], r["kk"], r["zo"], esc(r["note"])))
    A("")
A("## Open questions for the owner")
A("")
for r in open_q:
    A("- **%s** (%s): %s" % (r["feature"], r["id"], esc(r["note"])))
A("")
A("Smaller points the ledger left to the owner (not rows): whether an Other payment goes in the WPS salary file or by ordinary transfer (24ba); whether the finance seat may see an Other payment's payee name (24bf); who signs a hiring request or a leave advance when HR or the General Manager is the asker (24cf); whether benefits in kind count in the notice allowance (24cl); notice pay on closure and insolvency (24ck).")
A("")
A("## Listed in the ledger or plans with no owner ruling (not counted as features)")
A("")
A("Not rows, because no owner ruling promises them and no competitor-gap rule applies: org chart PNG/PDF export, leave date picker with team-coverage overlay, open-shift bidding, auto-scheduling, relocation soft-landing timeline, verifiable payslip QR, live paper preview of letters, Emiratisation targets of 45 per cent for banks and 30 per cent for insurers, referral bounty payout, self-updating handbook, training register, compliance score, evidence locker, event modes, empathetic mode, density and spreadsheet power-user ideas on the 24n list (some of which exist as built rows), cash-flow forecast from a bank balance, intercompany recharge splitter, shadow-subscription finder, card auto-freeze, IP-leak checklist, heat-index evidence, geofenced field attendance, wearables, offline field sync, wallet passes, browser extension, voice, backup and recovery rehearsal (Manar One port), auto-fix agent for monitored errors, effective-dated records, auto-rostering, predictive absence, earned wage access, managed payroll as a service, QR attendance, gig payments, and features only vendors other than Bayzat, Keka and Zoho document. Source: LEDGER 24h to 24o, 24n; plans 10, 11, 15, 16, 17; gap table section 1.4.")
A("")
open(OUT + "MASTER-FEATURES.md", "w", encoding="utf-8").write("\n".join(L) + "\n")
print("rows", len(rows), "xlsx", xlsx, "diff", len(diff), "unmapped", unmapped)
print(dict(by_status))
for n, (t, mp) in tally.items():
    print(n, dict(t), mp)
