"""Readers for the files the master inventory is built from.

Run from the repository root through build_master.py. Nothing here writes a file.
Sources read: features-src/manifest.txt (the catalogue spine), docs/verification/2026-11-29-feature-inventory.md
(evidence per catalogue id), 2026-11-29-feature-gap-table.md (vendor codes per feature), marketing/src/compare_rows.py
(Bayzat and Keka cells for the 46 comparison rows) and inventory/zoho-research.md (Zoho cells for the same rows).
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
R = ROOT + "/"


def load_manifest():
    rows, mods, mod = [], {}, None
    for line in open(R + "docs/marketing/features-src/manifest.txt", encoding="utf8"):
        line = line.rstrip("\n")
        if line.startswith("## "):
            p = [x.strip() for x in line[3:].split("|")]
            mod = p[0]
            mods[mod] = p[1]
            continue
        if line.startswith("#") or not line.strip():
            continue
        p = [x.strip() for x in line.split("|")]
        rows.append(dict(ids=p[0], name=p[1], sent=p[2], tag=p[3], ev=p[4] if len(p) > 4 else "", mod=mod))
    return rows, mods


def load_gap():
    gap = {}
    for line in open(R + "docs/verification/2026-11-29-feature-gap-table.md", encoding="utf8"):
        if re.match(r"\| [A-Z]{2}-\d+ \|", line):
            p = [x.strip() for x in line.strip().strip("|").split("|")]
            gap[p[0]] = dict(id=p[0], feat=p[1], vend=p[2].split(), ours=p[4], ev=p[5], rec=p[6])
    return gap


def load_inv():
    inv = {}
    for line in open(R + "docs/verification/2026-11-29-feature-inventory.md", encoding="utf8"):
        m = re.match(r"\| (\d{1,2}\.\d{2}) \|", line)
        if m:
            p = [x.strip() for x in line.strip().strip("|").split("|")]
            inv[p[0]] = dict(id=p[0], feat=p[1], ev=p[2], who=p[3] if len(p) > 3 else "",
                             state=p[4] if len(p) > 4 else "", note=p[5] if len(p) > 5 else "")
    return inv


def load_compare():
    """{key: dict(b=(status,note), k=(status,note), z=(status,note))} for the 46 comparison rows."""
    sys.path.insert(0, R + "docs/marketing/src")
    sys.dont_write_bytecode = True
    import compare_rows as c  # noqa
    out = {}
    for r in c.LEAD + c.TABLE:
        out[r["key"]] = dict(b=(r["b"][0], r["b"][1]), k=(r["k"][0], r["k"][1]), name=r["name"], z=None)
    z = {}
    in_t = False
    for line in open(R + "docs/marketing/inventory/zoho-research.md", encoding="utf8"):
        if line.startswith("## 2. The 46"):
            in_t = True
            continue
        if in_t and line.startswith("## 3."):
            break
        m = re.match(r"\| (\d+) \| (\w+) \| .*? \| (ND|P|D) \| (.*?) \| ([^|]*) \|\s*$", line)
        if in_t and m:
            z[m.group(2)] = (m.group(3), m.group(4)[:160])
    for k in out:
        out[k]["z"] = z.get(k)
    return out


def nav_areas():
    """{area id: nav registry file}"""
    m = {}
    d = R + "apps/web/src/nav/areas/"
    for f in sorted(os.listdir(d)):
        t = open(d + f, encoding="utf8").read()
        for a in re.findall(r'id: "([a-z\-]+\.[a-z0-9\-]+)"', t):
            m.setdefault(a, "apps/web/src/nav/areas/" + f)
    return m


PATH_RE = re.compile(r"(?:apps/web/src/|packages/)?[A-Za-z0-9_\-\.]+(?:/[A-Za-z0-9_\-\.\[\]]+)+/?")


def resolve(tok):
    tok = tok.strip().strip("`,;.)(").rstrip("/")
    for c in (tok, "apps/web/src/" + tok, "packages/" + tok):
        if tok and os.path.exists(R + c):
            return c
    return None


def paths_from(text):
    out = []
    for m in PATH_RE.finditer(text or ""):
        t = m.group(0)
        if t.startswith("/v1") or re.match(r"^(GET|POST|PUT|DELETE)", t):
            continue
        r = resolve(t)
        if r and r not in out:
            out.append(r)
    return out


def areas_from(text):
    out = []
    for m in re.finditer(r"areas?: ([a-z0-9\.\-, ]+?)(?:;|$)", text or ""):
        for a in m.group(1).split(","):
            a = a.strip()
            if re.match(r"^[a-z]+\.[a-z0-9\-]+$", a) and a not in out:
                out.append(a)
    return out
