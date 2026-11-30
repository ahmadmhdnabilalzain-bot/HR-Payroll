# Gate A status, 2026-11-30 (stopped on owner hold)

Source commit under test: 289ed24bb080cffb1ed3125be61075243ecaeed5 (branch claude/affectionate-carson-0qoxdu)

| Shard | Result |
|---|---|
| leak-bank-hidden | PASS (14 passed, 300 s) |
| leak-bank-action | PASS (14 passed, 315 s) |
| leak-najma | INTERRUPTED: was running when stopped; no result recorded |
| leak-mirsal | NOT RUN |
| leak-elnilein | NOT RUN |

No failures, so no stale-test or product findings. No test or product code was changed.

## Resume (from repo root)
    pnpm install --frozen-lockfile
    node apps/web/scripts/e2e-shard.mjs leak-najma --resume
    node apps/web/scripts/e2e-shard.mjs leak-mirsal --resume
    node apps/web/scripts/e2e-shard.mjs leak-elnilein --resume

`--resume` skips shards that already passed for the same code and build. Add `--rebuild` only if dist/ is stale.
Progress: apps/web/e2e-progress/shards.jsonl (git-ignored).
