"""Regenerate script.md from vo/vo.json and the measured timeline."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
dur = {s["id"]: s for s in tl["scenes"]}
vis = {
    "S01": "Ink. A hairline draws as a month ruler (31 ticks, the 28th marked); 'Month end.' and '28 October' set small. Behind, out of focus, the figure begins to draw itself from hairline strokes. No voice.",
    "S02": "Kinetic type built word by word on the voice: the first sentence in grey, then 'It pays its people.' large, with a short rule. The figure stays soft in the background.",
    "S03": "Four sheets (Hours, Leave, Salaries, Books) arrive on two depth planes with their own headcounts (illustrative), then drift apart under a large not-equal sign.",
    "S04": "Rack focus: the figure, AED 933,730.94, resolves, locks digit by digit with the decimals last, with no context. 'Why is it this?' A silent beat.",
    "S05": "Paper rises over the ink (the figure rides across the boundary and shrinks to a footnote). Wordmark builds letter by letter, a hairline, the descriptor, 'One platform.'",
    "S06": "Chain 1, one camera over one world. The footnote figure flies to its place as the Home hero, the camera pulls back to the pay-run spine and KPI strip, then pushes to 'Review and sign off' under 'A decision.'",
    "S07": "The camera whips (directional motion blur) to the People workspace: list, record, tabs Time then Documents.",
    "S08": "The camera whips to the Pay-run sign-off: the in-the-file figure rolls to 908,430.94; the held row is highlighted and the two Fix rows (14,500.00 and 10,800.00) appear; 'Held, and shown.' The camera then dives into the spine.",
    "S09": "The spine becomes a six-node chain, Attendance to Ledger, lighting as spoken, with big type for each sentence; a sample payroll posting (938,680.94 = 933,730.94 + 4,950.00). An ink iris opens from the Ledger node.",
    "S10": "Ink. The chain's hairline becomes the ribbon: eleven module names, each large word on its spoken beat, the ribbon lighting node by node; 'One record underneath all of it.'",
    "S11": "The Home figure travels to the corner and the derivation unfolds from it: the six changes from September's 926,410.18 to 933,730.94 and the file; the four source statuses; 'Why this number.'",
    "S12": "A payslip slides under a slow camera to 'Not computed on this payslip'; each line highlights.",
    "S13": "Two named people (signs off, releases); a chained audit rail; one entry edited; the check line reads 'Chain broken at entry 11: its fingerprint no longer matches'.",
    "S14": "The Hide amounts switch flips and a sweep passes: the screen, an export grid and the payslip PDF all mask their figures.",
    "S15": "Split screen. The real Arabic, right-to-left Home beside the real phone Home in a phone frame (phone Home scrolls); then the command surface answering 'overtime in october' from records.",
    "S16": "Ink. The wordmark moves to the corner; 'Figures you can question, and a trail you can check.' builds on the voice; the month ruler returns and the 28th lights.",
    "S17": "Paper opens from the centre. MubinFlow wordmark only. No voice.",
}
act = {"S02": "Act I. The problem everyone lives with", "S05": "Act II. One system that does the job properly",
       "S11": "Act III. The proof", "S16": "Close"}
def merged_text(lines):
    out = []
    for l in lines:
        if out and l.get("grp") is not None and out[-1][1] == l["grp"]:
            out[-1] = (out[-1][0] + " " + l["text"], l["grp"])
        else:
            out.append((l["text"], l.get("grp")))
    return [t for t, _ in out]


o = ["# MubinFlow launch film: script (as recorded)\n",
     f"Voice: Kokoro 82M, {vo['voice']} (British male), speed {vo['speed']}, local, no cloud. Length {tl['total']:.1f} s. 1920x1080, 30 fps.\n",
     "All people and figures are the product's fictional demo data. Rules held: ink, paper and grey only; Sign off / Decide / Fix; no compliance or approval claims; no vendor names; nothing that is not built (no direct bank payment, no native app, no model calls: the command surface is described as answering from your own records).\n"]
for sc in vo["scenes"]:
    i = sc["id"]
    if i in act:
        o.append(f"\n## {act[i]}\n")
    s = dur[i]
    o.append(f"### {i} ({s['start']:.1f} s, {s['dur']:.1f} s)\n")
    o.append(f"Screen: {vis[i]}\n")
    if sc["lines"]:
        o.append("Voice:\n")
        o += [f"> {t}" for t in merged_text(sc["lines"])]
        o.append("")
    else:
        o.append("Voice: none.\n")
o.append("""
## Claim check

| Statement | Basis |
|---|---|
| 933,730.94 net, 908,430.94 in the file, 25,300.00 held, 148 and 146 people | Home and pay-run screens of concept D; LEDGER headline numbers |
| Salary file built and checked before anyone sends it | wps package SIF generate and validate (inventory 8.01, 8.03); nothing is sent to a bank (8.05, 8.06) |
| Gratuity and final settlement from the same record | engine gratuity and settlement (7.12, 7.13) |
| Posts to the company's ledger when a run is signed off | payroll journal on approval (20.06); the entry is labelled "sample entry" |
| Why this number: rule, inputs, source status | explain trace (24.01) |
| Every payslip lists what was not calculated | not-computed.ts (24.02); wording shortened from the engine's list |
| One person signs, a different person releases | pay-run chain, no repeat signer (24.03) |
| Audit trail chained, a changed line is detected | hash-chained, verify (21.05, 24.08); message text from reports/screens/Audit.tsx; entry 11 is the demo's own tamper point |
| Hide amounts: screen, exports, PDF | 21.13, 24.06 |
| Arabic and English; phone | Arabic is a visible option and the Arabic sweep is still open, so the film never says "fully"; phone means the phone layout of the web product |
| Answers from your own records, source shown | rule-based finder (22.02, 22.03); concept D's own footer text |
""")
open(os.path.join(ROOT, "script.md"), "w").write("\n".join(o))
