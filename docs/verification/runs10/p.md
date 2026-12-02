STATUS: COMPLETE

# Run 10 — runner p

Commit tested: 5950dd1f (Staff Home: hairline dividers; golden text regenerated for the new design), branch claude/design-joined-c, checked out detached.
Setup: `pnpm install --frozen-lockfile` exit 0.
Shards run one after another with `node scripts/e2e-shard.mjs <name>` from apps/web (each started detached with nohup; log per shard at /tmp/<name>.log). No shard was retried.

| Shard | Exit | Passed | Failed | Skipped | Not run | Duration |
|---|---|---|---|---|---|---|
| contracts | 0 | 14 | 0 | 0 | 0 | 54s |
| security-controls | 0 | 10 | 0 | 0 | 0 | 52s |
| people-core | 0 | 6 | 0 | 6 | 0 | 34s |

Skips: people-core's 6 `[phone]` tests are skipped by their own spec (`test.skip(info.project.name === "phone", "role menu is an avatar")` in e2e/dataimport.spec.ts:35 and the same guard in the other specs). They are intentional, not failures.

## Failed tests

None.
