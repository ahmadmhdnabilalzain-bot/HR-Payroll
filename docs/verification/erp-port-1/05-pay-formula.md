# ERP port 1, item 5: pay elements (area `payformula`)

## Ported

| ERP file | MubinFlow file |
|---|---|
| `hr/pay/elements/formula.ts` | `packages/engine/src/payformula/formula.ts` (+ `fixed.ts`) |
| `.../amounts.ts` | `.../payformula/amounts.ts` |
| `.../proration.ts` | `.../payformula/proration.ts` |
| `.../calc.ts` | `.../payformula/calc.ts` |
| `.../retro.ts` | `.../payformula/retro.ts` |
| (imported but not supplied: `types`, `quantity`, `facts`) | `types.ts`, `quantity.ts`, `facts.ts`, written from how the tests use them |
| none | `params.ts`, `messages.ts`, `messages.ar.ts`, `index.ts` |
| none | `rules/payformula-pack.ts` (pack id `payformula`) |
| none (adapter) | `payroll/formula-elements.ts` |
| none (policy slice) | `apps/web/src/payformula/state.ts` |

Money is bigint fils. The formula language runs in fixed point (value x
10^9, `fixed.ts`); every multiply and divide goes through `mulDiv`
with `HALF_UP`, no floats. Formula numbers and money variables are in
AED (`MIN(BASIC * 0.05, 120)` caps at AED 120). Quantities are
hundredths (2700 is 27 days), rates are basis points, dates are ISO
strings (no `Date`). Percent amounts: `fils x bps / 10000`, half up.
Proration rounds each figure once (days not employed, unpaid leave, pay
change, each element share) exactly as the ERP did, the group rounding
going to the largest element. Retro is ported whole; reconcile for
weekly runs is ported.

Differences from the ERP: the ERP's decimal division kept about 20
digits, here 9 decimals of AED (far below a fils). Error text moved to
stable `FORMULA_*`, `ELEMENT_CIRCULAR`, `ONE_OFF_ELEMENT_MISSING`
codes with `EN`/`AR` catalogues (`messages.ts`, `messages.ar.ts`). The
pro-rata label became structured `segments` plus message `PRORATA_LINE`.

## Skipped

Not in this item's file list and not supplied: `assemble`,
`standard-history`, `test-element`, `deduction-split`, eligibility,
posting. So the ERP scenarios that went through `assemblePayslip` and
`computePayslip` (legacy match, deduction net, `standardHistory`) are
not translated; the "matches the fixed-field payroll" cases instead
check that the lines add up to the group-rounded month figure.

## Calendar rules (rule pack `payformula`, version 2026-11-30)

`formulaMaxLength` 300, `roundingMode` HALF_UP, `divideByZero` zero,
`prorationDayBasis` calendar-days, `retroQuantityBasis` as-paid: all
`convention`, source `ENGINE_CONVENTION`. `restDayWeekday` and
`workingDaysBasis` are `unsourced` (null). The ERP hard-codes neither
(paid days come from attendance), the engine never reads them and no
rest day is assumed. A caller must supply an explicit value before a
future version could use them. Nothing claims legal acceptance.

## Policy and adapter

Company policy "formula pay elements", values `off` (default) and
`on`. Engine: `FORMULA_ELEMENTS_DEFAULT`, `formulaPolicyOf`,
`withFormulaElements(input, ctx)` in
`payroll/formula-elements.ts`. Off or no context: the same input
object is returned, so payslips and runs are identical (tests: same
reference, equal payslip, existing payroll tests green). On: elements
that are not standard pay fields become `Allowance` (kind `other`;
`monthly` is the full-month rate for calendar-day elements, the
computed amount otherwise) and `DeductionRequest` (kind `scheme`, with
the element's consent flag; the payroll still refuses a missing
consent). Retro rises become allowances `RETRO-<code>-<YYYY-MM>`; retro
cuts and earnings recoveries are not applied and come back as note
`RETRO_NOT_APPLIED`. Known limit: the payslip prorates allowances by
paid days itself, so a no-proration element is prorated again in a
part month (only the full-month rate is passed for calendar-day ones).
Employer costs are returned, not posted.

## Tests

`payformula-formula` 8, `payformula-calc` 13, `payformula-retro` 6,
`payformula-pack` 6, `payroll-formula-elements` 8 (engine);
`apps/web/tests/unit/payformula.test.ts` 2. Existing
`payroll-elements`, `payroll-payslip`, `payroll-mid-month` stay green.
`tsc --noEmit` shows no errors in these files (other areas have some).

## For the controller to register

- Subpath export `@payroll/engine/payformula` (area `payformula`); the
  adapter is in `payroll/` and imports it relatively. Export
  `payroll/formula-elements` from the engine index if the web needs it.
- Rule pack `PAYFORMULA_PACKS` (not added to any registry).
- Web slice `PayFormulaSlice` key `formulaPolicy`, action type
  `payformula-policy` (audit action). Not added to the demo state;
  no screen built (a setting row on the existing pay settings page,
  with `t()` strings, remains to do), and no run-level wiring in
  `apps/web/src/payfx`.
- `messages.ar.ts` first line is 82 characters (the required header,
  as in `chatrules/messages.ar.ts`). No libraries added.
