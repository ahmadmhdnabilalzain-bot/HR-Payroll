# Gate run 6 — HR part 1 of 3

- Commit: e3df23dd949cdde4feb781ba9fdf43942f74437c (checkout of claude/stage1-candidate)
- Command: `pnpm e2e:shard failopen-hr-phone --workers=2 -- --trace off --shard=1/3`
- Part: 1 of 3 (shard 1/3)
- Result: **PASS** — 10 passed, 0 failed, 0 skipped
- Duration: 8.3 min test run (497 s); ~8 min wall incl. build

## Sum check (list-only, per controller request)
- --shard=1/3: 10 tests; 2/3: 9; 3/3: 9; unsharded: 28. 10+9+9 = 28 — partition complete, part 1 non-vacuous.
