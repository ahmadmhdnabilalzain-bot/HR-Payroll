"""Build docs/marketing/src/page.html (MubinFlow against Bayzat and Keka) and the evidence map from compare_rows.py.

Run from the repository root:  python3 docs/marketing/src/build_compare.py
Stops if any code path named for a row is missing. A row with no screen path must be flagged handover=True in compare_rows.py
and is printed as "Available at handover" (never as built or shown). Writes evidence-map.md beside this file.
"""
import html
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compare_rows as R  # noqa: E402

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.getcwd()
H = html.escape
RETRIEVED = "30 November 2026"
PAGE2_ROWS = int(os.environ.get("SPLIT", "15"))
PAGE3_END = int(os.environ.get("SPLIT2", "30"))  # table rows up to here end on page 3; any left over start page 4   # table rows on page 2; the rest go on page 3
BEHIND_ON_P4 = int(os.environ.get("BSPLIT", "7"))  # they-have rows that start on page 4; the rest go on page 5
PAGES = 5

LABEL = {"ND": "Not documented", "P": "Partial"}
CLS = {"ND": "nd", "P": "pa"}

# Server or engine tests chosen by hand per row (internal evidence only; not printed on the sheet).
TESTS = {
    "why": ["packages/engine/tests/explain.test.ts"],
    "notcomp": ["packages/engine/tests/payroll-payslip.test.ts"],
    "wps": ["packages/api/tests/wps-route.test.ts", "packages/engine/tests/deadlines.test.ts"],
    "ledger": ["packages/api/tests/pay-journal.test.ts", "packages/api/tests/ledger-control.test.ts"],
    "cfg": ["packages/api/tests/tenant-config-routes.test.ts", "packages/tenant/tests/tenant.test.ts"],
    "close": ["packages/api/tests/month-end-routes.test.ts", "packages/api/tests/ledger-control.test.ts"],
    "supp": ["packages/api/tests/payables-routes.test.ts"],
    "vat": ["packages/api/tests/expense-check.test.ts"],
    "wfh": ["packages/api/tests/wfh-consent.test.ts"],
    "emi": ["packages/api/tests/emiratisation-api.test.ts", "packages/engine/tests/emiratisation.test.ts"],
    "audit": ["packages/api/tests/audit.test.ts"],
    "nosigner": ["packages/api/tests/pay-run-chain.test.ts"],
    "correction": ["packages/api/tests/account-corrections.test.ts"],
    "stepcheck": ["packages/api/tests/second-step.test.ts", "packages/api/tests/owner-step-up.test.ts"],
    "routes": ["packages/engine/tests/termination.test.ts"],
    "seats": ["packages/api/tests/assert-decidable.test.ts", "packages/api/tests/approvals-makers.test.ts"],
}


def manifest_tags():
    tags = {}
    for line in open(os.path.join(ROOT, "docs/marketing/features-src/manifest.txt"), encoding="utf-8"):
        if line.startswith("#") or "|" not in line:
            continue
        f = [x.strip() for x in line.split("|")]
        if len(f) >= 4 and f[3] in ("A", "P", "O", "S"):
            tags[f[0]] = f[3]
    return tags


def inventory_locations():
    out = {}
    for line in open(os.path.join(ROOT, "docs/verification/2026-11-29-feature-inventory.md"), encoding="utf-8"):
        c = [x.strip() for x in line.split("|")]
        if len(c) > 4 and re.match(r"^\d+\.\d+$", c[1]):
            out[c[1]] = c[3]
    return out


def find_line(g, rx):
    import glob
    for path in sorted(glob.glob(os.path.join(ROOT, g))):
        for i, ln in enumerate(open(path, encoding="utf-8", errors="ignore"), 1):
            if re.search(rx, ln) and not ln.lstrip().startswith(("import ", "from ")):
                return f"{os.path.relpath(path, ROOT)}:{i}"
    return None


def all_rows():
    return list(R.LEAD) + sorted(R.TABLE, key=lambda r: r["sec"])


def check(rows):
    bad = []
    for r in rows:
        r["tested"] = TESTS.get(r["key"], [])
        r.setdefault("handover", False)
        for p in r["code"] + r["api"] + r["tested"]:
            if not os.path.exists(os.path.join(ROOT, p)):
                bad.append((r["key"], p))
        if not r["code"] and not r["handover"]:
            bad.append((r["key"], "no screen path and not flagged handover"))
        if r["code"] and r["handover"]:
            bad.append((r["key"], "has a screen path but is flagged handover"))
        if "thing" not in r:
            bad.append((r["key"], "no thing label"))
    tags = manifest_tags()
    inv = inventory_locations()
    for r in rows:
        if r["handover"] or not r["code"]:
            continue
        text = " ".join(inv.get(m, "") for k in R.MID.get(r["key"], []) for m in k.split("+"))
        if not text.strip():
            continue
        dirs = {os.path.basename(os.path.dirname(c)) if "." in os.path.basename(c) else os.path.basename(c) for c in r["code"]}
        if not any(d and d in text for d in dirs):
            print("PATH CHECK: screen path not named by the inventory entry:", r["key"], sorted(dirs), "inventory:", text[:110])
    for r in rows:
        mids = R.MID.get(r["key"])
        if mids is None:
            bad.append((r["key"], "no manifest id"))
            continue
        r["mid"] = mids
        r["tags"] = []
        for m in mids:
            if m not in tags:
                bad.append((r["key"], "manifest id not found: " + m))
            else:
                r["tags"].append(tags[m])
                if tags[m] == "S" and not r["handover"]:
                    bad.append((r["key"], "manifest tag S (server only) on a non-handover row: " + m))
        r["proof"] = []
        for g, rx in R.PROOF.get(r["key"], []):
            hit = find_line(g, rx)
            if hit is None:
                bad.append((r["key"], f"mechanism not found in {g}: {rx}"))
            else:
                r["proof"].append(hit)
    for r in R.LEAD:
        if r["handover"]:
            bad.append((r["key"], "handover row in the lead ten"))
        if len(r["head"].split()) > 8:
            bad.append((r["key"], "headline over eight words"))
    if bad:
        print("PROBLEMS:", bad)
        sys.exit(1)


def gap_conflicts(rows):
    """Rows whose gap-table id lists Bayzat (BZ) or Keka (KK) while our cell says Not documented. Each must be in GAP_ALLOW with a reason."""
    vend = {}
    for line in open(os.path.join(ROOT, "docs/verification/2026-11-29-feature-gap-table.md"), encoding="utf-8"):
        c = [x.strip() for x in line.split("|")]
        if len(c) > 5 and re.match(r"^[A-Z]{2}-\d\d$", c[1]):
            vend[c[1]] = c[3].split()
    found, unexplained = [], []
    for r in rows:
        v = vend.get(r["ev"]["gap"], [])
        for code, name, side in (("BZ", "Bayzat", "b"), ("KK", "Keka", "k")):
            if code in v and r[side][0] == "ND":
                found.append((r["key"], r["ev"]["gap"], name))
                if (r["key"], name) not in R.GAP_ALLOW:
                    unexplained.append((r["key"], r["ev"]["gap"], name))
    return found, unexplained


SRC_NO = {old: i + 1 for i, (old, _) in enumerate(R.SOURCES)}


def refs(ids):
    return ",".join(str(SRC_NO[i]) for i in sorted(set(ids), key=lambda x: SRC_NO[x]))


def renumber(text):
    return re.sub(r"\[\[(\d+)\]\]", lambda m: f"[{SRC_NO[int(m.group(1))]}]", text)


def thing_case(t):
    w = t.split()[0]
    return t if (w.isupper() and len(w) > 1) or w == "Arabic" else t[0].lower() + t[1:]


def vend(v, thing):
    st, note, srcs = v
    n = f"<span class=\"nt\">{H(note)}<sup class=\"sr\">{refs(srcs)}</sup></span>"
    return f"<span class=\"stt {CLS[st]}\"><i class=\"mk {CLS[st]}\"></i>{LABEL[st]}: {H(thing_case(thing))}</span>{n}"


def card(i, r):
    return (f"<div class=\"lead\"><div class=\"ln\">{i}</div><div class=\"lb\">"
            f"<h3 class=\"ch\">{H(r['head'])}</h3><p class=\"ll\">{H(r['line'])}</p>"
            f"<div class=\"vs\"><div><span class=\"vn\">Bayzat</span><div>{vend(r['b'], r['thing'])}</div></div>"
            f"<div><span class=\"vn\">Keka</span><div>{vend(r['k'], r['thing'])}</div></div></div></div></div>")


def table(flat, start):
    """flat = [(group name, row), ...]; a group header is printed at the top and whenever the group changes."""
    out = ["<table><colgroup><col class=\"c1\"><col class=\"c2\"><col class=\"c3\"></colgroup>",
           "<thead><tr><th>MubinFlow</th><th>Bayzat</th><th>Keka</th></tr></thead><tbody>"]
    n, prev, first = start, None, True
    for name, r in flat:
        if name != prev:
            cont = " (continued)" if first and any(True for _ in [0]) and r.get("cont") else ""
            out.append(f"<tr class=\"g\"><td colspan=\"3\">{H(name)}{cont}</td></tr>")
            prev = name
        first = False
        n += 1
        tag = "<span class=\"ho\">Available at handover</span>" if r["handover"] else ""
        out.append(f"<tr><td><span class=\"rn\">{n}</span><b>{H(r['name'])}</b><span class=\"wy\">{tag}{H(r['why'])}</span></td>"
                   f"<td>{vend(r['b'], r['thing'])}</td><td>{vend(r['k'], r['thing'])}</td></tr>")
    out.append("</tbody></table>")
    return "".join(out), n


def behind_table(rows):
    if not rows:
        return ""
    out = ["<table class=\"bh\"><colgroup><col class=\"d1\"><col class=\"d2\"><col class=\"d3\"></colgroup>",
           "<thead><tr><th>They have, MubinFlow does not</th><th>MubinFlow today</th><th>What to say</th></tr></thead><tbody>"]
    for r in rows:
        out.append(f"<tr><td><b>{H(r['what'])}</b><span class=\"wy\">{H(r['who'])}<sup class=\"sr\">{refs(r['src'])}</sup></span></td>"
                   f"<td>{H(r['ours'])}</td><td>{H(r['say'])}</td></tr>")
    out.append("</tbody></table>")
    return "".join(out)


def evidence_map(rows, counts, found):
    lines = ["# Evidence map for MubinFlow-vs-Bayzat-Keka.pdf (rebuilt 30 Nov 2026)", "",
             "Rebuild: `bash docs/marketing/src/make-compare.sh`. Rows, vendor cells, source numbers and code paths are in `compare_rows.py`;",
             "`build_compare.py` stops if a named path is missing and writes this file.", "",
             "Rule applied: only differences. A row stays if the specific thing named is not documented by the vendor (the cell says what the vendor does document nearby), or only a genuine subset is (Partial, named). Rows where both vendors document the same thing as we do are dropped (list below).",
             "Status words: Not documented = nothing found in the public pages read for that specific thing; Partial = the vendor documents a subset of it, named in the cell. Neither means the vendor lacks the feature.", "",
             "Vendor evidence: `docs/research/2026-11-30-bayzat-feature-inventory.md` (bz = row number; about 230 distinct features) and `docs/research/2026-11-30-keka-feature-inventory.md` (kk = row, S-id or 23.x for the help-centre, API and review findings added 30 Nov; about 200 distinct features), with `2026-11-30-keka-api-and-reviews.md` and the help-centre raw file. Those feature counts are deliberately not on the sheet.",
             "Screen check: every row and the lead ten were opened on a build of the product on 30 Nov; the result per row is in `docs/marketing/src/screen-verification.md`. Rows that did not show what they claimed were reworded or moved to Available at handover.",
             "Our evidence: code paths below (code is the truth); `gap` = row id in `docs/verification/2026-11-29-feature-gap-table.md`.",
             "Both inventories are partial reads (tool extraction of public pages; help-centre article bodies and the logged-in products not read).",
             "No competitor price appears on the sheet (public figures conflict).",
             "Manifest review: all entries of `docs/marketing/features-src/manifest.txt` were read. Where the specific mechanism is undocumented by a vendor it is a row; the rest are features both vendors document in kind (last line of the dropped list).",
             "Words searched in the vendor evidence files for the restored and added rows (the lead and older rows were read from the inventories row by row): " + ", ".join(k.strip() for k in open(os.path.join(SRC, "vendor-keywords.txt"), encoding="utf-8") if k.strip()) + ". Counts and snippets are in `vendor-search-results.md` (regenerate with `python3 -B docs/marketing/src/search_vendors.py`). Hits are named in the cells; no hit means Not documented.", "",
             f"Counts: {counts['total']} rows where MubinFlow differs in our favour = {counts['demo']} shown in the product demonstration + {counts['handover']} available at handover; {counts['behind']} rows where they are ahead. Their rows are whole modules or single features; ours are single mechanisms, so the counts are not a score.", "",
             "| # | Row | Our status | Bayzat | Keka | Inventory refs | Gap row | Manifest id (tag) | Screen paths | Server or engine paths | Tests found | Mechanism found at |",
             "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(rows, 1):
        lines.append("| {} | {} | {} | {} {} | {} {} | bz {}; kk {} | {} | {} | {} | {} | {} | {} |".format(
            i, r["feature"][:80].replace("|", "/"), "Available at handover (" + r.get("hsrc", "") + ")" if r["handover"] else "Shown in demonstration",
            r["b"][0], r["b"][1].replace("|", "/"), r["k"][0], r["k"][1].replace("|", "/"),
            r["ev"]["bz"], r["ev"]["kk"], r["ev"]["gap"],
            ", ".join(f"{m} ({t})" for m, t in zip(r["mid"], r["tags"])) or "build list or ledger",
            ", ".join(r["code"]) or "none (no screen)", ", ".join(r["api"]) or "none",
            ", ".join(r["tested"]) or "none", ", ".join(r["proof"]) or "not searched"))
    lines += ["", "## Gap-table conflicts (vendor listed there while our cell says Not documented) and why each cell stands", ""]
    for key, gid, vendor in found:
        lines.append(f"- {key} / {gid} / {vendor}: {R.GAP_ALLOW[(key, vendor)]}")
    lines += ["", "## Grading notes (the same evidence gets the same grade for both vendors)", ""]
    for what, why in R.GRADE_NOTES:
        lines.append(f"- {what}: {why}")
    lines += ["", "## Rows considered and dropped (the drop test: both vendors document something nearby that matches ours in kind, or the evidence is thin)", ""]
    for what, why in R.DROPPED:
        lines.append(f"- {what}: {why}")
    lines += ["", "## Where they are ahead (pages 3 and 4)", "",
              "Drawn from the two inventories and our status in `docs/verification/2026-11-29-feature-gap-table.md`. UAE-national pension is shown as Not computed on the screen and in the payslip's not-computed list; no GPSSA figure is claimed.", ""]
    for r in R.BEHIND:
        lines.append(f"- {r['what']}: {r['who']} Ours: {r['ours']}")
    open(os.path.join(SRC, "evidence-map.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")


SHADES = [("#15140f", "#faf9f6"), ("#8c897f", "#faf9f6")]


def cover(rows, counts):
    per = [sum(1 for r in rows if r["sec"] == i) for i in range(len(R.SECTIONS))]
    ords = "".join(f'<div style="flex:{n}">{i + 1}</div>' for i, n in enumerate(per))
    segs = "".join(f'<div class="seg" style="flex:{n};background:{SHADES[i % 2][0]};color:{SHADES[i % 2][1]}"><b>{n}</b></div>' for i, n in enumerate(per))
    key = "".join(f'<span><i class="sw" style="background:{SHADES[i % 2][0]}"></i>{i + 1} {H(R.SECTIONS[i])} <b>{n}</b></span>' for i, n in enumerate(per))
    return (f'<div class="cov"><p class="covh"><b>{counts["total"]}</b> differences in our favour, by area '
            f'({counts["demo"]} shown in the demonstration, {counts["handover"]} available at handover)</p>'
            f'<div class="ords">{ords}</div><div class="bar">{segs}</div><div class="key">{key}</div>'
            f'<p class="split">Separate list, page 4: <b>{counts["behind"]}</b> features they have and we do not. Their entries are whole features or modules; ours are single mechanisms.</p></div>')


def main():
    rows = all_rows()
    check(rows)
    found, unexplained = gap_conflicts(rows)
    if unexplained:
        print("UNEXPLAINED GAP-TABLE CONFLICTS:", unexplained)
        sys.exit(1)
    total = len(rows)
    n_ho = sum(1 for r in rows if r["handover"])
    counts = dict(total=total, demo=total - n_ho, handover=n_ho, behind=len(R.BEHIND))
    cards = "".join(card(i + 1, r) for i, r in enumerate(R.LEAD))
    flat = [(R.SECTIONS[r["sec"]], r) for r in sorted(R.TABLE, key=lambda r: r["sec"])]
    t2, n2 = table(flat[:PAGE2_ROWS], len(R.LEAD))
    for a in (PAGE2_ROWS, PAGE3_END):
        if a < len(flat) and flat[a][0] == flat[a - 1][0]:
            flat[a][1]["cont"] = True
    t3, n3 = table(flat[PAGE2_ROWS:PAGE3_END], n2)
    t4, n4 = table(flat[PAGE3_END:], n3) if PAGE3_END < len(flat) else ("", n3)
    assert n4 == total, (n4, total)
    b4 = behind_table(R.BEHIND[:BEHIND_ON_P4])
    b5 = behind_table(R.BEHIND[BEHIND_ON_P4:])
    srcs = "".join(f"<li><b>{SRC_NO[k]}</b> {H(t)}</li>" for k, t in R.SOURCES)
    says = "".join(f"<div><b>&ldquo;{H(a)}&rdquo;</b> {H(renumber(b))}</div>" for a, b in R.SAYS)
    foot = lambda i: f"<div class=\"foot\"><span>Public material retrieved {RETRIEVED}; read by tool, so partial. Confirm in the demonstration.</span><span>{i} of {PAGES}</span></div>"
    top = lambda t: f"<div class=\"top\"><img src=\"wordmark-ink.svg\" alt=\"MubinFlow\"><span>{t}</span></div>"
    legend = ("<p class=\"legend\"><span class=\"lg\"><i class=\"mk nd\"></i><b>Not documented</b> nothing found in the pages we read for that thing (not a claim that it is absent).</span>"
              "<span class=\"lg\"><i class=\"mk pa\"></i><b>Partial</b> the vendor documents a subset, named in the cell.</span>"
              "<span class=\"lg full\">Everything else is shown in the product demonstration on sample data; no client is live yet.</span></p>")
    doc = f"""<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Bayzat and Keka</title>
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="compare.css"></head><body>

<section class="page" id="p1">
  {top(f"Sales sheet &middot; public material, {RETRIEVED}")}
  <h1>Where MubinFlow differs from Bayzat and Keka</h1>
  <p class="lede">Only the differences, in both directions. What all three do is left out.</p>
  {cover(rows, counts)}
  {legend}
  <h2 class="sec">Lead with these ten</h2>
  <div class="leads">{cards}</div>
  {foot(1)}
</section>

<section class="page" id="p2">
  {top(f"Where MubinFlow differs &middot; rows {len(R.LEAD) + 1} to {n2}")}
  {t2}
  {foot(2)}
</section>

<section class="page" id="p3">
  {top(f"Where MubinFlow differs &middot; rows {n2 + 1} to {n3}")}
  {t3}
  {foot(3)}
</section>

<section class="page" id="p4">
  {top((f"Rows {n3 + 1} to {n4} &middot; " if t4 else "") + "They have, we do not")}
  {t4}
  <h2 class="sec{' h3b' if t4 else ''}">When the client says&hellip;</h2>
  <div class="obj">{says}</div>
  <h2 class="sec h3b">They have, we do not ({counts['behind']})</h2>
  {b4}
  {foot(4)}
</section>

<section class="page" id="p5">
  {top("They have, we do not &middot; sources")}
  {b5}
  <h2 class="sec h3b">Sources, retrieved {RETRIEVED} (full URLs in docs/research)</h2>
  <ul class="src">{srcs}</ul>
  <p class="note">Our status comes from the product and its code (docs/marketing/src/evidence-map.md). Nothing here says a rule or figure meets a legal requirement.</p>
  {foot(5)}
</section>
</body></html>"""
    open(os.path.join(SRC, "page.html"), "w", encoding="utf-8").write(doc)
    evidence_map(rows, counts, found)
    print(f"rows={total} lead={len(R.LEAD)} table={total - len(R.LEAD)} demo={counts['demo']} handover={n_ho} behind={counts['behind']} gap_conflicts_explained={len(found)}")


if __name__ == "__main__":
    main()
