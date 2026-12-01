# final-f-leak2 gate

- Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Setup: `pnpm install --frozen-lockfile`; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`; each shard run with `-- --workers=4 --trace off`
- No product code, tests or scanners changed.

| Shard | Result | Duration |
|---|---|---|
| leak-mirsal | PASS 10/10 | 177s |
| leak-elnilein | PASS 10/10 | 182s |

Tests: `e2e/leak-scan.spec.ts` "no amount shows while hidden" and "no amount shows after an action while hidden" for roles employee, manager, hr, gm, it, in each of mirsal and elnilein.

**Overall: PASS**
