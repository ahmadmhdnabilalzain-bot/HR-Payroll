# Task 20: Day and overtime policy (LEA-014, LEA-019)

Folder `dayrules`, module id `dayrules`, section `dayrules`. Owner ruling
24dm applies: the pages are live in the sample company; there is no
"default off" switch. The policy values are the client's own, versioned,
with neutral starting values.

## What was built

Engine, `packages/engine/src/dayrules/` (pure, whole minutes, basis
points, fils; no clock):
- `policy.ts`: `DayrulesPolicy` (standard day, unpaid break, half-day
  minimum and length, days of pay per unjustified absent day in hundredths,
  overtime windows per day type working/rest/holiday, overtime and holiday
  multipliers, night extra and night window, tolerance, grace late and
  early, break rule none/fixed/clocked and its threshold),
  `DAYRULES_DEFAULT_POLICY`, `dayrulesNormalise`, `dayrulesProblems`.
- `evaluate.ts`: `dayrulesEvaluate(facts, policy)` classes a day
  (absence/half/below/full, or off on a rest day with no work) and splits
  worked minutes into regular, overtime, outside-window, night, holiday,
  with premium-weighted minutes and a step trace of codes and numbers;
  `dayrulesOverlap`, `dayrulesAbsentCentiDays`, `dayrulesAbsentPay`.

Web, `apps/web/src/dayrules/`: `state.ts` (slice, versioned, port
`dayrulesPolicyIfOn(state)` and `dayrulesPolicyOf(state)`), `audit.ts`,
`areas.ts`, `module.ts`, `module.ui.tsx`, `View.tsx`, `Settings.tsx`,
`Days.tsx`, `TryDay.tsx`, `Fields.tsx`, `month.ts`, `explain.ts`,
`clock.ts`, `text.ts` (own en/ar catalogue; the shared catalogue is not
edited), `dayrules.module.css`.

- Routes: `#/dayrules` (policy, HR and GM, saves a new version) and
  `#/dayrules/days` (Days from hours, Try a day).
- Days from hours reads the demo time data read only (as hrflags'
  `shortDaysOf` does), classes one person's month, counts unjustified
  absent days (not covered by leave, an absence record or a justified
  short-day note), shows days of pay and the pay effect (Money, masked by
  Hide amounts; the IT manager gets no page), with an explain drawer per
  day and for the pay effect.
- Try a day exists on both pages (on the policy page it uses the unsaved
  form values).
- Existing absence and hrflags behaviour is untouched: no existing file was
  edited and nobody reads the new policy. The port returns null until a
  version is saved.

## Decisions

- Overtime multipliers: `overtimeBps` is the total multiplier for overtime
  minutes on a working or rest day, `holidayBps` on a public holiday, and
  `nightBps` is added on top of a minute's own multiplier. Overtime outside
  its window is listed and paid as plain minutes.
- The month view uses the sheet's net worked minutes (clock in and out only
  place night and window minutes); live clock events are not read.
- Daily rate for the pay effect is `d.files.leave.rate(id)` (basic pay for
  a day, read only); the pay effect is a reading, not a deduction, and no
  pay run changes.
- Rule pack, quoted as present: `packages/engine/src/rules/time-pack.ts`
  and `payroll-pack.ts` hold overtime values with source id `DL33_ART19`
  and status `official` (overtime uplift 2500 bps, night overtime uplift
  5000 bps, night window 22:00-04:00, 120 minutes a day). These are NOT
  read or reused here and nothing on screen cites them. Every value in this
  module is "client policy"; the explain rule status is `convention`,
  labelled "Client policy".

## Tests

- `packages/engine/tests/dayrules-evaluate.test.ts` (20).
- `apps/web/tests/unit/dayrules-logic.test.ts` (12): reducer versions,
  normalising, audit line without numbers, Arabic parity and placeholders,
  no "approved", areas and seats (HR+GM, noIt), read-only month and
  "does not change existing figures" (hrflags shortfalls identical),
  explain contract in both languages.
- `apps/web/tests/unit/dayrules-render.test.tsx` (5): page saves a version,
  IT outside line, Try a day, Days page live with no wall, IT sees no pay.
- `apps/web/e2e/dayrules.spec.ts` written, not run.
- `pnpm lines` passes; tsc run once, no errors in dayrules files.

## What remains

Run the e2e spec; the controller registers the block below. Live clock
events are not part of the month view. Holidays on weekdays are not given
their own day type in the month view (Try a day covers it).

## Registrations to remove (controller adds outside the folder)

- nav: group `dayrules` in the nav registry order (area group id
  `dayrules`); areas below use existing groups `setup/time` and
  `time/attendance`.
- module-state: no module-level `let` in this module.
- kernel-registry ADDED lists: module, slice, sections, actions, areas.
- i18n: none (module keeps its own catalogue in `dayrules/text.ts`).
- e2e shard: add `dayrules.spec.ts` to a shard in `e2e-shards.mjs`.
- leak-route and blank-allow: routes `#/dayrules` and `#/dayrules/days`
  (IT sees the outside line on both; blank probe expects a heading).
- audit coverage: action `time.day-policy`.

## REGISTRATION BLOCK

- module id: `dayrules`
- slice id: `dayrules`; state keys: `dayrulesPolicy`
- reducer action types: `dyr-policy`
- section ids: `dayrules`
- itemKinds: none
- fixKinds: none
- area ids: `setup.day-rules`, `time.days-from-hours`
- note ids: none
- task ids: none
- module-level `let` files: none
- e2e spec: `apps/web/e2e/dayrules.spec.ts`
- audit action id written: `time.day-policy`
- MASTER-FEATURES rows covered: LEA-014 (half-day and absence policy),
  LEA-019 (overtime windows, premiums, tolerance, grace and breaks as a
  client policy)
