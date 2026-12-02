STATUS: COMPLETE

# Runner a: run 10 report

- Commit tested: 5950dd1f6 (`Staff Home: hairline dividers; golden text regenerated for the new design`), checked out detached from `claude/design-joined-c`.
- Setup: `pnpm install --frozen-lockfile` exit 0.
- Brief note: the brief names `claude/integration-final`; the override in this run's brief named `claude/design-joined-c`, which was used. The commit existed, so no fallback was needed.

## Shard: leak-bank-action (limit 60 min)

Command: `node scripts/e2e-shard.mjs leak-bank-action`, run detached with nohup from apps/web. Playwright ran `e2e/leak-scan.spec.ts`, desktop project, 1 worker, `--trace off`.

- Exit: 0
- Counts: 18 passed, 0 failed, 0 skipped, 0 did not run
- Duration: 1154 s (19.2 min)
- The preview server started on port 4173 with no restart needed.

Per-test results (all desktop, all passed):

| Test (no amount shows after an action while hidden:) | Duration |
|---|---|
| hr | 3.6m |
| gm | 2.9m |
| manager | 55.5s |
| employee | 40.4s |
| it | 43.5s |
| finance_officer | 1.0m |
| accountant | 53.7s |
| pro_coordinator | 45.4s |
| office_admin | 45.1s |
| compliance_officer | 46.0s |
| fleet_manager | 42.0s |
| recruiter | 44.9s |
| branch_manager | 56.5s |
| auditor_readonly | 43.2s |
| sales_manager | 46.9s |
| sales_rep | 44.6s |
| service_agent | 45.0s |
| service_manager | 44.0s |

Failed tests: none.

Log: apps/web/e2e-progress/leak-bank-action.log (in the runner's container, not committed).
