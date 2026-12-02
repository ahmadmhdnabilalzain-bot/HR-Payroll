STATUS: COMPLETE

Runner: s
Commit tested: 5950dd1f (branch claude/design-joined-c, checked out detached)
Setup: pnpm install --frozen-lockfile; each shard run detached with nohup, one after another, via apps/web `node scripts/e2e-shard.mjs <name>`, with a `timeout` of the listed minutes.

## Shard results

| Shard | Exit | Passed | Failed | Skipped | Not run | Duration |
|---|---|---|---|---|---|---|
| scenarios | 0 | 46 | 0 | 0 | 0 | 154 s |
| pay-extras | 0 | 18 | 0 | 0 | 0 | 69 s |
| projects | 0 | 2 | 0 | 0 | 0 | 6 s |
| forecast | 0 | 2 | 0 | 0 | 0 | 6 s |

Failed tests: none.
Restarts: none needed.
