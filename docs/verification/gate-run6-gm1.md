# Gate run 6 - gm1 (failopen-gm-phone, part 1 of 3)

- Commit: e3df23dd949cdde4feb781ba9fdf43942f74437c (claude/stage1-candidate)
- Command: `pnpm e2e:shard failopen-gm-phone --workers=2 -- --trace off --shard=1/3`
- Part: shard 1/3 (this is part 1 of 3; other parts run elsewhere)
- Result: **PASS** - 10 passed, 0 failed, 0 skipped
- Tests: `fail-open absent gm 428x926` parts 1-10 of 28 (e2e/failopen.spec.ts:409)
- Time: 8.1 min Playwright (485 s shard, ~491 s wall including build)
- No product code, tests or scanners were changed.
