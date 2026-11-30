"""Write captions (.srt) from the measured voiceover timeline. Long lines are split at
sentence ends and commas into cues of at most 84 characters, timed by character share."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/media/MubinFlow-launch-film.srt"

def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"

def pieces(text, limit=84):
    parts = re.split(r"(?<=[.:?])\s+", text)
    res = []
    for p in parts:
        if len(p) <= limit:
            res.append(p); continue
        sub = re.split(r"(?<=,)\s+", p)
        cur = ""
        for q in sub:
            if cur and len(cur) + len(q) + 1 > limit:
                res.append(cur); cur = q
            else:
                cur = (cur + " " + q).strip()
        if cur: res.append(cur)
    return res

def wrap(t, w=42):
    if len(t) <= w: return t
    words = t.split(); a = "";
    for i, x in enumerate(words):
        if len(a) + len(x) + 1 > len(t) / 2 + 4 and a:
            return a + "\n" + " ".join(words[i:])
        a = (a + " " + x).strip()
    return t

n = 1; lines = []
for sc in tl["scenes"]:
    for l in sc["lines"]:
        ps = pieces(l["text"]); tot = sum(len(p) for p in ps); t = l["start"]; d = l["end"] - l["start"]
        for p in ps:
            dd = d * len(p) / tot
            lines.append(f"{n}\n{ts(t)} --> {ts(t + dd)}\n{wrap(p)}\n"); n += 1; t += dd
open(out, "w").write("\n".join(lines))
print(out, n - 1, "cues")
