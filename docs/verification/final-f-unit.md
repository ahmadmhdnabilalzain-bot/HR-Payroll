# final-f unit gate

Commit: 2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0 (origin/claude/stage1-candidate)

| Gate | Result | Time |
|---|---|---|
| pnpm install --frozen-lockfile | ok | 4s |
| web vitest | PASS: 590 files, 7141 passed, 1 skipped, 0 failed | ~9.0 min |
| web typecheck | PASS | 18s |
| pnpm lines | PASS (max 80) | - |
| migration duplicate check | PASS (no output) | - |
| api vitest | PASS: 293 files, 2515 passed, 50 skipped, 0 failed | ~13.5 min |

Notes: api run needed more than 10 min (an earlier 580s attempt via `pnpm test` was cut off by timeout, no failure). Vitest logged a worker-terminate timeout notice for tests/posting.test.ts at teardown; the run still exited 0. Web run showed stderr warnings only (nested dialog in p, duplicate React keys, Sentry config notice).

Verdict: PASS
