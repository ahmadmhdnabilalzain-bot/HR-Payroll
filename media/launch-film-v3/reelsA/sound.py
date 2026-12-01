"""Write reelsA/<reel>/sound.json from the voice timings: where the sting starts, the reel's length, and the library
effects on the chosen cuts (each cut is 0.45 s before its line; the sound starts as the previous line ends).
   python3 reelsA/sound.py <reel> <lineId=file[:under]> ..."""
import sys, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); reel = sys.argv[1]; vo = json.load(open(os.path.join(HERE, reel, "vo.json"))); L = {l["id"]: l for l in vo["lines"]}
sting = round((round((L["end"]["start"] - 0.34) * 30)) / 30, 4); fx = []
for a in sys.argv[2:]:
    k, f = a.split("="); f, *u = f.split(":"); fx.append({"t": round(L[k]["start"] - 0.42, 3), "file": f + ".wav", "under": float(u[0]) if u else 12.0, "cut": k})
json.dump({"sting": sting, "total": round(sting + 5.0, 4), "music_under": 9.0, "sting_under": 7.0, "effects": fx}, open(os.path.join(HERE, reel, "sound.json"), "w"), indent=1); print(sting, len(fx))
