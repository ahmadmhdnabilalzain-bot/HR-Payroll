# Gate run 8 - unit

- Candidate: origin/claude/stage1-candidate
- Head: 2ee2ab096a8aef62bf77d6c584ca213df60bd5ee
- Result: **PASS**

| Check | Result | Time |
|---|---|---|
| `pnpm install --frozen-lockfile` | ok | 5s |
| `cd apps/web && pnpm exec vitest run --reporter=dot` | 590/590 files passed; 7141 passed, 1 skipped, 0 failed (7142 total) | 763.6s (~12.7 min) |
| `pnpm --filter @payroll/web typecheck` | exit 0 | 53s |
| `pnpm lines` | exit 0 (line length ok, max 80) | <1s |

Failures: none. Stderr noise only (Sentry traceLifecycle notice in monitor-browser test).
