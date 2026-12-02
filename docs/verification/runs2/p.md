STATUS: COMPLETE

Runner: p
Commit tested: fbbe732e (checked out detached; fetched origin/claude/integration-final first, commit present)
Setup: pnpm install --frozen-lockfile succeeded (ignored build scripts: esbuild@0.28.2)

## Shards (from apps/web, run once each, foreground via timeout-moved background, not retried)

| Shard | Exit | Passed | Failed | Skipped | Did not run | Duration |
|---|---|---|---|---|---|---|
| leak-bank-finance (limit 30 min) | 0 | 2 | 0 | 0 | 0 | 36s |
| leak-najma (limit 45 min) | 0 | 10 | 0 | 0 | 0 | 902s (15.0m) |

Failed tests: none.

Notes:
- leak-bank-finance: "no amount shows while hidden, finance switches on: hr" and "... : gm" both passed.
- leak-najma: 10 tests passed; the shard's own summary reports 0 not passed.
- The leak-najma run exceeded the 10-minute foreground tool limit and was continued in the background; it ran to completion with exit 0.
- Report commit made once after both shards, not after each shard as the brief asks.
