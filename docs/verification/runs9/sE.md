STATUS: INCOMPLETE: leak-bank-action stopped at 11 of 18 tests when the container restarted; tests 12-18 NOT RUN and not retried

Runner: sE
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from claude/design-joined-c; checked out detached)
Setup: pnpm install --frozen-lockfile (exit 0)

## Shard leak-bank-hidden (limit 60 min)
- Command: node scripts/e2e-shard.mjs leak-bank-hidden (run detached with nohup, waited for in foreground by polling)
- Exit code: 0
- Counts: passed 18, failed 0, skipped 0, not run 0
- Duration: 1205 s (20.1 min)
- Failed tests: none

## Shard leak-bank-action (limit 60 min)
- Command: node scripts/e2e-shard.mjs leak-bank-action (run detached with nohup)
- Exit code: none. The run was stopped when the container restarted, before it wrote an exit code.
- Counts (from the log before the stop): passed 11, failed 0, skipped 0, not run 7 (tests 12-18 of 18)
- Duration: not recorded (run stopped mid-way)
- Failed tests: none in the 11 that ran
- Not retried: the brief allows one retry only for a preview-server start failure, which this was not. Tests 12-18 are NOT RUN and need a rerun.

## Shard blank-bank (limit 40 min)
- Command: node scripts/e2e-shard.mjs blank-bank (run detached with nohup)
- Exit code: 0
- Counts: passed 79, failed 0, skipped 0, not run 0
- Duration: 1466 s (24.4 min)
- Failed tests: none
