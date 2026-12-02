STATUS: INCOMPLETE: shards pay-extras, projects, forecast still running

Runner: s
Commit tested: 5950dd1f (branch claude/design-joined-c, detached)
Setup: pnpm install --frozen-lockfile; each shard run detached with nohup, in sequence, via apps/web `node scripts/e2e-shard.mjs <name>`.

## Shard results

| Shard | Exit | Passed | Failed | Skipped | Not run | Duration |
|---|---|---|---|---|---|---|
| scenarios | 0 | 46 | 0 | 0 | 0 | 154 s (2.6 min) |

Failed tests: none.
