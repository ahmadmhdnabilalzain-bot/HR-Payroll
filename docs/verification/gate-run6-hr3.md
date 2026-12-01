# Gate run 6 - failopen-hr-phone - part 3/3

- Commit: e3df23dd949cdde4feb781ba9fdf43942f74437c (checkout of claude/stage1-candidate)
- Command: `pnpm e2e:shard failopen-hr-phone --workers=2 -- --trace off --shard=3/3`
- Result: **PASS** - 9 passed, 0 failed (chunks 20-28 of 28)
- Duration: 11.0 min test time, 663 s shard (669 s wall incl. build)
- Non-vacuous check: `--list` per shard = 10 / 9 / 9 tests; sum 28 = unsharded total 28.
