"""Build docs/marketing/src/page.html (MubinFlow against Bayzat and Keka) and the evidence map from compare_rows.py.

Run from the repository root:  python3 docs/marketing/src/build_compare.py
Stops if any code path named for a row is missing. Decides each row's build marker from the code:
filled = a screen path and a server path (packages/api/src) both exist and a test in packages/api/tests covers it;
open = otherwise (screen in the demonstration only). Writes evidence-map.md beside this file.
"""
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import compare_rows as R  # noqa: E402

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.getcwd()
H = html.escape
RETRIEVED = "30 November 2026"
GROUPS_PER_PAGE = [int(x) for x in os.environ.get("SPLITS", "1,6,99").split(",")]  # groups kept on pages 1, 2, 3 (cumulative end index)
PAGES = int(os.environ.get("PAGES", "4"))

LABEL = {"ND": "Not documented", "P": "Partial", "Y": "Documented"}
CLS = {"ND": "nd", "P": "pa", "Y": "ye"}


def all_rows():
    return list(R.LEAD) + [r for _, g in R.TABLE for r in g]


# Server or engine tests chosen by hand for each row (the file must exist and name the subject).
# A row with no test here, or with no server path, is marked as a demonstration screen only.
TESTS = {
    "why": ["packages/engine/tests/explain.test.ts"],
    "notcomp": ["packages/engine/tests/payroll-payslip.test.ts"],
    "wps": ["packages/api/tests/wps-route.test.ts", "packages/engine/tests/deadlines.test.ts"],
    "payee": ["packages/api/tests/payee-account.test.ts"],
    "chain": ["packages/api/tests/pay-run-chain.test.ts"],
    "corr": ["packages/api/tests/account-corrections.test.ts"],
    "audit": ["packages/api/tests/audit.test.ts"],
    "ledger": ["packages/api/tests/pay-journal.test.ts", "packages/api/tests/ledger-control.test.ts"],
    "cfg": ["packages/api/tests/tenant-config-routes.test.ts", "packages/tenant/tests/tenant.test.ts"],
    "routes": ["packages/engine/tests/termination.test.ts"],
    "sep": ["packages/api/tests/assert-decidable.test.ts", "packages/api/tests/approvals-makers.test.ts"],
    "phone": ["packages/api/tests/wa-approvals.test.ts"],
    "rulepv": ["packages/tenant/tests/tenant.test.ts"],
    "mfa": ["packages/api/tests/second-step.test.ts", "packages/api/tests/owner-step-up.test.ts"],
    "close": ["packages/api/tests/month-end-routes.test.ts", "packages/api/tests/ledger-control.test.ts"],
    "supp": ["packages/api/tests/payables-routes.test.ts"],
    "vat": ["packages/api/tests/expense-check.test.ts"],
    "absent": ["packages/api/tests/pay-fix-gates.test.ts"],
    "wfh": ["packages/api/tests/wfh-consent.test.ts"],
    "emi": ["packages/api/tests/emiratisation-api.test.ts", "packages/engine/tests/emiratisation.test.ts"],
}


def check(rows):
    bad = []
    for r in rows:
        r["tested"] = TESTS.get(r["key"], [])
        for p in r["code"] + r["api"] + r["tested"]:
            if not os.path.exists(os.path.join(ROOT, p)):
                bad.append((r["key"], p))
        r["st"] = "B" if (any(p.startswith("packages/api/src/") for p in r["api"])
                          and any(t.startswith("packages/api/tests/") for t in r["tested"])) else "D"
    if bad:
        print("MISSING PATHS:", bad)
        sys.exit(1)


def gap_conflicts(rows):
    """Rows whose gap-table id lists Bayzat (BZ) or Keka (KK) while our cell says Not documented."""
    vend = {}
    for line in open(os.path.join(ROOT, "docs/verification/2026-11-29-feature-gap-table.md"), encoding="utf-8"):
        c = [x.strip() for x in line.split("|")]
        if len(c) > 5 and re.match(r"^[A-Z]{2}-\d\d$", c[1]):
            vend[c[1]] = c[3].split()
    out = []
    for r in rows:
        v = vend.get(r["ev"]["gap"], []) if r["key"] != "wps" else []  # wps: WP-06 lists BZ from the owner-supplied secondary catalogue only; left as Not documented
        if "BZ" in v and r["b"][0] == "ND":
            out.append((r["key"], r["ev"]["gap"], "Bayzat"))
        if "KK" in v and r["k"][0] == "ND":
            out.append((r["key"], r["ev"]["gap"], "Keka"))
    return out


def kind(r):
    b, k = r["b"][0], r["k"][0]
    if b == "ND" and k == "ND":
        return "none"
    if b == "ND" or k == "ND":
        return "one"
    return "depth"


def vend(v):
    st, note, srcs = v
    refs = ",".join(str(x) for x in srcs)
    n = f" <span class=\"nt\">{H(note)}</span>" if note else ""
    return f"<span class=\"{CLS[st]}\">{LABEL[st]}</span>{n}<span class=\"sr\">{refs}</span>"


def mark(st):
    return ("<span class=\"m b\" title=\"screen and tested server route\"></span>" if st == "B"
            else "<span class=\"m d\" title=\"screen in the demonstration\"></span>")


def card(i, r):
    return (f"<div class=\"lead\"><div class=\"ln\">{i}</div><div>"
            f"<p class=\"say\"><b>{H(r['feature'])}</b> {mark(r['st'])}</p>"
            f"<p class=\"why\">{H(r['why'])}</p>"
            f"<p class=\"vs\"><span><b>Bayzat</b> {vend(r['b'])}</span><span><b>Keka</b> {vend(r['k'])}</span></p>"
            f"</div></div>")


def table(groups, start):
    out = ["<table><colgroup><col class=\"c1\"><col class=\"c2\"><col class=\"c3\"></colgroup>",
           "<thead><tr><th>MubinFlow has</th><th>Bayzat public pages</th><th>Keka public pages</th></tr></thead><tbody>"]
    n = start
    for name, rows in groups:
        out.append(f"<tr class=\"g\"><td colspan=\"3\">{H(name)}</td></tr>")
        for r in rows:
            n += 1
            out.append(f"<tr><td><span class=\"rn\">{n}</span>{H(r['feature'])} {mark(r['st'])}</td><td>{vend(r['b'])}</td><td>{vend(r['k'])}</td></tr>")
    out.append("</tbody></table>")
    return "".join(out), n


def behind_table():
    out = ["<table class=\"bh\"><colgroup><col class=\"d1\"><col class=\"d2\"><col class=\"d3\"><col class=\"d4\"></colgroup>",
           "<thead><tr><th>They have, MubinFlow does not</th><th>Who documents it</th><th>MubinFlow today</th><th>What to say</th></tr></thead><tbody>"]
    for r in R.BEHIND:
        refs = ",".join(str(x) for x in r["src"])
        out.append(f"<tr><td><b>{H(r['what'])}</b></td><td>{H(r['who'])}<sup>{refs}</sup></td><td>{H(r['ours'])}</td><td>{H(r['say'])}</td></tr>")
    out.append("</tbody></table>")
    return "".join(out)


def evidence_map(rows):
    lines = ["# Evidence map for MubinFlow-vs-Bayzat-Keka.pdf (rebuilt 30 Nov 2026)", "",
             "Rebuild: `bash docs/marketing/src/make-compare.sh`. Rows, vendor statuses, source numbers and code paths are in `compare_rows.py`;",
             "`build_compare.py` stops if a named path is missing and writes this file.", "",
             "Vendor evidence: `docs/research/2026-11-30-bayzat-feature-inventory.md` (bz = row number) and `docs/research/2026-11-30-keka-feature-inventory.md` (kk = row or S-id), with their `-sources.md` files.",
             "Our evidence: code paths below (code is the truth); `gap` = row id in `docs/verification/2026-11-29-feature-gap-table.md`.",
             "Build marker: B (filled dot) = a screen path and a server path under packages/api/src exist and a test under packages/api/tests covers it (tests chosen by hand, listed); D (open dot) = screen in the demonstration only.",
             "Statuses mean documented or not in public material, never absence. Both inventories are partial reads (tool extraction of public pages; help-centre bodies and logged-in product not read).", "",
             "| # | Row | Marker | Bayzat | Keka | Inventory refs | Gap row | Screen paths | Server or engine paths | Tests found |",
             "|---|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(rows, 1):
        lines.append("| {} | {} | {} | {} {} | {} {} | bz {}; kk {} | {} | {} | {} | {} |".format(
            i, r["feature"][:70].replace("|", "/"), r["st"], r["b"][0], r["b"][1].replace("|", "/"), r["k"][0], r["k"][1].replace("|", "/"),
            r["ev"]["bz"], r["ev"]["kk"], r["ev"]["gap"], ", ".join(r["code"]), ", ".join(r["api"]) or "none",
            ", ".join(r["tested"]) or "none"))
    lines += ["", "## Where they are ahead (rows in the second table)", "",
              "Each line is drawn from the two inventories (sources in the PDF list) and our status from `docs/verification/2026-11-29-feature-gap-table.md` and LEDGER rulings 24bz, 24cc, 24ci:", ""]
    for r in R.BEHIND:
        lines.append(f"- {r['what']}: {r['who']} Ours: {r['ours']}")
    open(os.path.join(SRC, "evidence-map.md"), "w").write("\n".join(lines) + "\n")


def main():
    rows = all_rows()
    check(rows)
    gc = gap_conflicts(rows)
    if gc:
        print("GAP-TABLE CONFLICTS (vendor listed there, cell says Not documented):", gc)
    total = len(rows)
    kinds = [kind(r) for r in rows]
    n_none, n_one, n_depth = kinds.count("none"), kinds.count("one"), kinds.count("depth")
    n_b = sum(1 for r in rows if r["st"] == "B")
    cards = "".join(card(i + 1, r) for i, r in enumerate(R.LEAD))
    groups = R.TABLE
    ends = GROUPS_PER_PAGE
    chunks, prev, n, tbls = [], 0, len(R.LEAD), []
    for e in ends:
        part = groups[prev:e]
        prev = e
        if part:
            t, n2 = table(part, n)
            tbls.append((t, n + 1, n2))
            n = n2
        else:
            tbls.append(("", n + 1, n))
    assert n == total, (n, total)
    srcs = "".join(f"<li><b>{k}</b> {H(t)}</li>" for k, t in sorted(R.SOURCES))
    says = "".join(f"<div><b>&ldquo;{H(a)}&rdquo;</b> {H(b)}</div>" for a, b in R.SAYS)
    cover = (f"<div class=\"cov\"><div><b>{total}</b><span>differences in our favour, of which</span></div>"
             f"<div><b>{n_none}</b><span>neither vendor documents</span></div>"
             f"<div><b>{n_one}</b><span>one vendor documents nothing nearby</span></div>"
             f"<div><b>{n_depth}</b><span>both document something nearby; ours goes further in the way named</span></div>"
             f"<div><b>{len(R.BEHIND)}</b><span>where they are ahead (page {PAGES})</span></div></div>")
    foot = lambda i: f"<div class=\"foot\"><span>Based on public material retrieved {RETRIEVED}; vendor pages were read by tool and are partial. Confirm in the demo.</span><span>{i} of {PAGES}</span></div>"
    top = lambda t: f"<div class=\"top\"><img src=\"wordmark-ink.svg\" alt=\"MubinFlow\"><span>{t}</span></div>"
    behind_page = PAGES - 1 if PAGES > 3 else 3
    legend = ("<p class=\"legend\"><b>Not documented</b>: nothing found in the public pages we read (not a claim that it is absent). "
              "<b>Partial</b>: a nearby capability is stated, named in the cell. <b>Documented</b>: the vendor states it. "
              "<span class=\"m b\"></span> <b>Built</b>: screen plus a tested server route. <span class=\"m d\"></span> <b>Demo</b>: screen in the demonstration product only. "
              "All on sample data; no client is live yet.</p>")
    doc = f"""<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Bayzat and Keka</title>
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="compare.css"></head><body>

<section class="page" id="p1">
  {top(f"Sales sheet &middot; MubinFlow against Bayzat and Keka &middot; public material, {RETRIEVED}")}
  <h1>Where MubinFlow differs from Bayzat and Keka</h1>
  <p class="lede">Both vendors publish broad products (our inventories list about 230 features for Bayzat and about 200 for Keka). This sheet shows only what differs, in both directions; what we and they both do is left out.</p>
  {legend}
  <h3>Lead with these ten</h3>
  <div class="leads">{cards}</div>
  {cover}
  {tbls[0][0]}
  {foot(1)}
</section>

<section class="page" id="p2">
  {top(f"MubinFlow has, they do not &middot; rows {tbls[1][1]} to {tbls[1][2]}")}
  {tbls[1][0]}
  {foot(2)}
</section>

<section class="page" id="p3">
  {top(f"MubinFlow has, they do not &middot; rows {tbls[2][1]} to {tbls[2][2]}" + "")}
  {tbls[2][0]}
  <h3 class="h3b">When the client says&hellip;</h3>
  <div class="obj">{says}</div>
  {foot(3)}
</section>
""" + (f"""
<section class="page" id="p4">
  {top("Where they are ahead &middot; sources")}
  {behind_table()}
  <h3 class="h3b">Sources, retrieved {RETRIEVED} (numbers in the tables point here)</h3>
  <ul class="src">{srcs}</ul>
  <p class="note">Vendor pages were read through a tool that extracts each page; help-centre bodies behind a login were not read, so a vendor may document more than we saw. Our status comes from the code (evidence map: docs/marketing/src/evidence-map.md). Nothing here says a rule or figure meets a legal requirement.</p>
  {foot(4)}
</section>
""" if PAGES == 4 else "") + "\n</body></html>"
    open(os.path.join(SRC, "page.html"), "w").write(doc)
    evidence_map(rows)
    print(f"rows={total} lead={len(R.LEAD)} table={total - len(R.LEAD)} none={n_none} one={n_one} depth={n_depth} built={n_b} demo={total - n_b} behind={len(R.BEHIND)}")


if __name__ == "__main__":
    main()
