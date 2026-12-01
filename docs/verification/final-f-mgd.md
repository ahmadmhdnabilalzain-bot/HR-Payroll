# final-f-mgd: failopen-manager-desktop gate

- Candidate: origin/claude/stage1-candidate @ 2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0
- Install: pnpm install --frozen-lockfile (OK)
- `--list`: 10 tests (non-zero, OK)
- Run: `pnpm e2e:shard failopen-manager-desktop -- --workers=4 --trace off`
- Result: **PASS** - 10 passed, 0 failed, 0 skipped
- Duration: 4.3 min (257 s)
