# Labour rules (task 36): built, 30 Nov 2026

Branch claude/build-labour-rules. Sources: docs/research/
2026-11-30-labour-rules-sources.md (primary sources only, retrieved
30 Nov 2026). Only items that file marks CONFIRMED carry a number.
Everything else stays "Not computed" with the reason. No text here or
in the product says an authority accepts, files or approves anything;
wording is "as we read it" with the source, and deadlines are the
client's own reminders.

## What was built

- Hire reminders (60-day entry, 60-day renewal, 90-day transfer). Where:
  engine labour-rules/hire-reminders; #/labourrules/hire. State: Built.
- Permit, medical, Emirates ID, WPS set-up day counts. Where: same. State: Not
  computed: no official count found.
- Visa/permit cancellation due. Where: engine cancellation;
  #/labourrules/exit. State: 14-day dues and ICP grace shown; "cancel within N
  days" Not computed.
- Notice during leave (DL 33 Art 35). Where: engine noticeStartWithLeave;
  #/labourrules/notice. State: Built.
- Probation once (Art 9). Where: engine checkProbationOnce;
  #/parttime/probation. State: Built.
- Part-time leave and gratuity (Art 7, ER 18, 30). Where: engine part-time;
  #/parttime. State: Built as previews; no payslip effect.
- Cost of hire. Where: apps/web/src/hirecost; #/hirecost. State: Built; no fee
  numbers built in.
- Candidate-data retention (PDPL). Where: hirecost retention;
  #/hirecost/retention. State: Client setting, no built-in number; no auto
  delete.
- Email-in resignation. Where: api inbound resignation-classifier, route open-
  resignation. State: Built; mail alone starts no notice.
- Emiratisation target on requisition. Where: hirecost emir card on the
  requisition. State: Built; unconfirmed targets Not computed.
- ILOE amounts. Where: engine iloe; #/labourrules/reference. State: Amounts
  "as of the 2023 MOHRE notice"; employer duty Not computed.
- WPS 85% test. Where: engine wpsPaidTest; reference page. State: Built from
  Resolution 340/2026 Art 2.
- GCC gratuity. Where: engine gcc, message text. State: Stays refused: no
  computable formula in the official text.
- M1, M5, M10, M11. Where: engine payroll/review-flags. State: M1 flagged, M5
  fixed, M10 verified, M11a fixed, M11b accepted.
- ER misconduct case, unpaid sick. Where: warnings module (sick cases). State:
  Built; selector exported; pay hook not wired (see below).

## Headline figures

Unchanged (net 933,730.94; gross 938,680.94; file 908,430.94 with
25,300.00 held). The probation sick flag (M5) is on the payslip and its
trace; the sample run does not list it as an issue, so "to check" stays 6.

## Left open

- Emiratisation: new confirmed values (AED 10,000 per post per month
  from 1 July 2026) sit under new pack keys; the old pack keys that
  tests pin are unchanged.
- ER sick-misconduct decision is not yet fed into the pay run: the
  hook is sessionAbsences in apps/web/src/absence/impact.ts.
- Resignation by e-mail: the law says "in writing" only; whether an
  e-mail counts is UNCONFIRMED, so HR books the notice date.
- Unconfirmed, not used: permit/medical/Emirates ID/WPS set-up day
  counts; "cancel within N days"; 31 Dec Emiratisation check;
  20-49 staff 2026 amount; ILOE employer duty; any GCC formula.
