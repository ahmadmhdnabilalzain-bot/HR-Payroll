# Accountant workspace, checkpoint 2026-11-30

## DONE
- Module `apps/web/src/accountant/` (model, state, audit, areas, words,
  choices, explain, sample, useWork, Thread, ItemBody, ShareSheet, TimeSheet,
  Finance, FinanceItem, Room, AccountantView, module.ts, module.ui.tsx, css).
- `nav/seats.ts`: "accountant.workspace" added to finance_officer areas.
- `tests/unit/kernel-registry.test.ts` ADDED lists updated (slices 17).
- `tests/unit/accountant.test.ts`: passes with kernel-registry (32 tests).
- `e2e/accountant-workspace.spec.ts` written (unrun); registered in the
  requests shard in `scripts/e2e-shards.mjs`.
- `pnpm lines` ok; `tsc --noEmit` clean.
- docs/verification/accountant-workspace-2026-11-30.md written.

## REMAINING
1. Read the full `npx vitest run tests/unit` result (log at
   /tmp/claude-0/-home-user-HR-Payroll/bda801b2-f49c-59a5-afb3-732b5a5f36f8/scratchpad/acct-unit.log); fix any failure.
2. Final report to the controller (under 120 words).

## Exact next step
Read the log above, fix failures, then report.

## Test commands
- `cd apps/web && npx vitest run tests/unit/accountant.test.ts tests/unit/kernel-registry.test.ts`
- `pnpm lines`; `cd apps/web && pnpm exec tsc --noEmit`

## Known failing
- `pnpm e2e:shard verify` fails on a pre-existing duplicate title
  (session-reminder, shards core and session), unrelated.
- Full unit run result not yet read.

## Decisions
- Own slice (`acct*`), not the auditor's; the auditor code is untouched.
- Accountant view is a preview page by a manager role (no sign-in).
- Only system pay-run, salary-file and stmt-match journals are shareable.
