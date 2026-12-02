STATUS: COMPLETE

# Browser test run 10 — runner t

- Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design), detached checkout. It is an ancestor of origin/claude/design-joined-c (head 303a81bb).
- Shards run one after another, each once, detached with nohup. None was retried. The preview server started for each shard.
- Dependencies: `pnpm install --frozen-lockfile` succeeded.

| Shard | Exit | Passed | Failed | Skipped / not run | Duration |
|---|---|---|---|---|---|
| demo-connectors | 0 | 6 | 0 | 0 | 14 s (21 s wall) |
| b7-finance | 0 | 30 | 0 | 0 | 69 s |
| phone-sideways | 0 | 24 | 0 | 0 | 45 s |
| phone-clock-bar | 0 | 6 | 0 | 0 | 12 s |

Totals: 66 passed, 0 failed, 0 skipped, 0 not run.

Failed tests: none.

Logs were written to /tmp/<shard>.log in the runner container.
