# Shift scheduling and multi-branch payroll (spec)

Status: demo scene (ledger 24c). UAE law only. Fictional data. No
compliance claim: every check says what rule it read and from where, and
never that a roster "is compliant".

## 1. Goal

Let the bank plan who works when at head office and each branch, see
gaps before they happen, fill them cheaply and lawfully, and then see
the pay of each branch as a breakdown of the one company pay run.

## 2. Jobs by role

| Role | Job | Before | After |
|---|---|---|---|
| Employee | See my shifts, say when I cannot work, claim or bid for an open shift, ask for a swap | ask the manager by message, wait | 2 taps; the rule checks run before it is sent |
| Manager (branch manager) | Plan the week, see gaps, fill them, sign off claims and swaps, sign off the branch pay | build a sheet by hand, 10+ steps | pattern fills the weeks, gaps come with suggestions, one tap each |
| HR | Publish rosters, consolidate branch pay, run reports | collect sheets from each branch | one view; the file stays one file |
| GM | See cost, overtime and coverage by branch | ask for a pack | one report page |
| IT | None (no shifts, no pay) | | |

Hide amounts masks every cost on every screen and in every file.

## 3. Data

- Shift: id, label, parts (clock intervals worked), envelope slot for
  the engine `{start, end, breakMinutes}` (split shifts use the gap as
  the break), kind: day, early, late, split, night.
- Pattern: kind fixed, rotating, split or night; a cycle of 1 to 4
  weeks, each Monday to Sunday a shift id or off.
- Pattern assignment: to a person or a group (branch and role), with a
  start Monday and a week offset (so two tellers alternate).
- Branch: id, name, cost centre code, manager, pay budget (sample).
- Coverage rule: branch, role, weekdays, from and to (minutes), minimum
  and maximum heads.
- Availability: a person cannot work a date (or a part), entered by them.
- Open shift: branch, date, shift, role, reason; claims and bids.
- Swap: two people trade a date; checked before it is sent.
- Roster change after publication: kept as a tracked change.
- Branch sign-off (pay), transfer or loan of a person between branches
  (from, to, dates, split by days), Ramadan dates (entered by the
  company).

## 4. Rules and sources

All figures below are read from the engine rule pack `ae-time`
(`packages/engine/src/rules/time-pack.ts`) and `ae-payroll`; this feature
types none of them. Status is the pack's own.

| Rule | Value in the pack | Source id | Status |
|---|---|---|---|
| Normal hours | 8 a day, 48 a week | DL33_ART17 | official (as read by the pack) |
| Ramadan | normal hours reduced by 2 hours a day | ER1_2022_ART15 | official; the dates are entered by the company, not computed |
| Break | a break of at least 1 hour after 5 consecutive hours | DL33_ART18 | official |
| Overtime | up to 2 hours a day (flag, never a cut); 144 hours in 3 weeks | DL33_ART19 | official |
| Overtime premium | 25 percent; night (22:00 to 04:00) 50 percent | DL33_ART19 | official |
| Rest day | paid weekly rest of at least one day; no more than 2 consecutive rest days worked | DL33_ART21, DL33_ART19 | official; the second is an excerpt of the official PDF, not read in full |
| Rest day or holiday work | extra day wage plus premium or a day off | DL33_ART19, DL33_ART28 | official; pay mode is an engine convention |
| Rest between shifts | not in the pack | none | UNVERIFIED. The check is the company's own setting (sample 12 hours), shown as "company setting", never as law. Counsel to confirm whether any rule applies. |
| Weekly cap | company can set a lower cap than 48 | company | convention |
| Split shift pay | not in the pack | none | UNVERIFIED. Treated as one working span with an unpaid break; counsel to confirm. |
| Night shift workers excluded from the night rate | pack flag `shiftWorkersNightExcluded` | DL33_ART19(3) | official (as read by the pack) |

Engine functions used, unchanged: `loadTimeParams`, `selectPack`,
`checkRoster`, `computeDaySheet`, `calculatePayslip`. No engine change.
Pure scheduling functions live in `packages/demo-data/src/shifts-*.ts`
(coverage grid, rest check, pattern generation, suggestions, cost of a
change, branch split) and are tested there.

## 5. What the screens do

1. Patterns: library, assign, generate 8 weeks, Ramadan dates.
2. Branch roster: weeks by person, cells by shift, warnings in plain
   words with the source id, the cost of overtime or rest-day work shown
   before publishing, publish (notifies staff), changes after publishing
   tracked.
3. Coverage: hour by day grid with gaps (red words, not colour alone) and
   over-cover; each gap offers a suggestion list (availability, leave,
   rest, hours cap, overtime cost, home branch first) and "Make it an
   open shift".
4. Open shifts and requests: claim and bid; the manager signs off or
   declines; swaps with checks.
5. Auto-schedule: fills a branch's weeks from patterns, availability and
   leave, fills gaps by the rules above; the manager reviews and
   publishes; nothing publishes itself.
6. Branch pay: per branch headcount, gross, overtime, net; branch
   manager signs off; HR consolidates (or records why a branch is
   open); the salary file stays one file with the per-branch breakdown
   and tie-outs; transfers and loans with cost split by days; reports
   (labour cost against budget, overtime by branch, coverage against
   cost) with PDF, CSV and Excel.
7. Every gap, request, swap and warning opens the shared item page.

## 6. Acceptance criteria

- Company pay figures do not change: net 933,730.94, gross 938,680.94,
  file 908,430.94 with 25,300.00 held, October against September
  minus 19,669.06. Branch rows add up to them (unit tests).
- Coverage calculation, rest check, weekly cap, pattern generation,
  overtime cost and the branch split have unit tests.
- No screen says "compliant", "approved" or "legal". Decisions are sign
  off, book, decline.
- Role tests: employee sees only their own shifts and requests; IT has
  no access; hide amounts masks cost.
- Every control does something; undo exists for each action.
- 1440 and 390 wide, light and dark, looked at in a browser.

## 7. Manual steps before and after

Before: weekly roster built in a sheet per branch, gaps found on the day,
overtime found after the month, branch pay collected from each branch
(about 20 steps a month). After: pattern fills weeks (1 step), gaps are
listed with a suggested person (1 tap), overtime cost is shown before
publishing, branch pay is one page with one sign-off per branch and one
consolidation (about 5 steps a month).

Manual steps that stay: the company enters Ramadan dates, rest-between-
shifts hours and branch budgets; counsel confirms the unverified rows
above; real notification (email, push) needs the owner's accounts.

## 8. Honest limits

Demo scene: in-memory state, no API, no database, no row-level
security. Notifications are in the app only. Leave comes from the
leave data; leave booked in the demo after load is not yet read by the
roster. The branch manager sign-in for Khalidiya and Al Ain is not
available in the demo, so their sign-off is seeded.
