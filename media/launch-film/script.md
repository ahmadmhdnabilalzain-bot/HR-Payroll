# MubinFlow launch film: script (as recorded)

Voice: Kokoro 82M, bm_george (British male), speed 0.94, local, no cloud. Length 205.2 s. 1920x1080, 30 fps.

All people and figures are the product's fictional demo data. Rules held: ink, paper and grey only; Sign off / Decide / Fix; no compliance or approval claims; no vendor names; nothing that is not built (no direct bank payment, no native app, no model calls: the command surface is described as answering from your own records).

### S01 (0.0 s, 4.2 s)

Screen: Ink. A paper hairline draws; 'Month end.' and '28 October' set in small type. No voice.

Voice: none.


## Act I. The problem everyone lives with

### S02 (4.2 s, 7.6 s)

Screen: Kinetic type: the first sentence in grey, then 'It pays its people.' large, with a short rule.

Voice:

> Every month, a company does the same quiet, difficult thing.
> It pays its people.

### S03 (11.8 s, 13.9 s)

Screen: Four sheets (Hours, Leave, Salaries, Books) arrive with their own headcounts (illustrative), then drift apart under a large not-equal sign.

Voice:

> The hours sit in one tool.
> Leave requests in another.
> The salaries in a spreadsheet.
> The books belong to someone else.
> And nothing agrees with anything.

### S04 (25.6 s, 9.2 s)

Screen: One figure, AED 933,730.94, with no context. 'Why is it this?' A silent beat.

Voice:

> So the number that matters most arrives with a question nobody can answer.
> Why is it this?


## Act II. One system that does the job properly

### S05 (34.8 s, 9.7 s)

Screen: A paper plane rises over the ink. Wordmark, a hairline, the descriptor, 'One platform.'

Voice:

> MubinFlow.
> HR, payroll and finance for companies in the UAE.
> One platform.

### S06 (44.5 s, 16.5 s)

Screen: Home: the figure rolls up under a close camera that pulls back to the pay-run spine and KPI strip, then pushes to 'Review and sign off'.

Voice:

> This is October.
> Net pay for a hundred and forty-eight people: nine hundred and thirty-three thousand, seven hundred and thirty durr-hams, ninety-four fils.
> It is waiting for one thing. A decision.

### S07 (61.1 s, 13.5 s)

Screen: People workspace: list, record, tabs Time then Documents.

Voice:

> It starts with people.
> One record for each person, from the day they join.
> Their hours. Their leave. Their documents and letters.
> All kept in one place.

### S08 (74.5 s, 25.4 s)

Screen: Pay-run sign-off: the in-the-file figure rolls to 908,430.94; the held row is highlighted and the two Fix rows (14,500.00 and 10,800.00) appear.

Voice:

> Payroll starts from that record.
> It builds the salary file and checks it before anyone sends it.
> Nine hundred and eight thousand, four hundred and thirty dirhams, ninety-four fils, to a hundred and forty-six people.
> Twenty-five thousand, three hundred held back, for two people with no valid payment account.
> Held, and shown.

### S09 (100.0 s, 19.7 s)

Screen: A six-node chain, Attendance to Ledger, lights as spoken; a sample payroll posting (938,680.94 = 933,730.94 + 4,950.00).

Voice:

> When someone leaves, gratuity and the final settlement come from the same record.
> Expenses and supplier bills follow the same path.
> And when a run is signed off, it posts to the company's own ledger.
> From attendance to ledger, one system.

### S10 (119.7 s, 14.8 s)

Screen: Ink. Eleven module names light in turn; 'One record underneath all of it.'

Voice:

> People. Time and attendance. Leave. Payroll.
> Settlements. Expenses. Ledger. Reports.
> Hiring. Documents. Governance.
> One record underneath all of it.


## Act III. The proof

### S11 (134.5 s, 11.1 s)

Screen: Home dims; the Why this number drawer lists the six changes from September's 926,410.18 to 933,730.94 and the file; then the four source statuses.

Voice:

> Any figure can be questioned.
> Open it, and it shows the rule, the inputs, and how well each rule is sourced.
> Why this number.

### S12 (145.6 s, 10.7 s)

Screen: Payslip sheet; the camera travels to 'Not computed on this payslip' and each line highlights.

Voice:

> Every payslip also says, plainly, what was not calculated.
> A system that lists its limits is one you can plan around.

### S13 (156.2 s, 15.7 s)

Screen: Two named people (signs off, releases); a chained audit table; one entry edited; the check line reads 'Chain broken at entry 11: its fingerprint no longer matches'.

Voice:

> In a pay run, no one signs off on their own.
> One person signs. A different person releases.
> Every step lands in an audit trail that is chained, so if a line is changed, the check says so.

### S14 (171.9 s, 7.8 s)

Screen: The Hide amounts switch flips; the screen, an export grid and the payslip PDF all mask their figures.

Voice:

> One switch hides every amount.
> On screen. In exports. On the PDF.

### S15 (179.7 s, 12.3 s)

Screen: Arabic Home (strings from the product's right-to-left page), the phone Home, then the command surface answering 'overtime in october' from records.

Voice:

> In Arabic and English.
> On a desktop, and on your phone.
> Ask in plain words, and it answers from your own records, with the source shown.


## Close

### S16 (192.0 s, 8.2 s)

Screen: Ink. 'Figures you can question, and a trail you can check.'

Voice:

> MubinFlow.
> Figures you can question, and a trail you can check.

### S17 (200.2 s, 5.0 s)

Screen: Paper. MubinFlow wordmark only. No voice.

Voice: none.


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
