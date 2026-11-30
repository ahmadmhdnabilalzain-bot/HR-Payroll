"""Regenerate script.md from vo/vo.json and the measured timeline."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
dur = {s["id"]: s for s in tl["scenes"]}
vis = {
    "S01": "Ink. A paper hairline draws; 'Month end.' and '28 October' set in small type. No voice.",
    "S02": "Kinetic type: the first sentence in grey, then 'It pays its people.' large, with a short rule.",
    "S03": "Four sheets (Hours, Leave, Salaries, Books) arrive with their own headcounts (illustrative), then drift apart under a large not-equal sign.",
    "S04": "One figure, AED 933,730.94, with no context. 'Why is it this?' A silent beat.",
    "S05": "A paper plane rises over the ink. Wordmark, a hairline, the descriptor, 'One platform.'",
    "S06": "Home: the figure rolls up under a close camera that pulls back to the pay-run spine and KPI strip, then pushes to 'Review and sign off'.",
    "S07": "People workspace: list, record, tabs Time then Documents.",
    "S08": "Pay-run sign-off: the in-the-file figure rolls to 908,430.94; the held row is highlighted and the two Fix rows (14,500.00 and 10,800.00) appear.",
    "S09": "A six-node chain, Attendance to Ledger, lights as spoken; a sample payroll posting (938,680.94 = 933,730.94 + 4,950.00).",
    "S10": "Ink. Eleven module names light in turn; 'One record underneath all of it.'",
    "S11": "Home dims; the Why this number drawer lists the six changes from September's 926,410.18 to 933,730.94 and the file; then the four source statuses.",
    "S12": "Payslip sheet; the camera travels to 'Not computed on this payslip' and each line highlights.",
    "S13": "Two named people (signs off, releases); a chained audit table; one entry edited; the check line reads 'Chain broken at entry 11: its fingerprint no longer matches'.",
    "S14": "The Hide amounts switch flips; the screen, an export grid and the payslip PDF all mask their figures.",
    "S15": "Arabic Home (strings from the product's right-to-left page), the phone Home, then the command surface answering 'overtime in october' from records.",
    "S16": "Ink. 'Figures you can question, and a trail you can check.'",
    "S17": "Paper. MubinFlow wordmark only. No voice.",
}
act = {"S02": "Act I. The problem everyone lives with", "S05": "Act II. One system that does the job properly",
       "S11": "Act III. The proof", "S16": "Close"}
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
        o += [f"> {l['text']}" for l in sc["lines"]]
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
