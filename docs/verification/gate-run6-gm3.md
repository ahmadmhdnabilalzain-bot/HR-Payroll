# gate-run6-gm3

- Commit: e3df23dd949cdde4feb781ba9fdf43942f74437c (claude/stage1-candidate)
- Command: `pnpm e2e:shard failopen-gm-phone --workers=2 -- --trace off --shard=3/3`
- Part: 3 of 3 (chunks 20-28 of 28)
- Result: PASS - 9 passed, 0 failed (10.5 min test time, 633s wall)
- Sum check (`--list`): shard 1/3 = 10, 2/3 = 9, 3/3 = 9; total 28 = unsharded 28. Not vacuous.
- Note: a first attempt was killed by my own tool timeout after 7/9 passed; the full part was rerun from scratch and the result above is from that rerun.
