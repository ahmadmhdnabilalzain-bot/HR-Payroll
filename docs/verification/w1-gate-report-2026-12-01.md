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
| people | 287 | 0 | 71 | 13.5 min | PASS |
| intel | 166 | 0 | 40 | 7.0 min | PASS |
| time | 120 | 4 | 24 | 6.6 min | FAIL: 4 devices.spec.ts tests, WebKit not installed (see section below; rerun pending) |
| ui-conformance | 5 | 0 | 5 | 4.7 min | PASS |
| nodead-home | 7 | 0 | 7 | 1.2 min | PASS |
| nodead-bell | 7 | 0 | 7 | 1.5 min | PASS |
| nodead-dashboards | 8 | 0 | 8 | 2.3 min | PASS |
| nodead-clicks quarter 1/4 (desktop) | 366 | 0 | 0 | 67.5 min | PASS (partial: --shard run) |
| nodead-clicks quarter 2/4 (desktop) | 365 | 0 | 0 | 63.4 min | PASS (partial: --shard run) |

Source ids for the later rows: `837f58b0` (after the first report commit) and
`b8d599b3` (after the second). Between them only `docs/verification/` changed;
the runner rebuilt `dist/` each time the HEAD moved.

### time: devices.spec.ts (4 tests)

Tests: `devices.spec.ts:79` "the checks flag a broken page and pass the sound parts",
`:104` "a bar with the safe-area padding passes", `:109` "a right-to-left page cut off
on the left is flagged", `:115` "the phone walk measures Home and the palette".
Project desktop. All four fail in browser launch: `browserType.launch: Executable
doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`. Classification: environment
(WebKit not installed), not a product failure. Installing WebKit was not run: the
sandbox rule forbids `playwright install` here. Verdict: not a gate pass for devices;
recorded as WebKit not installed. Reruns alone are pending.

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
