"""Read the page of each section heading from the rendered PDF and write build/pages.json.

Usage: python3 docs/marketing/src/pages.py docs/marketing/src/build/guide.pdf
Prints CHANGED when the numbers differ from the previous file (so the build repeats).
"""
import json
import os
import re
import subprocess
import sys

pdf = sys.argv[1]
out = os.path.join(os.path.dirname(pdf), "pages.json")
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
texts = []
for i in range(1, n + 1):
    texts.append(subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), "-layout", pdf, "-"],
                                capture_output=True, text=True).stdout)
# the manifest tells us the headings
heads = {}
html = open(os.path.join(os.path.dirname(pdf), "guide.html")).read()
for key, title in re.findall(r'<section class="mod" id="m-([a-z]+)"><div class="mh"><span class="mnum">\d+</span><h2>([^<]+)</h2>', html):
    heads["m-" + key] = title.replace("&amp;", "&")
heads.update({"about": "About this guide", "roles": "Roles and access", "lang": "Arabic and English",
              "devices": "Phone and desktop", "controls": "Security and audit controls",
              "integrations": "Integrations and exports", "notcomputed": "Not computed, stated on every payslip",
              "planned": "Planned", "status": "How to read the status"})
pages = {}
first_body = 3  # cover, contents, about are 1 to 3; search from page 2 for "about"
for key, title in heads.items():
    start = 3 if key != "about" else 2
    for i in range(start, n + 1):
        lines = [l.strip() for l in texts[i - 1].splitlines()]
        if any(l == title or re.fullmatch(r"\d\d\s+" + re.escape(title) + r"(\s+\d+ features.*)?", l) for l in lines):
            pages[key] = i
            break
old = json.load(open(out)) if os.path.exists(out) else {}
json.dump(pages, open(out, "w"), indent=1)
print("pages:", n, "headings found:", len(pages), "of", len(heads))
missing = [k for k in heads if k not in pages]
if missing:
    print("MISSING", missing)
print("CHANGED" if old != pages else "STABLE")
