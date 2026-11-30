# Decision: month-end flags hide the person without view-pay-cost

Date: 30 Nov 2026. Status: decided by the build session (task 33), open
to the owner's ruling. Closes the leftover in LEDGER 24ad.

## Context

The month-end dry run lists `flags` (a person the provision could not
treat in the usual way) and `skipped` (a person left out of the payroll
accrual). Each entry carried the employee reference and a reason. Every
amount, balance and tie-out already needs the `view-pay-cost` grant, but
these two lists went to any finance reader. A reference with a code says
a person is a national with no labour-law gratuity, or joined or left in
the month: facts about one named person that sit beside pay.

## Decision

A reader without `view-pay-cost` still sees that flags exist and how many
there are, and the code of each. The `ref` and the `reason` of every
entry are `null`. A holder of `view-pay-cost` sees all three. The same
function builds the dry run and the prepared plan, so both follow the rule.

## Why this and not the other two

- Hide the lists altogether: the reader would not know that the figures
  they sign off leave people out. The count and the code keep that.
- Leave them as they were: names a person beside a pay-adjacent fact for
  a reader the grant model says may not see pay.

## Not changed

The booking path reads the plan itself, not the view, so booking and the
plan hash are unchanged. Nothing is stored differently.
