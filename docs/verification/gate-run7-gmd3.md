# Gate run 7 — failopen-gm-desktop shard 3/3

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- List counts: shard 1/3 = 10, 2/3 = 9, 3/3 = 9, unsharded = 28 → sum 28 = unsharded ✓ (part non-empty)
- Command: pnpm e2e:shard failopen-gm-desktop --workers=2 -- --trace off --shard=3/3
- Result: PASS — 9 passed, 0 failed (parts 20–28 of 28)
- Duration: 10.6 min test run (636 s); ~11 min total including install/list
