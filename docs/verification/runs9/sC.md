STATUS: COMPLETE

Runner: sC
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from origin/claude/design-joined-c; detached checkout)
Setup: pnpm install --frozen-lockfile (exit 0)
Shards run, in order, each once in the background via nohup and polled to completion.

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|-------|------|--------|--------|---------|-------------|----------|
| pay     | 0 | 144 | 0 | 18 | not reported separately | 518 s |
| session | 0 | 12  | 0 | 0  | not reported separately | 87 s  |
| core    | 0 | 215 | 0 | 13 | not reported separately | 730 s |

Totals: 371 passed, 0 failed, 31 skipped.

Failed tests: none.

Notes:
- The shard summaries report "skipped" counts but do not give the reason; WebKit tests were not separately identified. No browser was installed by this runner.
- Logs: apps/web/e2e-progress/{pay,session,core}.log on the runner host (not committed); stdout copies at /tmp/pay.log, /tmp/session.log, /tmp/core.log.
