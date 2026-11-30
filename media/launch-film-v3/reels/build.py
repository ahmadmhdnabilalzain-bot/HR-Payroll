"""The module reels (9:16, about 60 s each): one definition per reel -> voice script, voice stem and timings, and the
data file the ReelFilm composition reads (kit/src/main/data/reels.json).
Run from media/launch-film-v3:  python3 -I reels/build.py [reel ids...]      then  bash kit/scripts/syncmain.sh
Every product-proof moment is a real capture (kit/public/cap); regions are page px of the 1440-wide capture."""
import json, os, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MF = lambda t: t.replace("MubinFlow", "Moo-been Flow").replace("VAT", "V A T").replace("CRM", "C R M")
END = "MubinFlow. Everything in its place. Everything in flow."
def clip(s, t, i, o): return dict(shot=s, take=t, file=f"{s}_take{t}.mp4", tin=i, tout=o)
def foot(l, *c): return dict(type="footage", len=l, clips=[clip(*x) for x in c])
def q(l, text, mark, say): return dict(type="question", len=l, text=text, mark=mark, say=say, wword=text.split()[0].lower())
def card(l, src, region, kicker, lines, sub, say): return dict(type="card", len=l, src=src, region=region, kicker=kicker, lines=lines, sub=sub, say=say)
WM = dict(type="wordmark", len=3, say="This is MubinFlow.")
def end(): return dict(type="end", len=12, say=END)

def st(l, words, kicker, say, seals=99): return dict(type="stations", len=l, words=words, kicker=kicker, seals=seals, say=say)
def fig(l, value, cents, kicker, caption, say): return dict(type="figure", len=l, value=value, cents=cents, kicker=kicker, caption=caption, say=say)
def stmt(l, lines, say): return dict(type="statement", len=l, lines=lines, say=say)

# The standard of the main film, kept in every reel: footage, designed motion and product proof in turn.
# Product proof is two moments (about a quarter of the running time); nothing is a tour of screens.
REELS = {
 "Reel1": ("HR and Payroll", [
  dict(foot(4, ("F05a", 1, 1.5, 5.5)), say="Every month, it all comes down to one figure."),
  q(5, "Why is it this number?", "this", "And someone has to ask: why is it this number?"), WM,
  dict(foot(4, ("F17", 2, 1.0, 5.0)), say="Payday is three days away."),
  dict(type="figure", len=5, say="One figure, for thirty-one people."),
  dict(type="answer", len=7, say="And the answer is on the page: who left, who joined, and what changed."),
  dict(type="sig", len=6, say="So the one who asked can sign. One signs off, another releases."),
  dict(type="file", len=6, say="And where your bank's channel is connected, the salary file is sent over it.", wword="where"),
  dict(foot(5, ("F24b", 1, 1.0, 3.0), ("F24a", 1, 2.0, 5.0)), say="Ready for the day you promised."), end()]),
 "Reel2": ("CRM and Sales", [
  dict(foot(4, ("F10a", 1, 1.0, 5.0)), say="A client relationship starts as a conversation."),
  q(6, "Who is following this up?", "this", "Then someone asks: who is following this up? And what is it worth?"), WM,
  dict(foot(4, ("F13", 2, 0.5, 4.5)), say="Too often, the answer walked out of the room."),
  st(8, ["New", "Contacted", "Meeting", "Application", "Under review"], "ONE CLIENT · ONE TRAIL", "With MubinFlow, every opportunity moves stage by stage, and nothing is left in someone's head."),
  card(7, "w8-crm-pipeline", [262, 470, 500, 390], "Pipeline", ["Every opportunity,", "at its stage."], "With its value and its chance beside it.", "Each one shows its value and its chance."),
  fig(6, "380,550", ".00", "WEIGHTED FORECAST", "What the pipeline is worth, stage by stage.", "So the forecast is a figure you can explain, not a guess."),
  card(7, "w8-crm", [940, 330, 450, 175], "Quotations", ["A second person", "signs off."], "Above the limit, never your own.", "And a quotation above the limit waits for a second person to sign off."),
  dict(foot(4, ("F27", 2, 1.0, 5.0)), say="From the first conversation to the signed quotation."), end()]),
 "Reel4": ("Finance and Bookkeeping", [
  dict(foot(4, ("F14b", 1, 0.5, 4.5)), say="Month end. The books have to agree."),
  q(5, "Who checked this?", "checked", "And every month, someone asks: who checked this?"), WM,
  dict(foot(4, ("F05b", 2, 1.0, 5.0)), say="Usually, the answer is a phone call."),
  card(7, "w8-intel-fraud", [258, 566, 570, 304], "Payroll checks", ["Checked before", "the money moves."], "Each line says what to check, and why.", "With MubinFlow, before the money moves, you see what needs a second look."),
  dict(type="books", len=7, say="Bank lines meet their matches, and what does not match is left for you to decide."),
  card(7, "L10-journal-pr", [240, 160, 600, 300], "Payroll", ["Signed off.", "In your books."], "By itself, the moment it is signed off.", "And when payroll is signed off, it goes into your books by itself."),
  dict(foot(4, ("F27", 2, 1.0, 5.0)), say="So when someone asks, there is an answer."),
  dict(foot(4, ("F31b", 1, 2.0, 6.0)), say="Nothing paid twice. Nothing unseen."), end()]),
 "Reel5": ("Hiring and Talent", [
  dict(foot(4, ("F10b", 2, 1.5, 5.5)), say="A good hire is easy to lose in a spreadsheet."),
  q(5, "Who is waiting on whom?", "waiting", "Who is waiting on whom? Nobody is quite sure."), WM,
  dict(foot(4, ("F10a", 1, 1.0, 5.0)), say="Meanwhile, the best candidate takes another offer."),
  st(8, ["Applied", "Screening", "Interview", "Offer", "Hired"], "ONE CANDIDATE · ONE TRAIL", "With MubinFlow, every candidate moves stage by stage, and each stage has an owner."),
  card(7, "w8-recruit-board", [255, 300, 560, 420], "Pipeline", ["Candidates,", "stage by stage."], "Each stage has an owner and a target in days.", "You can see who is waiting, and for how long."),
  card(7, "w8-okr-dashboard", [255, 200, 560, 400], "Objectives", ["From the first day,", "clear objectives."], None, "And from the first day, everyone can see what they are working towards."),
  dict(foot(4, ("F02b", 1, 1.0, 5.0)), say="People grow in the system that pays them."),
  dict(foot(4, ("F09", 1, 0.5, 4.5)), say="Hire well. Keep them growing."), end()]),
 "Reel6": ("Insights and Reports", [
  dict(foot(4, ("F01", 1, 2.0, 6.0)), say="Monday morning. The board wants numbers."),
  q(6, "Where did this figure come from?", "this", "And the first question is always: where did this figure come from?"), WM,
  dict(foot(4, ("F09", 2, 1.0, 5.0)), say="A number nobody can explain is a number nobody trusts."),
  card(7, "w8-rep-builder", [262, 300, 540, 400], "Report builder", ["Build the report", "you were asked for."], "From the records themselves.", "With MubinFlow, you build the report you were asked for, from the records themselves."),
  fig(6, "19,669", ".06", "OCTOBER AGAINST SEPTEMBER · LOWER BY", "And the report says why.", "The figure comes with its reason."),
  card(7, "w8-assist", [205, 410, 740, 320], "Assistant", ["Ask in your", "own words."], "Each answer names the rule it followed.", "Ask in your own words. Each answer names the rule it followed, and the records it read."),
  dict(type="chain", len=6, say="And every change leaves a trail."),
  dict(foot(4, ("F31a", 2, 2.5, 6.5)), say="Numbers you can stand behind."), end()]),
}
only = sys.argv[1:] or list(REELS)
out = []
for rid, (group, beats) in REELS.items():
    t = 0.0; scenes = []
    for i, b in enumerate(beats):
        b["start"] = t; t += b["len"]
        ln = dict(id=f"l{i}", text=b["say"]);  say = MF(b["say"])
        if say != b["say"]: ln["say"] = say
        scenes.append(dict(id=f"s{i}", name=b["type"], start=b["start"], end=b["start"] + b["len"], lead=0.35 if b["type"] != "end" else 0.8, lines=[ln]))
    total = t
    d = os.path.join(ROOT, "reels", rid); os.makedirs(d, exist_ok=True)
    json.dump(dict(voice="am_fenrir", lang="en-us", fps=24, total=total, speed=0.95, scenes=scenes), open(os.path.join(d, "script.json"), "w"), indent=1)
    if rid in only:
        r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "scripts", "tts90.py"), "reels/" + rid], capture_output=True, text=True, cwd=ROOT)
        tail = [x for x in r.stdout.splitlines() if x.startswith(("words", "OVERRUN"))]; print(rid, total, *tail)
        shutil.copy(f"/tmp/claude-0/media/reels/{rid}/vo/vo_full.wav", os.path.join(ROOT, "kit", "public", "main", f"vo_{rid}.wav"))
    vo = json.load(open(os.path.join(d, "vo.json")))
    for i, b in enumerate(beats):
        l = vo["lines"][i]
        if "wword" in b:
            k = next((j for j, w in enumerate(l["words"]) if w["w"].lower().startswith(b["wword"])), 0); b["w"] = round(l["words"][k]["s"] - b["start"], 3)
    out.append(dict(id=rid, group=group, total=total, beats=[{k: v for k, v in b.items() if k not in ("say", "wword")} for b in beats]))
json.dump(out, open(os.path.join(ROOT, "kit", "src", "main", "data", "reels.json"), "w"), indent=1)
print("reels.json:", [(r["id"], r["total"]) for r in out])
