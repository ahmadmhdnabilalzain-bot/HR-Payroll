# Gate run 7 — failopen-gm-desktop shard 2/3

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- List counts: 1/3 = 10, 2/3 = 9, 3/3 = 9, unsharded = 28 (10+9+9 = 28, sum check OK; part non-empty)
- Command: pnpm e2e:shard failopen-gm-desktop --workers=2 -- --trace off --shard=2/3
- Result: PASS — 9 passed, 0 failed (parts 11–19 of 28)
- Duration: 594 s (~9.9 min)
