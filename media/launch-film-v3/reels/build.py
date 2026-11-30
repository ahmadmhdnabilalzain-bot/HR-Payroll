"""The module reels (9:16, 58 s each): one definition per reel -> voice script, voice stem and timings, and the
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

REELS = {
 "Reel1": ("HR and Payroll", [
  dict(foot(4, ("F05a", 1, 1.5, 5.5)), say="Every month, it all comes down to one figure."),
  q(5, "Why is it this number?", "this", "And someone has to ask: why is it this number?"), WM,
  dict(type="figure", len=5, say="Payday. One figure, for thirty-one people."),
  dict(type="missing", len=6, say="Before anyone signs, it checks for what is missing."),
  dict(type="answer", len=7, say="And the answer is on the page: who left, who joined, and what changed."),
  dict(type="sig", len=6, say="So the one who asked can sign. One signs off, another releases."),
  dict(type="file", len=6, say="And where your bank's channel is connected, the salary file is sent over it.", wword="where"),
  dict(foot(5, ("F24b", 1, 1.0, 3.0), ("F24a", 1, 2.0, 5.0)), say="Ready for the day you promised."), end()]),
 "Reel2": ("CRM and Sales", [
  dict(foot(3, ("F10a", 1, 1.0, 4.0)), say="A sale starts as a conversation."),
  q(6, "Who is following this up?", "this", "Then someone asks: who is following this up? And what is it worth?"), WM,
  card(8, "w8-crm-pipeline", [262, 440, 800, 420], "Pipeline", ["Every opportunity,", "at its stage."], "With its value and its chance beside it.", "Every opportunity sits at its stage, with its value and its chance beside it."),
  card(7, "w8-crm", [255, 330, 420, 175], "Forecast", ["A figure you", "can explain."], "Each opportunity counts at its stage's chance.", "So the forecast is a figure you can explain, not a guess."),
  card(7, "w8-crm", [940, 330, 450, 175], "Quotations", ["A second person", "signs off."], "Above the limit, never your own.", "A quotation above the limit waits for a second person to sign off."),
  card(7, "w8-crm-reports", [262, 285, 720, 330], "Sales reports", ["The weekly questions,", "already answered."], None, "And the questions you ask every week are already answered."),
  dict(foot(3, ("F27", 2, 1.0, 4.0)), say="From the first conversation to the invoice."), end()]),
 "Reel4": ("Finance and Bookkeeping", [
  dict(foot(3, ("F14b", 1, 0.5, 3.5)), say="Month end. The books have to agree."),
  q(6, "Who checked this?", "checked", "And every month, someone asks: who checked this?"), WM,
  card(8, "L10-journal-pr", [240, 160, 600, 300], "Payroll", ["Signed off.", "Posted to your books."], "By itself, the moment it is signed off.", "When payroll is signed off, it goes into your books by itself."),
  card(7, "w8-sales-aging", [255, 200, 760, 380], "Customers", ["What you are owed,", "by age."], None, "What customers owe you is in front of you, by age."),
  card(8, "w8-tax-vat", [255, 190, 760, 380], "VAT return", ["The workings,", "prepared."], "Prepared for filing. Nothing is sent to the authority.", "And the workings for your VAT return are prepared, with what still needs settling."),
  card(6, "w8-einvoice-checks", [255, 210, 760, 400], "Invoices", ["Checked before", "they go out."], None, "Invoices are checked before they go out."),
  dict(foot(3, ("F27", 2, 1.0, 4.0)), say="So when someone asks, there is an answer."), end()]),
 "Reel5": ("Hiring and Talent", [
  dict(foot(4, ("F10b", 2, 1.5, 5.5)), say="A good hire is easy to lose in a spreadsheet."),
  q(6, "Who is waiting on whom?", "waiting", "Who is waiting on whom? Nobody is quite sure."), WM,
  card(7, "w8-hiring", [255, 190, 760, 330], "Recruiting", ["Open positions.", "Who is waiting."], None, "Every open position shows who it is waiting on."),
  card(8, "w8-recruit-board", [255, 300, 760, 420], "Pipeline", ["Candidates,", "stage by stage."], "Each stage has an owner and a target in days.", "Candidates move stage by stage, and each stage has an owner."),
  card(7, "w8-okr-dashboard", [255, 200, 760, 400], "Objectives", ["From the first day,", "clear objectives."], None, "From the first day, everyone can see what they are working towards."),
  card(7, "w8-learning", [255, 210, 760, 380], "Learning", ["Courses, and who", "has taken them."], None, "And learning sits in the same place: courses, and who has taken them."),
  dict(foot(4, ("F10a", 1, 1.0, 5.0)), say="People grow in the system that pays them."), end()]),
 "Reel6": ("Insights and Reports", [
  dict(foot(3, ("F01", 1, 2.0, 5.0)), say="Monday morning. The board wants numbers."),
  q(6, "Where did this figure come from?", "this", "And the first question is always: where did this figure come from?"), WM,
  card(8, "w8-reports", [255, 195, 760, 400], "Reports", ["Ask for a report", "in plain words."], "Each report comes straight from this month's data.", "Ask for a report in plain words. Each one comes straight from this month's data."),
  card(8, "w8-rep-summary", [255, 200, 820, 420], "Payroll summary", ["This month,", "beside last month."], None, "This month sits beside last month, and every change is shown."),
  card(6, "w8-rep-headcount", [255, 210, 760, 400], "Headcount", ["Who joined.", "Who left."], None, "Who joined, who left, department by department."),
  dict(type="chain", len=6, say="And every change leaves a trail."),
  dict(foot(3, ("F31a", 2, 2.5, 5.5)), say="So the numbers can be trusted."), end()]),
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
