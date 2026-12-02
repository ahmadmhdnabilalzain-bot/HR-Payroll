STATUS: COMPLETE

Runner: sB
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from origin claude/design-joined-c; commit present)
Setup: pnpm install --frozen-lockfile (ok)

## Shard: people
- Command: node scripts/e2e-shard.mjs people (run from apps/web, detached with nohup, polled in foreground)
- Exit code: 0
- Counts: passed 337, failed 0, skipped 55, did not run 0
- Duration: 1048 s (17.4 min); shard budget 25 min
- Failed tests: none

## Shard: requests
- Command: node scripts/e2e-shard.mjs requests (run from apps/web, detached with nohup, polled in foreground)
- Exit code: 0
- Counts: passed 111, failed 0, skipped 21, did not run 0
- Duration: 356 s (5.9 min); shard budget 25 min
- Failed tests: none
