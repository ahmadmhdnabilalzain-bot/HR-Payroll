# Payroll depth 2: verification (30 Nov 2026)

Branch `claude/build-payroll-depth-2` (task 25). Demo only, fictional data.
Headline figures unchanged (net 933,730.94; gross 938,680.94; file
908,430.94 with 25,300.00 held; Oct vs Sep minus 19,669.06; leaver
settlement 191,702.27).

| Item | What | Route | Engine / API |
|---|---|---|---|
| PAY-031 | Mid-month salary change, pro-rated by days, both rates, effective date, explain drawer. Policy `midmonth` flag (default) or prorate. | `#/midmonth` | `engine/payroll/mid-month.ts` |
| PAY-032 | Deduction basis (basic, gross, net) per deduction type; default is today's behaviour; basis printed on the payslip line. | `#/dedbasis` | `engine/payroll/deduction-basis.ts` |
| PAY-033 | Repeat-safe run creation: derived request key, in-flight guard, "already exists, opened it" message, repeat audit entry. | `#/runkey` | api `pay-run-retry-after-approval.test.ts` |
| PAY-038 | Server run from stored records equals the demo for every person; check line with explain drawer on Review. | Review | `demo-data/run-records.ts`; web `payrun/serverResult.ts` |
| PAY-049 | Pay part now, hold the rest, release, undo; one or two sign-offs; note on run and payslip. | `#/selpay` | `engine/payroll/split-payment.ts` |

All new strings in en and ar (Arabic needs native review). Every action
writes an audit entry; amounts use the Money component (Hide amounts
masks); IT is turned away from the pay pages.

## Honest limits
- The demo has no salary change dated in October: HR enters one.
- PAY-038 runs the API's pure computation in the browser; no live HTTP.
- Released split amounts show as carried on the page; not added to the
  next run's engine net. The journal is unchanged by splits.
- Only one non-statutory deduction (a loan) exists in October.
- Fines and loans decided later are not read by the basis page.
- `not-computed.ts` keeps its mid-month line (a test pins it).
