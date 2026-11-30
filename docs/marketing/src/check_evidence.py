"""Check every inventory row's evidence (nav areas, API routes) against the current code.

Run from the repository root:  python3 docs/marketing/src/check_evidence.py
Prints rows whose named areas or routes are not found in the current tree.
"""
import glob
import re

INV = "docs/verification/2026-11-29-feature-inventory.md"


def read(path):
    try:
        return open(path, errors="ignore").read()
    except OSError:
        return ""


def main():
    rows = []
    for line in open(INV).read().splitlines():
        if re.match(r"^\| \d+\.\d+ ", line):
            rows.append([x.strip() for x in line.strip().strip("|").split("|")])
    web = "".join(read(p) for p in glob.glob("apps/web/src/**/*.ts*", recursive=True))
    api = "".join(read(p) for p in glob.glob("packages/contract/src/**/*.ts", recursive=True))
    bad = 0
    for c in rows:
        rid, feat, where = c[0], c[1], c[2]
        miss = []
        m = re.search(r"areas: ([^;]*)", where)
        if m:
            for a in re.split(r",\s*", m.group(1)):
                a = a.strip()
                if a and a not in web:
                    miss.append("area " + a)
        for r in re.findall(r"(?:GET|POST|PUT|PATCH|DELETE)(?:/[A-Z]+)*\s+(/v1/[^\s,;)]*)", where):
            base = r.split("{")[0].rstrip("/")
            if base not in api:
                miss.append("route " + r)
        if miss:
            bad += 1
            print(rid, feat, miss)
    print(len(rows), "rows,", bad, "with a missing item")


main()
