# final-f-leak1 gate verification

- Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Setup: `pnpm install --frozen-lockfile`; `cd apps/web`; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`
- Command per shard: `pnpm e2e:shard <shard> -- --workers=4 --trace off` (run sequentially)
- No product code, tests or scanners were changed.

| Shard | Expected | Result | Duration |
|---|---|---|---|
| leak-bank-hidden | 14 | 14 passed | 170s |
| leak-bank-action | 14 | 14 passed | 153s |
| leak-najma | 10 | 10 passed | 168s |

**Overall: PASS (38/38).**
