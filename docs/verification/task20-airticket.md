# Task 20: air ticket entitlement, allowance and claims (EXP-017)

## Built
- Engine `packages/engine/src/airticket/rules.ts` (pure, fils, no
  clock): monthly accrual, due dates, balance after claims, forfeiture
  (only if configured, labelled client policy), cash in lieu (null
  unless configured), the claim chain. Tests:
  `packages/engine/tests/airticket-rules.test.ts` (10 passing).
- Module `apps/web/src/airticket/`: slice (versioned company default
  bands by grade, versioned per-person entitlement, claims), audit line
  per action (no amount, route, file name), areas, Setup, My air ticket,
  Register, Claim queue, explain drawer on every figure (accrued and
  available), Arabic through the module's own `words.ts` (en+ar pairs;
  NEEDS NATIVE REVIEW), masking through `Money`, IT sees none.
- Port `airticketAllowanceFor(state, employeeId, data)` in `logic.ts`
  (data is needed for grade and joining date; a deviation from the
  two-argument form), plus `airticketLinksFor` and
  `airticketClaimsForRequest` (link rows by existing travel request id,
  read-only reference to `people/requests/model`).
- Per owner ruling 24dm the module is LIVE in the sample company. The
  policy values are a neutral demo default (one band, yearly economy
  ticket, employee only, no lapse, no cash in lieu) until HR saves a
  version; HR can still switch it off in Setup (wall with heading).

## Decisions
- UAE nationals are covered only by their own entitlement (matches the
  existing request entitlements, which exclude them).
- Chain: line manager, HR, finance (HR, GM or the finance_officer seat),
  then booked by HR/GM. Nobody acts on their own claim.
- Claim amount may not exceed the available balance (open claims hold it).
- Finance seat has no nav entry (nav/seats.ts is not mine); it can act
  on a link it is given.
- Wording: sign off / book / decline; no compliance claim.

## Routes and areas
`#/airticket/my`, `/person/<id>`, `/register`, `/claims`, `/setup`.

## Tests
`apps/web/tests/unit/airticket-state.test.ts` (reducers, chain, audit,
Arabic parity, seats, explain contract, does-not-change-figures),
`apps/web/e2e/airticket.spec.ts` (written, not run). NOTE: the unit file
could not run at hand-off because `src/dayrules/module.ui.tsx` (another
workstream) imports a missing `./View`; tsc shows no error in airticket.

## What remains
Show the allowance on the request page via the port; notes/tasks for
waiting claims; finance seat nav grant; native Arabic review.

## Registrations to remove
(Entries outside my folders; none were needed by me beyond the block
below.) Nothing else: no nav, i18n catalog, leak-route or blank-allow
entries were added. Controller applies: kernel-registry ADDED list,
e2e-shards entry for `airticket.spec.ts`.

## REGISTRATION BLOCK
- module id: `airticket`
- slice id: `airticket`; state keys: `atSettings`, `atEntitlements`,
  `atClaims`, `atNext`
- action types: `at-settings`, `at-entitle`, `at-claim`,
  `at-claim-sign`, `at-claim-decline`, `at-claim-book`, `at-link`
- section ids: `airticket`
- itemKinds: none; fixKinds: none
- area ids: `airticket.mine`, `airticket.register`, `airticket.claims`,
  `airticket.setup`
- note ids: none; task ids: none
- module-level `let` files: none
- e2e spec: `apps/web/e2e/airticket.spec.ts`
- MASTER-FEATURES rows: EXP-017 (air ticket entitlement, allowance and
  claims), GAP LA-05, LEDGER 24da row 28
