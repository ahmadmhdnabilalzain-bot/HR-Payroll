# Payroll depth A: verification (30 Nov 2026)

Branch `claude/build-payroll-depth-a`. Items 3 and 4 of the payroll
depth round: LEDGER 24da gaps 28 and 31.

## What was built
- Engine `packages/engine/src/payroll/elements.ts` covers four kinds
  of pay element. Recurring elements can be monthly, quarterly,
  half-yearly, yearly or biennial. Unit elements pay units x rate in
  hundredths, rounded half up once. Air-ticket elements are yearly or
  biennial, either spread over the months (the last month takes the
  remainder) or paid in their month. Basic from gross splits a gross
  amount in basis points that must add to 100%, and the last part
  takes the remainder. All amounts are the client's own setting and
  are not rule values.
- Engine `payroll/contrib-proration.ts` and rule pack
  `rules/contrib-proration-pack.ts` give the employee and employer
  lines for a partly worked month. Each value carries its source and
  status:
  - DL57 Art 11(3): a part month counts as a full month.
  - Law 7 Art 10: nothing is due for a partial last month.
  - Law 7 joining month and GCC nationals: unsourced.
  - Rates come from the GPSSA pack. The salary base is unsourced
    (DL57 Art 5(2)), so every line shows "Not computed" with the
    reason. No authority-acceptance claim is made.
- Web module `apps/web/src/pay/elements` (`pay-elements`), in the new
  Pay group "Recurring pay":
  - `#/payelements`: list, the "use in the next run" switch and a
    next-run preview.
  - `#/payelements/new`, `#/payelements/<id>`,
    `#/payelements/<id>/edit`: create, change, end (the record is
    kept), history, and the months it pays in the next 12.
  - `#/payelements/contributions`: the "show the lines" switch, a
    chosen law, a values table with source and status, lines for
    nationals, and a what-if for a part month.
  - The next-run preview runs the same engine payslip with the element
    lines added.
- Both switches are OFF by default. They are versioned and only HR can
  change them. Every action writes an audit line with no amounts. Every
  figure has an explain drawer. English and Arabic (needs native
  review). HR and GM only; the IT seat is refused; Money masks amounts.

## Tests
- Engine: `tests/payroll-elements.test.ts` and
  `tests/payroll-contrib-proration.test.ts` (24 pass).
- Web: `tests/unit/pay-elements.test.ts` (14 pass). These check that
  the headline net, gross and file totals and the amount held are
  unchanged, with the switches on or off. kernel-registry,
  module-state and leak-routes also pass.
- e2e `e2e/pay-elements.spec.ts` (pay shard): 3 tests, desktop and
  phone, 6/6 pass on port 4201. Hide amounts is checked on desktop
  only, because the toggle is in the top bar.
- `pnpm lines` ok; typecheck clean.

## What remains (honestly)
1. Golden text: the two new routes are in the golden walk. The
   controller regenerates the golden files.
2. The pay run's own next-run view (`payfx`, another builder's) does not
   yet read the elements. Only this module's preview does.
3. Contribution lines stay Not computed until a primary source settles
   the contribution salary base (basic or basic plus allowances). The
   person's pension law is not on the demo record, so the reader picks
   it.
4. Units for a unit element are typed on the element for the next run.
   There is no per-month units log yet.
5. MASTER-FEATURES rows PAY-045 and UAE-016 are now BUILT-DEMO. The
   summary count tables were not recounted (shared file). EXP-017 (air
   tickets) is left as is: the allowance is built, claims are not.
6. `pnpm e2e:shard verify` failed before this branch too (session-reminder
   is in two shards).
