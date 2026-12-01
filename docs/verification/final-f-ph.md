# final-f-ph gate verification

Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
Command: `pnpm e2e:shard <shard> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, `pnpm install --frozen-lockfile`)

| Shard | Expected | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|---|
| failopen-manager-phone | 10 | 10 | 0 | 0 | 259 s (4.3 min) |
| failopen-employee-phone | 6 | 6 | 0 | 0 | 168 s (2.8 min) |
| failopen-it-phone | 7 | 7 | 0 | 0 | 194 s (3.2 min) |
| failopen-weak-graphics | 2 | 2 | 0 | 0 | 4 s |

Total: 25/25 passed, ~10.5 minutes of shard time. Verdict: PASS. No product code, tests or scanners changed.
