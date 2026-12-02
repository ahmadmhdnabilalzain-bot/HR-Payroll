# Run 10 — runner u: unit test report

STATUS: INCOMPLETE: packages/api unit tests did not finish within the 9-minute limit (exit 124, twice); engine, contract and time-client passed; workspace typecheck passed.

Tested commit: `5950dd1f` (`Staff Home: hairline dividers; golden text regenerated for the new design`), detached from `origin/claude/design-joined-c`.

Setup: `pnpm install --frozen-lockfile` completed (658 packages, no lockfile changes).

Command per package: `pnpm vitest run > /tmp/<name>.log 2>&1; echo exit=$?`, run in the foreground with a 9-minute limit.

| Package | Test script | Exit | Test files | Passed | Failed | Skipped |
|---|---|---|---|---|---|---|
| packages/engine | `vitest run --passWithNoTests` | 0 | 126 passed / 126 | 1824 | 0 | 0 |
| packages/contract | `vitest run --passWithNoTests` | 0 | 36 passed / 36 | 321 | 0 | 0 |
| packages/time-client | `vitest run --passWithNoTests` | 0 | 8 passed / 8 | 121 | 0 | 0 |
| packages/api | `vitest run --passWithNoTests` | 124 (timeout) | not reported | not reported | not reported | not reported |

All four packages have a test script, so none were skipped.

Root typecheck: `pnpm -r typecheck` — exit 0, every workspace package reported `Done`, including `packages/api` and `apps/web`.

## Failures

No test failures were reported. The only failure is the api run, which produced no results.

### packages/api — timeout, no results

- Run 1 (default config): killed at the 9-minute limit, exit 124. Vitest printed only the `RUN v5.1.2` header. The `tests/global-pg.ts` global setup started a throwaway PostgreSQL 16 cluster, and it was still running after the timeout.
- Run 2 (diagnostic only, `PAYROLL_TEST_PG=0` so the real-PostgreSQL suite is skipped): also killed at the 9-minute limit, exit 124, same header-only output.
- The orphaned PostgreSQL cluster from run 1 was stopped before run 2.

Conclusion: the hang is not in the PostgreSQL bootstrap, since it persists with the real-PG suite disabled. The default vitest reporter prints nothing per file until the run ends, so these logs cannot say which test file hangs. Settling it needs a rerun with `--reporter=verbose` (or `--testTimeout` lowered) on a machine with more time.

Logs (in the runner's container, not committed): `/tmp/api.log`, `/tmp/api-nopg.log`, `/tmp/engine.log`, `/tmp/contract.log`, `/tmp/time-client.log`, `/tmp/typecheck.log`.
