"""Find the page of each module heading in the rendered PDF; write build/pages.json.

Usage: python3 pages.py build/features.pdf
Page 1 also holds the contents, so a title seen once there is the contents line only.
Prints STABLE when the numbers match the previous pass.
"""
import json
import os
import re
import subprocess
import sys

pdf = sys.argv[1]
d = os.path.dirname(pdf)
out = os.path.join(d, "pages.json")
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
html = open(os.path.join(d, "features.html")).read()
mods = re.findall(r'<h2 id="m-([a-z]+)">([^<]*)<', html)
texts = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout
         for i in range(1, n + 1)]
pages = {}
for key, title in mods:
    t = title.replace("&amp;", "&").strip()
    for i, tx in enumerate(texts, 1):
        c = sum(1 for line in tx.splitlines() if line.strip() == t)
        if c >= (2 if i == 1 else 1):
            pages[key] = i
            break
old = json.load(open(out)) if os.path.exists(out) else {}
json.dump(pages, open(out, "w"), indent=1)
print("pages:", n, "headings found:", len(pages), "of", len(mods))
print("STABLE" if old == pages else "CHANGED")
