# MubinFlow launch film: script

Target 3:20 to 3:40, 1920x1080, 30 fps. Voice: calm, British, male. Scene
length is driven by the measured voiceover. Every figure on screen is the
product's fictional demo data and the film says so in its last frames
("All people and figures in this film are fictional").

Rules held: ink, paper, grey only; words "Sign off", "Decide", "Fix"; no
compliance or approval claims; no vendor names; nothing that is not built
(no direct bank payment, no native app, no model calls).

## Act I. The problem everyone lives with

**S01 Open** (no voice, about 4 s)
- Screen: paper. A hairline draws across. "Month end." sets in small type.

**S02 The ritual**
- VO: Every month, a company does the same quiet, difficult thing.
  It pays its people.
- Screen: "It pays its people." in display type, word by word, masked.

**S03 The scatter**
- VO: The hours sit in one tool. The leave in another. The salaries in a
  spreadsheet. The books belong to someone else. And nothing agrees with
  anything.
- Screen: four labelled planes (Hours, Leave, Salaries, Books) drift
  apart; a hairline "=" between them breaks into "≠".

**S04 The question**
- VO: So the number that matters most arrives with a question nobody can
  answer. Why is it this?
- Screen: a single figure, "933,730.94", stripped of context; the words
  "Why is it this?" under it. Silence for a beat.

## Act II. One system that does the job properly

**S05 Title**
- VO: MubinFlow. HR, payroll and finance for companies in the UAE. One
  platform.
- Screen: wordmark settles; the line below draws on.

**S06 Today**
- VO: This is October. Net pay for a hundred and forty-eight people:
  nine hundred thirty-three thousand, seven hundred and thirty dirhams,
  ninety-four fils. It is waiting for one thing. A decision.
- Screen: Home. The hero figure rolls up to AED 933,730.94. Twelve-month
  line draws. "Review and sign off".

**S07 People, time, leave, documents**
- VO: It starts with people. One record for each person, from the day
  they join. Their hours. Their leave. Their documents and letters. The
  same fact is never typed twice.
- Screen: People workspace (list and record); tabs Pay, Time, Documents
  slide in.

**S08 Payroll and the salary file**
- VO: Payroll reads that record, not a copy. It builds the salary file
  and checks it before it leaves. Nine hundred eight thousand, four
  hundred and thirty dirhams, to a hundred and forty-six people.
  Twenty-five thousand, three hundred held back for two people with no
  valid payment account. Held, and shown.
- Screen: pay-run spine; the sign-off panel; 933,730.94 minus 25,300.00
  resolves to 908,430.94; "Fix 2 payment accounts".

**S09 Settlements, expenses, ledger**
- VO: When someone leaves, gratuity and the final settlement come from
  the same record. Expenses and supplier bills follow the same path. And
  when the run is signed off, it posts to the company's own ledger.
  From attendance to ledger, one system.
- Screen: a vertical chain, rule by rule: Attendance, Leave, Payroll,
  Settlement, Payables, Ledger; a journal sheet writes its lines.

**S10 The map**
- VO: People. Time and attendance. Leave. Payroll. Settlements. Expenses.
  Ledger. Reports. Hiring. Documents. Governance. One record under all
  of it.
- Screen: kinetic type list, eleven lines, each lit in turn as it is
  spoken.

## Act III. The proof

**S11 Why this number**
- VO: Every figure can be questioned. Open one, and it shows the rule,
  the inputs, and how well each rule is sourced. Why this number. Not a
  promise. An answer.
- Screen: the hero figure opens a drawer: rule, inputs, source status
  words (Official, Secondary, Convention, Unsourced).

**S12 What was not computed**
- VO: Every payslip also says, plainly, what was not calculated. A system
  that lists its limits is a system you can plan around.
- Screen: payslip sheet; the "Not computed" block highlights line by line.

**S13 Sign-off and the audit trail**
- VO: Nobody signs off alone. One person signs. A different person
  releases. No one does both. Every step lands in an audit trail that is
  chained, so if one line is changed, the check says so.
- Screen: two names, two ticks; a chain of hashed rows; one row altered
  and the verify line turns to a word: "Chain broken at entry 4,812".
  (Fictional entry number.)

**S14 Hide amounts**
- VO: One switch hides every amount. On screen. In exports. On the PDF.
- Screen: the toggle; every figure on Home, then the payslip PDF, turns
  to a fixed-width mask.

**S15 Everywhere**
- VO: In Arabic and English. On a desktop, and on your phone. Ask in
  plain words, and it answers from your own records, with the source
  shown.
- Screen: Home flips to right-to-left Arabic; a phone-width frame; the
  command surface with "overtime in october" and its answer.

## Close

**S16 Close**
- VO: MubinFlow. Every figure, explained. Every decision, signed. Every
  month, closed.
- Screen: three lines set in sequence; held; fade.

**S17 End card** (no voice, about 5 s)
- Screen: MubinFlow wordmark only, centred, on paper. Small footer:
  "All people and figures in this film are fictional."

## Claim check (self-review before the advisor)

| Statement | Basis |
|---|---|
| Net 933,730.94, file 908,430.94, 25,300.00 held, 148 people, 146 in file | Home and pay-run screens of concept D; LEDGER headline numbers |
| "builds the salary file and checks it" | wps package: SIF generate and validate (inventory 8.01, 8.03) |
| "posts to the company's own ledger when signed off" | payroll journal on approval (inventory 20.06) |
| "gratuity and the final settlement" | engine gratuity and settlement (7.12, 7.13) |
| "Why this number ... how well each rule is sourced" | explain trace with official, secondary, convention, unsourced (24.01) |
| "lists what was not calculated on every payslip" | not-computed.ts (24.02) |
| "One person signs, a different person releases" | pay-run chain, no repeat signer (24.03) |
| "audit trail that is chained" | hash-chained, verify (21.05, 24.08) |
| "Hide amounts ... exports ... PDF" | 21.13, 24.06 |
| "Arabic and English" | Arabic is a visible top-bar option; a leak sweep is still open, so the film says "in Arabic and English", never "fully" |
| "on your phone" | phone layout of the web product; no native app is claimed |
| "answers from your own records" | rule-based finder (22.02, 22.03); not described as AI |
