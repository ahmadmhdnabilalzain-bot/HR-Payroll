# Task 20: expense policy and reports (EXP-011)

## What was built
- Engine `packages/engine/src/exppolicy/`: pure `exppolicyCheck(claim,
  history, rules)` in integer fils. Codes OVER_ITEM_LIMIT,
  OVER_MONTH_LIMIT, RECEIPT_MISSING, DUPLICATE_SUSPECT; each breach
  carries its working (limit, before, amount, total, over, twin). A rule
  for the person's grade beats the all-grades rule. Tests:
  `packages/engine/tests/exppolicy-check.test.ts` (11 pass).
- Web `apps/web/src/exppolicy/`: versioned policy slice (per category x
  grade, per-item max, monthly max, receipt above, block|flag), audit
  line per action, own words table en+ar (NEEDS NATIVE REVIEW), Setup,
  Policy breaches (sign off exception with reason / return to the
  person), reports by person, category, cost centre (month filter,
  totals, Hide amounts, CSV, explain drawer per total), "My claim
  checks" for the employee (own claims only, no actions).
- Port: `exppolicyBreachesFor(state, claimId, data)` from
  `src/exppolicy/index.ts` (data is needed to read the seeded claims).
- Per owner ruling 24dm the slice is live: the policy starts on with
  neutral values (no limits), so only a possible duplicate can show.
  Switching it off in Setup stops all checks. No headline figure,
  posting or pay run is touched; the claims are read only.

## Decisions
- Cost centre = the person's department. Grade = demo grade number.
- The demo claims carry one amount and one date (the date sent); a
  claim is counted as having its receipt (the demo keeps it with the
  person), so RECEIPT_MISSING is proven in the engine tests.
- Finance seat: areas list roles hr/gm; the view also opens for a seat
  whose grant lists the area ids below (controller adds them to
  nav/seats.ts finance grants: `exppolicy.breaches`, `exppolicy.reports`).

## Routes
`#/exppolicy/setup`, `#/exppolicy/breaches`,
`#/exppolicy/reports/{person|category|centre}`, `#/exppolicy/mine`.
IT sees none (noIt, and the view refuses).

## Tests
- `apps/web/tests/unit/exppolicy-logic.test.ts` (13), 
  `exppolicy-render.test.tsx` (5), e2e `apps/web/e2e/exppolicy.spec.ts`
  (written, not run). tsc: no errors in these files.

## REGISTRATION BLOCK
- module id: `exppolicy`; slice id `exppolicy`; state keys `expPolicy`,
  `expExceptions`
- action types: `exp-policy-save`, `exp-policy-exception`
- section ids: `exppolicy`; itemKinds: none; fixKinds: none
- area ids: `exppolicy.setup`, `exppolicy.breaches`, `exppolicy.reports`,
  `exppolicy.mine`
- note ids: none; task ids: none
- module-level `let` files: none
- audit actions: `exppolicy.saved`, `exppolicy.signed-off`,
  `exppolicy.returned`
- e2e spec: `exppolicy.spec.ts`
- MASTER-FEATURES rows: EXP-011

## Registrations to remove
Everything above is inside my own folders. Entries the controller adds
outside them (kernel-registry ADDED lists, module-state REVIEWED (none
needed), e2e shard for `exppolicy.spec.ts`, finance grant area ids in
nav/seats.ts, any leak-route or blank-allow entry for `#/exppolicy/*`)
are the ones to remove with the module. No nav, i18n catalogue or
shared-file edit was made.

## What remains
Wire `exppolicyBreachesFor` into the claim form; receipt flag from real
claim data; manager view of team claims.
