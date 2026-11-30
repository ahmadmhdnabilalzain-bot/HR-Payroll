# Corporate tax expense flags (LEDGER 24j)

Route `#/desk/ct-flags`, module `desk-ctflags`, nav area
`desk.ct-flags`. Folder `apps/web/src/desk/ctflags/`.

## Purpose

LEDGER 24j asks for corporate tax disallowed expense flags in the
finance ledger, from a rulebook, as flags and never advice. This page
reads the ledger's expense lines of the open tax period, by account
code, and shows the few that match a rule we read in the law: the line,
the rule, the amount, the portion to look at, and the total to look at
by rule. A flag is a question for the finance team. A person marks it
reviewed or books a task. Nothing is filed, posted or changed; no
return, trial balance or corporate tax workings figure moves; there is
no filing, compliance or authority-acceptance claim.

`flags.ts` exports the pure `disallowedFlags(lines, rules)`,
`disallowedTotal(flags)` and `totalsByRule(flags, rules)`, so the
existing corporate tax workings can call them later (CtPage and
`taxreturns/*` are untouched).

## Data read

- Ledger journal lines (`ledger/derive.ts` `Journal.lines`) whose
  account is on a rule and is an expense account of the chart
  (6230 traffic fines, 6510 entertainment, 6520 gifts to non-staff),
  posted from the start of the open tax period to the demo day.
  Amount is debit less credit, in whole fils. Account code and journal
  number only: no memo, note or other free text is read.
- Sample lines (`seed.ts`, fictional, marked "Sample line", posted
  nowhere) so the screen has content while the demo ledger holds no line
  for these accounts.
- The desk log, for "reviewed" and "task booked" states.

## Arithmetic

Exact fils (bigint). A full rule disallows the whole line. A share
rule allows `allowedBps` of 10,000 parts, rounded half up (a half fil
goes up, away from zero for a credit note) on the allowed part; the
disallowed part is the amount less the allowed part, so the two always
add to the line. Example: entertainment 33,333 fils allows 16,667 and
puts 16,666 to look at. A line meets the first rule in book order only.

## Rules, as we read them

Read on 2026-11-30 from the Ministry of Finance (mof.gov.ae) text of
Federal Decree-Law No. 47 of 2022 on the Taxation of Corporations and
Businesses, with its amendments up to Federal Decree-Law No. 28 of 2025
(English translation, marked "not an official translation"), and
cross-checked against the December 2022 translation on the same site.
Both texts have the same wording and numbering for the articles below.

| Rule id | Accounts | Effect | Article and words |
| --- | --- | --- | --- |
| ct-33-2-fines | 6230 | none allowed | Art. 33(2): "No deduction is allowed for: Fines and penalties, other than amounts awarded as compensation for damages or breach of contract." |
| ct-32-1-entertainment | 6510 | 50% allowed | Art. 32(1)-(2): "a Taxable Person shall be allowed to deduct 50% (fifty percent) of any entertainment, amusement, or recreation expenditure ... for the purposes of receiving and entertaining the Taxable Person's customers, shareholders, suppliers or other business partners." |
| ct-33-1-gifts | 6520 | none allowed, if the recipient is not a Qualifying Public Benefit Entity | Art. 33(1): "No deduction is allowed for: Donations, grants or gifts made to an entity that is not a Qualifying Public Benefit Entity." The ledger cannot say who received a gift, so this is asked as a question. |

Read, shown on the page, but not flagged (no expense account of the
chart carries them): Art. 33(3) bribes or other illicit payments;
Art. 33(4) dividends and profit distributions to an owner; Art. 33(6)
corporate tax itself.

Read and deliberately not flagged: 6530 staff welfare and events. The
FTA guide "Corporate Tax Guide: Determination of Taxable Income"
(CTGDTI1, July 2024, tax.gov.ae), section 4.5.10.1, read on 2026-11-30,
says staff parties and similar employee expenditure is not
entertainment expenditure and can be fully deducted. The guide says it
is not legally binding; it is shown as guidance, not as a rule.

## Looked for, not verified, so not built

- Which bodies are Qualifying Public Benefit Entities (the decision
  that lists them was not read).
- Other expenditure named by the Minister under Art. 32(2)(f) and by
  Cabinet under Arts. 28(2)(d) and 33(9) (no decision read).
- The fair-share rule for spend with more than one purpose (Art. 28(3)):
  a judgement, not built.
- Provisions for fines and timing of deductions.
- Whether a gift to a customer is entertainment or a gift.
- Any Cabinet or Ministerial decision, and any figure beyond the
  articles above: none was read, so none is used.

## Seats

Opens for HR, the General manager and the Finance officer and
Accountant seats (`finance_officer`, `accountant` grants). Closed to
the IT manager and to read-only seats. The nav area lists HR and GM;
the seat grants in `nav/seats.ts` do not yet list `desk.ct-flags`
(a controller change, if wanted). Hide amounts masks every amount,
including the explain drawer and the PDF or CSV cells.

## Data-protection note

Only the company's own ledger lines are read, by account code and
category. No free text, memo, note, message or personal content is
scanned; no person is named or scored. A flag is about an expense line,
not a person. Audit verbs name no person, account or amount, and the
task a person books carries the rule and the journal number only, no
amount.
