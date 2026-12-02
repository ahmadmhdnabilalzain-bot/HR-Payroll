STATUS: INCOMPLETE: security-platform not yet run

Runner h: browser e2e shards from apps/web (`node scripts/e2e-shard.mjs <name>`), each run once, foreground, no code, test, golden or allow-list changed.

Commit tested: fbbe732e (claude/integration-final, checked out detached; the fetched head was fbbe732e, so no substitution was needed)

Setup: `pnpm install --frozen-lockfile` completed.

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| warnings | 0 | 7 | 0 | 7 | 0 | 27s |
| contracts | 0 | 14 | 0 | 0 | 0 | 39s |
| pos | 0 | 7 | 0 | 1 | 0 | 24s |
| security-platform | not run yet | | | | | |

Skipped: all skips are in the `[phone]` project (warnings 7, pos 1) or `[phone]` residency/second-step (security-platform 2). No WebKit project ran, so no tests were marked NOT RUN for a missing browser.

Failed tests: none so far.
