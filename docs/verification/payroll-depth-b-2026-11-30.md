# Payroll depth B: gratuity accrual, liability report, loan requests

Builder B, 30 Nov 2026, branch `claude/build-payroll-depth-b`.
LEDGER 24da rows 24, 25 and 30. MASTER-FEATURES rows FIN-013,
REP-019 and PAY-047 moved to BUILT-DEMO.

## What was built

1. Engine (pure, no clock or data access):
   - `packages/engine/src/ledger/gratuity-accrual.ts`:
     `gratuityAccrualForRun`. For each person it takes the entitlement
     at the month end less the one at the end of the month before (or a
     supplied opening). It reuses `calculateGratuity` through
     `provisionTargets`. The journal debits 5210 and credits 2210 by
     department (groups under three people roll up), passes
     `checkBalanced`, and uses the idempotency key
     `gratuity-accrual:<runId>` (an already-posted key gives no
     journal). A trace line covers each person and the total, with the
     rule-pack values and their status.
   - `gratuity-liability.ts`: `gratuityLiability` (start, end and
     change per person for a date or a range) and `loanLimitOf` (the
     client's policy: a share of the accrued gratuity, a fixed maximum,
     or the smaller of the two; otherwise not computed, with the
     reason).
2. Web module `src/gratacc`:
   - Route `#/gratacc` ("Gratuity by date", under Reports > Pay
     reports; HR and the GM; the IT manager is refused).
   - Range picker, a row per person and a total, with explain drawers
     on the person and total figures, and on the month's accrual.
   - CSV, Excel and PDF through ReportPage. Hide amounts masks every
     figure.
   - The GM's setting `gratAcc.posting` is OFF by default and audited.
     When it is on and the run is signed off, the ledger posts journal
     GA-0001 (source "Gratuity accrual of the signed-off run").
   - When the setting is off, the ledger's sources are unchanged
     (unit-tested).
3. Web module `src/loanask`:
   - Routes `#/loanask`, `/new` and `/<id>`. In the nav: Me > "Loan
     request", and Pay > "Loan requests" for HR and the GM; the Finance
     seat gets them through its grant.
   - The limit is the company policy (default 50% of the engine's
     accrued gratuity; status "company policy, not a legal figure";
     the GM can edit it). If no limit applies, it is not computed and
     the reason is shown.
   - Sign-off chain: HR checks, Finance checks, the GM signs off (the
     client's chain). A decline needs a reason; steps can be undone and
     the request withdrawn.
   - The person never signs their own request. HR or Finance records
     the payment.
   - Tasks and bell notes; every step is audited with no amounts.
   - A signed-off loan is recovered by the next run through payfx.
   - English and Arabic throughout.

## Tests
- Engine: `npx vitest run tests/ledger-gratuity-accrual.test.ts`
  (18, including a balance property).
- Web: `tests/unit/gratacc.test.ts` (12) and
  `tests/unit/loanask.test.ts` (16). The registry, leak-routes,
  panel-labels, arabic-* and ledger* suites, and the payfx consumers,
  pass.
- e2e: `e2e/payroll-depth-b.spec.ts` (in the `pay` shard). It was run
  on desktop and on phone against a preview on port 4202 and
  passed: 2 of 2 on desktop and 2 of 2 on phone.

## What remains (honestly)
- Demo only: no API route posts the accrual or takes a loan request.
- The accrual posts only the month's movement. The provision held
  before the ledger's window is taken as already booked; there is no
  opening-balance import.
- The golden text gains lines for the three new nav entries and their
  routes. These are additive only, with no figure changed. The
  controller regenerates the golden files; I did not.
- The Arabic needs a native review.
