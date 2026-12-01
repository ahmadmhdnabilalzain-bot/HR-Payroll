# W1 gate report, 1 December 2026

Worker branch: `claude/w1-gate-report`. Base: `claude/stage1-candidate`.
Report only: no product code, tests, allow lists or golden files were changed.
Runs were one at a time on port 4321, each against this checkout's own
`apps/web/dist` (the runner's `build` stamp matched the source id).
Progress files live in `apps/web/e2e-progress/` (git-ignored).

## Summary table

| Shard | Passed | Failed | Skipped | Duration | Verdict |
|---|---|---|---|---|---|
| leak-bank-hidden (desktop) | 14 | 0 | 0 | 9.6 min | PASS |
| no amount shows while hidden: hr (alone) | 1 | 0 | 0 | 2.0 min | PASS (did not crash) |
| leak-bank-action (desktop) | 14 | 0 | 0 | 8.8 min | PASS |
| core | 215 | 0 | 13 | 10.1 min | PASS |
| reports | 85 | 0 | 3 | 7.5 min | PASS |

Source ids: leak shards `b27cea33` (HEAD before the report commit); core and
reports `837f58b0` (HEAD after the report commit, which changed only docs).
The runner rebuilt dist/ for the new HEAD; the product code is identical.

## Shard details

### leak-bank-hidden (desktop)

14 of 14 passed, runner status `passed`, source `b27cea33b9c81444a30385fb00d124d832e86304`.
The hr test that crashed the browser on the earlier machine passed inside the shard
(2.0 min) and passed again when run alone (see below).

### no amount shows while hidden: hr (alone)

Run with `playwright test --project=desktop e2e/leak-scan.spec.ts -g "no amount shows while hidden: hr$"`
against the same build. Passed, 2.0 min, no browser crash.
