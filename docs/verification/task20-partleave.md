# Task 20: part-day leave (LEA-020)

Hourly and half-day leave requests. A person asks for the first half,
the second half, or from/to times within one day (annual or unpaid).
The manager signs it off, HR books it, either may decline; the person
may withdraw while it is open. Per LEDGER 24dm it is live in the sample
company (company policy: versioned settings, neutral defaults), and HR
or the General manager can still switch it off in Setup.

## What was built

- Engine, `packages/engine/src/partleave/rules.ts` (exported from the
  engine barrel through `index.ts`, all names start `partleave`):
  minutes of a half or of a from/to span, minutes to thousandths of a
  day on the standard day passed in (so a reduced Ramadan day works),
  windows, `partleaveCheck` (span, minimum length, halves only,
  inside the day, whole-day leave, overlap, daily cap = part-day plus
  worked <= standard day), `partleaveBalanceEffect`, and
  `partleavePayEffect` (monthly basic over a divisor, fils, half up).
- Web, `apps/web/src/partleave/`: `state.ts` (slice, versioned
  settings, reducer; every action carries its own date and author;
  the reducer re-applies the engine check), `model.ts` (selectors,
  visibility, queues, the port `partleaveDaysTaken(state, employeeId,
  kind)` for later wiring, no real balance is edited), `audit.ts` (one
  line per action, no reason text, no amount), `areas.ts`, `words.ts`
  (all strings en and ar, own file), `explain.ts` (explain drawers for
  the day-equivalent, the annual balance effect and the unpaid pay
  effect), screens `Form.tsx`, `RequestRow.tsx`, `PartleaveView.tsx`,
  `Settings.tsx`, `Nav.tsx`, `partleave.module.css`.
- Seats: employee sees only their own; a manager their team (people
  whose `approverId` is them) and their own; HR and GM all; IT sees
  nothing (the view says "not for your seat", all areas are `noIt`).
  Pay effect shows only where `canSeePay` and goes through `Money`
  (Hide amounts masks it).
- No notes or tasks rows were added (kept out of the bell and Home so
  no existing count moves).

## Routes and areas

`#/partleave/mine` (request form and list), `#/partleave/signoff`,
`#/partleave/book`, `#/partleave/setup` (always opens).

## Decisions

- Working day starts 08:00 (`DAY_START`); the break is not modelled.
- Unpaid pay effect divisor is 30 (demo convention, stated in the
  drawer, not a legal claim). Basic from `desk/bonus/basic.ts`.
- Half day = half of the standard day for that date, rounded down.
- Past days are refused; "worked" comes from the clock or seeded Time.
- Hours display Latin digits in Arabic, as elsewhere in the demo.

## Tests

- `packages/engine/tests/partleave-rules.test.ts` (12 passing).
- `apps/web/tests/unit/partleave-flow.test.ts`: reducers, chain, rules
  through the reducer, audit lines, seats and visibility, Arabic parity,
  'does not change existing figures'. 20 passing.
- `apps/web/e2e/partleave.spec.ts` written, not run.
- tsc ran twice; no error in `src/partleave` (other folders had some).

## What remains

Wire `partleaveDaysTaken` into the real balance and pay engine; Home
and bell rows; native Arabic review.

## Registrations to remove

Nothing of mine sits outside my folders except the registrations
below, which the controller applies (remove them to take the feature
out): kernel-registry ADDED lists (module `partleave`, section, area
ids, action types), module-state (none), nav (areas come from my own
`areas.ts` through the registry, no file edited), i18n (none, own
`words.ts`), e2e shard entry for `partleave.spec.ts`, leak-route and
blank-allow entries for `#/partleave/*` if those lists need them.

## REGISTRATION BLOCK

- module id: `partleave`
- slice id: `partleave`; state keys: `partSettings`, `partRequests`
- reducer actions: `pl-settings`, `pl-raise`, `pl-signoff`, `pl-book`,
  `pl-decline`, `pl-withdraw`
- section ids: `partleave`
- itemKinds: none
- fixKinds: none
- area ids: `time.partleave`, `time.partleave-signoff`,
  `time.partleave-book`, `setup.partleave`
- note ids: none; task ids: none
- module-level `let` files: none
- e2e spec: `apps/web/e2e/partleave.spec.ts`
- MASTER-FEATURES rows: LEA-020 (hourly and half-day leave requests)
