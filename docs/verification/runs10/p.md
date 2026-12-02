STATUS: INCOMPLETE: shard people-core still running

# Run 10 — runner p

Commit tested: 5950dd1f (Staff Home: hairline dividers; golden text regenerated for the new design), branch claude/design-joined-c, checked out detached.
Setup: `pnpm install --frozen-lockfile` exit 0.
Shards run one after another with `node scripts/e2e-shard.mjs <name>` from apps/web (started detached with nohup; log per shard at /tmp/<name>.log).

| Shard | Exit | Passed | Failed | Skipped | Not run | Duration |
|---|---|---|---|---|---|---|
| contracts | 0 | 14 | 0 | 0 | 0 | 54s |
| security-controls | 0 | 10 | 0 | 0 | 0 | 52s |

## Failed tests

None.
