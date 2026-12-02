STATUS: COMPLETE

# Browser test run, runner n

- Commit tested: fbbe732e (Log: integrator 6 merges 3 (aborted) and 4 (fix-review360-blank))
- Setup: detached checkout of fbbe732e, `pnpm install --frozen-lockfile` (succeeded)

## Shards

| Shard | Exit code | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| leak-bank-action | 0 | 18 | 0 | 0 | 0 | 1209 s (about 20.2 min) |

Shard command: `node scripts/e2e-shard.mjs leak-bank-action` from apps/web, run in the background with a 75-minute limit (listed 60 minutes plus 15). Project: desktop only. Spec: e2e/leak-scan.spec.ts, 18 tests, one per role (hr, gm, manager, employee, it, finance_officer, accountant, pro_coordinator, office_admin, compliance_officer, fleet_manager, recruiter, branch_manager, auditor_readonly, sales_manager, sales_rep, service_agent, service_manager). Grep: "no amount shows after an action while hidden".

## Failed tests

None.

## Notes

- The shard's own log is at apps/web/e2e-progress/leak-bank-action.log in the working tree (not committed). A copy of the runner output is at /tmp/leak-bank-action.log.
