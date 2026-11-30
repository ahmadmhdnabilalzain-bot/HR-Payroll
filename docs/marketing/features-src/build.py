"""Build the MubinFlow features list (HTML) from manifest.txt.

Usage (from the repository root): python3 docs/marketing/features-src/build.py

Checks before it writes anything:
  - every old feature id (old-features.txt, the 12 server rows, the built rows of the
    inventory) is in the manifest or has a reason in DROPPED;
  - every old id is still backed by code (legacy_evidence.py: nav areas, routes, paths);
  - every NEW id names a file that exists;
  - wording rules (banned words, sentence length).
Counts printed on the cover come from the manifest.
"""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import legacy_evidence as L  # noqa: E402

ROOT = os.getcwd()
SRC = os.path.join(ROOT, "docs/marketing/features-src")
OUT = os.path.join(SRC, "build")
DATE = "30 November 2026"

# Old ids that are deliberately not an entry of their own, and why.
DROPPED = {
    "10.04": "Not listed: the payslip states pension contributions are not computed, so the inventory row cannot be stated as a feature without contradicting it.",
    "19.08": "Not listed: pension contribution and late rules are partly computed only; the payslip lists them as not computed.",
    "19.16": "Not listed: VAT 201 and corporate tax exist in the engine only, with no route or screen.",
    "19.17": "Not listed: notice and calendar rules are engine only; they surface through the settlement entries.",
    "20.09": "Not listed: purchase-order matching has engine code but no screen.",
    "8.07": "Not listed: exchange houses are only a label in the record-where-it-went step.",
    "7.25": "Not listed: income tax, ILOE and pension arrears are on the not-computed list, not features.",
    "21.15": "Not a user feature: build-time guards for wording and browser errors.",
    "23.06": "Not a product feature: the offline single-file demo build.",
    "20.02": "Moved to the handover list (H-LE-02): the month-end routes exist on the server only; the demonstration has Periods and close but no accrual or checklist screen (inventory 20.02).",
    "6.09": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (timesheets, inventory 6.09 built, API).",
    "6.10": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (timesheets, inventory 6.10 built, API).",
    "24.11": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (repeat-safe creation, server only).",
    "9.02": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (expense policy, server only).",
    "9.03": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (VAT register and ageing reports, not in the web app).",
    "20.04": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (e-invoice XML import, not in the web app).",
    "24.09": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (ledger integrity anchor, server only).",
    "21.12": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (configuration versions, server only).",
    "24.13": "Moved to the handover list on 30 Nov: no screen in the demonstration shows it (developer guide, served by the API).",
    "24.17": "Welcome film is entry 23.05; the offline demo build is not a product feature.",
}
BANNED = [r"\bapprov", r"\bclick", r"\bkeka\b", r"\bbayzat\b", r"complian", r"lawful", r"\bseamless",
          r"\bpowerful", r"\brobust", r"\bleverag", r"\bscreenshot", r"\bsimply\b", r"\beffortless",
          r"\bcutting-edge", r"\bstreamline", r"\bsuite\b", r"\bsolution\b", r"\bdelve"]
MAX_WORDS = 21


def read(p):
    try:
        return open(p, errors="ignore").read()
    except OSError:
        return ""


def e(s):
    return html.escape(s, quote=False)


def parse():
    mods, cur = [], None
    for raw in read(os.path.join(SRC, "manifest.txt")).splitlines():
        line = raw.strip()
        if not line or (line.startswith("#") and not line.startswith("##")):
            continue
        if line.startswith("##"):
            key, title, blurb = [x.strip() for x in line[2:].split("|", 2)]
            cur = {"key": key, "title": title, "blurb": blurb, "rows": []}
            mods.append(cur)
            continue
        f = [x.strip() for x in line.split("|")]
        if len(f) < 4:
            sys.exit("bad row: " + line)
        cur["rows"].append({"ids": f[0].split("+"), "name": f[1], "text": f[2], "tag": f[3],
                            "paths": [x.split(":", 1)[1] for x in f[4:] if x.startswith("path:")]})
    return mods


def old_ids(inv):
    """Every id the previous list or the code inventory knew as a built feature."""
    ids = {}
    for m in L.parse_manifest():
        for r in m["rows"]:
            ids[r["id"]] = r["name"]
    for iid, name, _ in L.SERVER:
        ids[iid] = name
    for iid, row in inv.items():
        if row["state"].startswith("built") or row["state"].startswith("partly"):
            ids.setdefault(iid, row["name"])
    return ids


def checks(mods):
    errors, notes = [], []
    inv = L.load_inventory()
    corp = L.Corpus()
    # evidence for the old rows, with the legacy checker
    old_mods = L.parse_manifest()
    lerr, _ = L.verify(old_mods, inv, corp)
    errors += ["legacy evidence: " + x for x in lerr]
    # coverage
    listed = set()
    for m in mods:
        for r in m["rows"]:
            for i in r["ids"]:
                if i.startswith("H-"):
                    continue  # on the build list, not built: no evidence expected
                if i.startswith("NEW-"):
                    if not r["paths"] or not all(os.path.exists(p) for p in r["paths"]):
                        errors.append(f"{i} {r['name']}: no existing evidence path")
                else:
                    listed.add(i)
    known = old_ids(inv)
    for i in listed:
        if i not in known:
            errors.append(f"id {i} is not in the old list or the inventory")
    dropped = []
    for i, name in sorted(known.items()):
        if i not in listed:
            if i in DROPPED:
                dropped.append((i, name, DROPPED[i]))
            else:
                errors.append(f"old id {i} {name} is neither listed nor in DROPPED")
    for i in DROPPED:
        if i in listed:
            errors.append(f"{i} is both listed and dropped")
    # wording
    for m in mods:
        for r in m["rows"]:
            txt = r["name"] + " " + r["text"]
            for b in BANNED:
                if re.search(b, txt, re.I):
                    errors.append(f"banned word {b} in: {r['name']}")
            w = len(r["text"].split())
            if w > MAX_WORDS:
                errors.append(f"{w} words (max {MAX_WORDS}): {r['name']}")
            if r["text"].count(". ") > 0:
                errors.append(f"more than one sentence: {r['name']}")
            if not r["text"].endswith("."):
                errors.append(f"no full stop: {r['name']}")
            if r["tag"] not in ("A", "H"):
                errors.append(f"bad tag {r['tag']}: {r['name']}")
    return errors, dropped, listed


def built(mods):
    return [m for m in mods if m["key"] != "handover"]


def page(mods, pages):
    total = sum(len(m["rows"]) for m in built(mods))
    ho = sum(len(m["rows"]) for m in mods if m["key"] == "handover")
    wordmark = read(os.path.join(ROOT, "docs/brand/logo/final/mubinflow-wordmark-ink.svg"))
    wordmark = wordmark.replace('role="img" aria-label="MubinFlow"', 'role="img" aria-label="MubinFlow" class="wm"')
    toc = "".join(
        f'<li><span class="tl">{e(m["title"])}</span><span class="tn">{len(m["rows"])}</span>'
        f'<span class="tp">p. {pages.get(m["key"], "")}</span></li>' for m in mods)
    body = []
    for m in mods:
        body.append(f'<section class="mod"><h2 id="m-{m["key"]}">{e(m["title"])}</h2>'
                    f'<p class="blurb">{e(m["blurb"])}</p>')
        for r in m["rows"]:
            body.append(f'<p class="f"><b>{e(r["name"])}.</b> {e(r["text"])}</p>')
        body.append("</section>")
    css = read(os.path.join(SRC, "features.css"))
    return f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<title>MubinFlow features</title><style>{css}</style></head><body>
<header class="cover">
<div class="lh">{wordmark}<span class="lhr">Features · {DATE}</span></div>
<h1>HR, payroll and finance for UAE companies, in one system.</h1>
<p class="lede">Everything MubinFlow does, grouped by module, with a line on what each feature is. {total} features in {len(built(mods))} modules, and {ho} more available at handover.</p>
<p class="key">Shown in the product demonstration on sample data; no client is live yet.</p>
<ol class="toc">{toc}</ol>
</header>
<main>{"".join(body)}</main></body></html>"""


def main():
    os.makedirs(OUT, exist_ok=True)
    mods = parse()
    errors, dropped, listed = checks(mods)
    if errors:
        print("ERRORS")
        for x in errors:
            print("  ", x)
        sys.exit(1)
    pages = {}
    pj = os.path.join(OUT, "pages.json")
    if os.path.exists(pj):
        pages = json.load(open(pj))
    open(os.path.join(OUT, "features.html"), "w").write(page(mods, pages))
    total = sum(len(m["rows"]) for m in built(mods))
    print("entries:", total, "modules:", len(mods), "old ids covered:", len(listed))
    for m in mods:
        print(f"  {m['key']:12s} {len(m['rows']):3d}")
    json.dump({"entries": total, "dropped": dropped}, open(os.path.join(OUT, "report.json"), "w"), indent=1)


main()
