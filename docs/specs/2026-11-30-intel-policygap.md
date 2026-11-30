# Policy against practice (desk/policygap, LEDGER 24g item 4)

Status: built as a demo module (30 Nov 2026). Route `#/desk/policy-gap`,
module `desk-policygap`, nav area `desk.policy-gap` (HR and the General
manager). Item pages `#/item/desk/policy-gap.<comparison>`.

## Purpose
Show differences to review between a written policy line and what the
company's own records show. A difference is a prompt to look at the
records and then change the policy or the practice. It is never a
finding about a person, never a score or a ranking, never a legal
conclusion, and the page uses no compliance wording.

## What was built (nine comparisons)
Each row shows the policy line (value and where it is set), the practice
figure (value and the records it comes from, with a link to the record
list), the difference, and a state: To review, Reviewed, Task booked, No
difference or Nothing to compare.

1. Notice served against the contract: contract notice days (workforce
   seed) against the days between notice given and last working day
   (leaving list and resignation records). A leaver with no contract
   days on file is counted "read, not compared".
2. Probation length against the written limit: joining date and probation
   end date (workforce seed) against the start date plus six months
   (Probation policy 1.1 as the company's policy library words it).
3. Probation past its end date: people whose status is still probation
   after the end date on the staff file.
4. Leave asked for ahead of time: Leave policy 3.1 (one week ahead for
   more than three days) against annual leave requests. SAMPLE DETAIL:
   the demo's leave requests keep no asked-on date, so six dates in
   `policygap/seed.ts` are made up and the page says so. A real company
   reads its own dates.
5. Medical proof for sick leave: Leave policy 3.2 (three working days)
   against absence records (first day to the day the proof was received,
   or to today while awaited). Empty until HR records sick absences.
6. Leave advance notice: the company's setting (minimum days between
   request and first day away) against advance requests.
7. Leave advance months: the setting's most months to recover against
   advance requests.
8. Loan months: the loan setting's most months against loan requests.
9. Who signs: the chain set now (levels) against the chain each request
   was sent under (fixed at sending), with the levels signed so far.
   Withdrawn and declined requests are not read in 6 to 9.

## What could not be built, and why (said on the page)
- Overtime against a cap: no overtime cap is held in a setting the app
  can read; Overtime policy 3.1 says only that overtime should stay
  occasional.
- Leave carried over against the cap: Leave policy 2.2 points to a limit
  in Setup, but no carry-over limit is held as a setting in the demo.
- Working hours against the clock-in spread: no written working-hours
  setting is held, so there is nothing to compare the clock records to.
- Approval levels against who actually signed: the pay-run and other
  payment chains hold no per-request record of the chain, so only the
  leave-advance and loan requests (comparison 9) are read.

## Data read
The policy library lines (read only), the company's settings for leave
advance, loans and who signs, the leaving list, the staff file, leave
requests, absence records and the desk log. Nothing is written except
the desk log: "Mark reviewed" logs a step, "Book a task" books a task
for HR (due in seven days). A review settles a row until the number of
differences grows. No record, setting or pay run is changed, and
`approvalItems` is untouched.

## Legal position, without claims
Every policy value is shown as set by the company (the policy library
and Setup). The six months and three working days are read from the
company's own policy text; the page claims nothing about what the law
requires, and the policy text's own "as we read it" notes stay with the
policy. No authority is said to accept anything.

## Data-protection note
Rows show counts and record references (a staff number or a request
number), never a name and no pay or amount. The explain drawer lists one
arithmetic line per record by reference. HR and the General manager only:
the IT manager, read-only seats, managers and employees are told "Not
available". Audit lines carry only the verb ("marked a policy difference
as reviewed", "booked a task about a policy difference"), no name, no
note, no number.

## Explain drawers
"Why this figure" on every row (policy value, where set, records counted,
the rule, one line per record with its arithmetic, the total, "as we read
it") and "Why these figures" for the four counts at the top.

## What a real connector needs
None. A real company would add asked-on dates to leave requests and a
carry-over cap and an overtime cap to Setup so comparisons 4 and the
unbuilt ones can read them.
