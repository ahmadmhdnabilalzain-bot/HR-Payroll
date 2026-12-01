"""Copy standard, section 5.2: search every voice line and every word the reels put on screen for wording that may
not be used.   python3 reelsA/copycheck.py     (voice: reelsA/reel*/script.json; on screen: kit/src/reelsA/*.tsx strings)"""
import re, json, glob, os
HERE = os.path.dirname(os.path.abspath(__file__))
BAD = r"paid|pays on|on time|complian|certif|approv|guarantee|\bbest\b|leading|seamless|powerful|revolution|world-class|cutting|!|keka|[؀-ۿ]|arabic|price list|\bfree\b|discount"
hits = 0; n = 0
for f in sorted(glob.glob(os.path.join(HERE, "reel*", "script.json"))):
    for sc in json.load(open(f))["scenes"]:
        for l in sc["lines"]:
            for t in (l["text"], l.get("say", "")):
                n += 1
                if re.search(BAD, t, re.I): hits += 1; print("VOICE", os.path.basename(os.path.dirname(f)), l["id"], t)
for f in sorted(glob.glob(os.path.join(HERE, "..", "kit", "src", "reelsA", "*.tsx"))):
    for ln in open(f):
        if ln.lstrip().startswith(("//", "/*", "*", "import")): continue
        for t in re.findall(r'(?:kicker|sub|value|text)="([^"]+)"', ln) + [x for g in re.findall(r'(?:head|lines)=\{\[(.*?)\]\}', ln) for x in re.findall(r'"([^"]+)"', g)] + re.findall(r'const TAG = "([^"]+)"', ln):
            n += 1
            if re.search(BAD, t, re.I): hits += 1; print("SCREEN", os.path.basename(f), t)
print(f"strings checked: {n}; hits: {hits}")
