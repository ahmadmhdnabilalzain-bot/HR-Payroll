STATUS: COMPLETE

# Runner e: browser test run 10

- Commit tested: 5950dd1f6 (`Staff Home: hairline dividers; golden text regenerated for the new design`), checked out detached from `claude/design-joined-c`. The commit was present in the fetch, so no fallback was needed.
- Setup: `pnpm install --frozen-lockfile` exited 0.
- Shards run: `leak-najma` only, once, detached with nohup and polled to completion.

## Per shard

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| leak-najma | 0 | 10 | 0 | 0 | 0 | 897 s (14.9 min) |

Command: `node scripts/e2e-shard.mjs leak-najma` (limit 45 min, per `list`). Project: desktop. WebKit was not needed.

Test list (all passed):
1. no amount shows while hidden: najma, hr (2.9m)
2. no amount shows while hidden: najma, gm (2.8m)
3. no amount shows while hidden: najma, manager (48.1s)
4. no amount shows while hidden: najma, employee (32.7s)
5. no amount shows while hidden: najma, it (34.7s)
6. no amount shows after an action while hidden: najma, hr (2.9m)
7. no amount shows after an action while hidden: najma, gm (2.6m)
8. no amount shows after an action while hidden: najma, manager (43.0s)
9. no amount shows after an action while hidden: najma, employee (29.4s)
10. no amount shows after an action while hidden: najma, it (34.0s)

Spec: `e2e/leak-scan.spec.ts`. Full log: `apps/web/e2e-progress/leak-najma.log` (in the runner workspace).

## Failed tests

None.
