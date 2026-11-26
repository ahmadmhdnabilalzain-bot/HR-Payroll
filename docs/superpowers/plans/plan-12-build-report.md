# Plan 12 build report (API Tasks 6 to 13)

Branch `api-plan-12` (not pushed), worktree
`/home/user/HR-Payroll/.claude/worktrees/agent-a24dcc33a3ea41a53`.
Base: `deffc89` (api-plan-6) merged with
`claude/quirky-wozniak-b7xkvr` (`a574b38`).

## Progress

| Task | Commit message | State |
|---|---|---|
| merge | Merge branch 'claude/quirky-wozniak-b7xkvr' | done |
| 6 | `feat(api): VAT registry, profile, categories` | done |
| 7 | `feat(api): VAT ledger and expense import` | done |
| 8 | `feat(api): Decision 17 assessments` | done |
| 9 | `feat(api): VAT returns, export, checklist` | done |
| 10 | `feat(api): corporate tax worksheet` | done |
| 11 | `feat(api): e-invoicing readiness tracker` | done |
| merge | second merge of `claude/quirky-wozniak-b7xkvr` (Plans 6, 8) | done |
| 12 | `feat(api): e-invoice model and provider port` | done |

## Merge resolution

- Conflicts in pay runs (Plan 6 reimbursements against the review
  fixes: keyed snapshot hash, change list, row share-lock, wire caps,
  unreadable employee data), `employees.ts` (`Column` union),
  conformance (flow moved to `helpers/api-flow.ts`), contract
  `PayRun` and the MFA route list, and four web files. Both sides
  kept everywhere.
- Additions needed to make both sides work together:
  - `compute.ts`: the wire cap check also covers a payslip `net`
    (salary net plus reimbursements), reported only when `gross` is
    within the cap.
  - `pg.integration.test.ts`: the whole-API check skips the
    `PLAN6_PENDING` ids, as conformance already did.
  - `reimbursed-once.test.ts`: the leaver entry now gives
    `serviceUnpaidLeaveDays: 0` (required by the review fixes).
  - `reimburse.test.ts`: the employee builder carries `bank` and
    `labourPersonId` (now required snapshot fields).
  - `deploy/serve.ts`: passes the receipt blob store to
    `systemDeps` (the review-fix branch predates Plan 6's third
    argument), so `pnpm ops:typecheck` is green again.
  - Web: the incoming `ErrorDetail` and `decodeProblems` were taken;
    the mocks keep Plan 6's pay-run fields and the incoming input
    hash.
