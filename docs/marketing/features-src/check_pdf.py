"""Check the rendered PDF against the manifest.

Usage (repository root): python3 docs/marketing/features-src/check_pdf.py [pdf]

Reads the PDF text without -layout (columns are not interleaved), collapses whitespace,
NFKC-normalises, then reports: page count and blank pages, every manifest entry whose name
or sentence is missing from the text, banned words in the text, and the footer on each page.
"""
import os
import re
import subprocess
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
pdf = sys.argv[1] if len(sys.argv) > 1 else "docs/marketing/MubinFlow-Feature-Catalogue.pdf"


def norm(s):
    s = unicodedata.normalize("NFKC", s).replace("­", "").replace("’", "'").replace("‘", "'")
    s = s.replace("-", "")
    return re.sub(r"\s+", " ", s).strip().lower()


def manifest():
    rows = []
    for raw in open(os.path.join(HERE, "manifest.txt"), errors="ignore").read().splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        f = [x.strip() for x in line.split("|")]
        rows.append((f[0], f[1], f[2]))
    return rows


info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
n = int(re.search(r"Pages:\s+(\d+)", info).group(1))
size = re.search(r"Page size:\s+(.*)", info).group(1)
pages = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout
         for i in range(1, n + 1)]
full = norm(" ".join(pages))
bad = 0
print(f"pages: {n}  size: {size}")
if not 7 <= n <= 10:
    print("FAIL page count outside 7 to 10")
    bad += 1
for i, t in enumerate(pages, 1):
    words = len(t.split())
    foot = re.search(r"Page %d of %d" % (i, n), t) and "MubinFlow" in t
    print(f"  page {i}: {words} words, footer {'ok' if foot else 'MISSING'}")
    if words < 80 or not foot:
        bad += 1
rows = manifest()
missing = []
for ids, name, text in rows:
    if norm(name) not in full:
        missing.append(("name", ids, name))
    if norm(text) not in full:
        missing.append(("sentence", ids, name))
print(f"entries in manifest: {len(rows)}; missing from the PDF text: {len(missing)}")
for m in missing:
    print("  MISSING", m)
bad += len(missing)
for b in [r"approv", r"click", r"keka", r"bayzat", r"complian", r"lawful", r"seamless", r"powerful", r"robust",
          r"leverag", r"screenshot"]:
    for i, t in enumerate(pages, 1):
        if re.search(b, norm(t)):
            print(f"  BANNED {b} on page {i}")
            bad += 1
for pat in [r"PARTIAL", r"SECTOR OPTION", r"SERVER ONLY", r"Reading the list", r"built today"]:
    for i, t in enumerate(pages, 1):
        if re.search(pat, t):
            print(f"  STATUS MARK {pat} on page {i}")
            bad += 1
cav = [r"does not", r"not built", r"nothing is sent", r"no live", r"no automatic", r"no link", r"not calculated",
       r"awaits", r"no AI", r"not a scanner", r"is not", r"there is no"]
for ids, name, text in rows:
    for pat in cav:
        if re.search(pat, text, re.I) and "Not computed" not in text:
            print(f"  CAVEAT {pat!r} in: {name}")
            bad += 1
seen = {}
for ids, name, text in rows:
    seen[name] = seen.get(name, 0) + 1
for name, c in seen.items():
    if c > 1:
        print("  DUPLICATE NAME", name)
        bad += 1
print("RESULT", "FAIL" if bad else "PASS")
sys.exit(1 if bad else 0)
