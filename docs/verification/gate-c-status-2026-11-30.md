# Gate C status — 2026-11-30 (stopped on owner hold)

Release candidate checkout: detached HEAD at 289ed24 (claude/affectionate-carson-0qoxdu). Nothing was pushed to it.

| # | Shard | Result |
|---|-------|--------|
| 1 | failopen-weak-graphics | PASS (2 passed, 6s, built with --rebuild) |
| 2 | failopen-hr-desktop | STOPPED by hold at part 9 of 17: parts 1-8 passed, 0 failures so far |
| 3-11 | gm-desktop, hr-phone, gm-phone, manager-desktop, employee-desktop, it-desktop, manager-phone, employee-phone, it-phone | NOT RUN |

No failures, so no stale-test / flaky / fail-open findings yet. Each hr-desktop part takes ~1.5-2.7 min.

## Resume (from repo root, `pnpm install --frozen-lockfile` already done)
    node apps/web/scripts/e2e-shard.mjs failopen-hr-desktop --resume
    node apps/web/scripts/e2e-shard.mjs failopen-gm-desktop
    node apps/web/scripts/e2e-shard.mjs failopen-hr-phone
    node apps/web/scripts/e2e-shard.mjs failopen-gm-phone
    node apps/web/scripts/e2e-shard.mjs failopen-manager-desktop
    node apps/web/scripts/e2e-shard.mjs failopen-employee-desktop
    node apps/web/scripts/e2e-shard.mjs failopen-it-desktop
    node apps/web/scripts/e2e-shard.mjs failopen-manager-phone
    node apps/web/scripts/e2e-shard.mjs failopen-employee-phone
    node apps/web/scripts/e2e-shard.mjs failopen-it-phone
Progress files: apps/web/e2e-progress/ (shards.jsonl, <shard>.log).
