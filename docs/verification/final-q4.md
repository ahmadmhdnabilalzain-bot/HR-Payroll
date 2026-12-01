# final-q4 gate verification

Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
Command per shard: `pnpm e2e:shard <name> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
Install: `pnpm install --frozen-lockfile` (ok). No code, tests or scanners changed.

| Shard | Tests listed | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|
| helpdesk | 4 | 3 | 0 | 1 | 7s |
| warnings | 14 | 7 | 0 | 7 | 15s |
| payables | 32 | 22 | 0 | 10 | 70s (1.2m) |
| einvoice | 10 | 9 | 0 | 1 | 11s |
| crm | 4 | 3 | 0 | 1 | 9s |

All shards passed on first run; no reruns were needed.

Skipped tests: the shard runner skips most `[phone]` project tests (the same spec runs on desktop and phone;
the skipped entries are phone variants, e.g. all 7 in warnings). Skip reasons are set in the specs/runner, not by this gate.
