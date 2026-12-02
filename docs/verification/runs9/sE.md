STATUS: INCOMPLETE: shards leak-bank-action and blank-bank still to run (partial report after shard 1 of 3)

Runner: sE
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from claude/design-joined-c; checked out detached)
Setup: pnpm install --frozen-lockfile (exit 0)

## Shard leak-bank-hidden (limit 60 min)
- Command: node scripts/e2e-shard.mjs leak-bank-hidden (run detached with nohup, waited for in foreground by polling)
- Exit code: 0
- Counts: passed 18, failed 0, skipped 0, not run 0
- Duration: 1205 s (20.1 min)
- Failed tests: none
