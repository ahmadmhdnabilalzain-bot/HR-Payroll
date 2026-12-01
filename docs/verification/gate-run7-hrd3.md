# Gate run 7 — failopen-hr-desktop shard 3/3

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- Command: `pnpm e2e:shard failopen-hr-desktop --workers=2 -- --trace off --shard=3/3`
- List counts: 1/3 = 10, 2/3 = 9, 3/3 = 9, unsharded = 28. Sum 10+9+9 = 28 ✓; my part non-empty ✓
- Result: **PASS** — 9 passed, 0 failed (parts 20–28 of 28)
- Run time: 11.0 min test time (661 s shard wall clock)
