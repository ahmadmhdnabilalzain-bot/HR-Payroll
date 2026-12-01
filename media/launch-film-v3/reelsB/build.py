"""Reels 4 to 6 (9:16, 30 fps): voice script -> voice stem and word timings -> the timing file the composition reads.
Run from media/launch-film-v3:   python3 -I reelsB/build.py Reel4 [Reel5 Reel6]
Each reel is one continuous run of speech: lines follow one another after a short gap (never over 0.5 s). The last
line is the brand line; it is placed so the name is said as the approved sting lights it."""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HERE = os.path.join(ROOT, "reelsB")
SAY = lambda t: t.replace("MubinFlow", "Mewbin Flow").replace("VAT", "V A T")
SPEED, GAP, LEAD, STING, NAME_AT = 0.82, 0.42, 0.75, 5.0, 1.25    # NAME_AT: seconds into the sting at which the brand line starts
for rid in sys.argv[1:]:
    src = json.load(open(os.path.join(HERE, rid, "lines.json")))
    lines = []
    for i, l in enumerate(src["lines"]):
        d = dict(id=l["id"], text=l["text"], gap=l.get("gap", GAP), spd=l.get("spd", SPEED))
        if SAY(l["text"]) != l["text"]: d["say"] = SAY(l["text"])
        lines.append(d)
    script = dict(voice="am_fenrir", lang="en-us", fps=30, total=80.0, speed=SPEED, scenes=[dict(id="s0", name=src["group"], start=0.0, end=80.0, lead=LEAD, lines=lines)])
    json.dump(script, open(os.path.join(HERE, rid, "script.json"), "w"), indent=1)
    r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "scripts", "tts90.py"), "reelsB/" + rid], capture_output=True, text=True, cwd=ROOT)
    if r.returncode: print(r.stdout[-800:], r.stderr[-1500:]); sys.exit(1)
    vo = json.load(open(os.path.join(HERE, rid, "vo.json"))); L = vo["lines"]; end = L[-1]
    sting = round((end["start"] - NAME_AT) * 30) / 30; total = sting + STING
    words = sum(len(l["text"].split()) for l in L); gaps = [round(L[i + 1]["start"] - L[i]["end"], 2) for i in range(len(L) - 1)]
    vo.update(total=total, totalFrames=round(total * 30), stingFrame=round(sting * 30), group=src["group"])
    for p in (os.path.join(HERE, rid, "vo.json"), os.path.join(ROOT, "kit", "src", "reelsB", rid, "vo.json")): json.dump(vo, open(p, "w"), indent=1)
    print(f"{rid}: {words} words, speech {L[0]['start']:.2f}-{end['end']:.2f} s, total {total:.2f} s, {words / (end['end'] - L[0]['start']) * 60:.0f} wpm, longest gap {max(gaps)} s, voice ends {total - end['end']:.2f} s before the end")
