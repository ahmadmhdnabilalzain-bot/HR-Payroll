# e2e baseline status at checkpoint (release candidate f86d543 code = 576073a)

| shard | status |
|---|---|
| core | passed |
| pay | passed |
| people | passed |
| requests | passed |
| time | passed |
| intel | passed |
| reports | passed |
| setup | passed |
| sweeps | passed |
| session | failed |
| resign | passed |

## Per-shard test counts from logs

- core.log: 202 passed, 0 failed
- intel.log: 92 passed, 0 failed
- ledger.log: 6 passed, 0 failed
- pay.log: 59 passed, 0 failed
- people.log: 143 passed, 0 failed
- reports.log: 70 passed, 0 failed
- requests.log: 43 passed, 0 failed
- resign.log: 7 passed, 0 failed
- server.log: 0 passed, 0 failed
- session.log: 11 passed, 1 failed
    - FAIL: e2e/session-reminder.spec.ts:19:1 › asks, hides amounts, and Escape stays signed in (3.5s)
- setup.log: 8 passed, 0 failed
- sweeps.log: 34 passed, 0 failed
- time.log: 52 passed, 0 failed

## Notes at checkpoint (13:45 UTC, 30 Nov)
- Run stopped by the owner's hold while the `ledger` shard was running
  (6 of its tests had passed). Not yet run: ledger (finish), payables,
  warnings, golden, devices (deferred by the owner), scenarios, and the
  walks and fail-open groups (those are run by the release gate sessions).
- `session` shard: 11 passed, 1 failed: session-reminder 'asks, hides
  amounts, and Escape stays signed in'. Earlier it failed once under load
  and passed on rerun; the idle default changed from 15 to 10 minutes
  (LEDGER 24cy), so check that this spec's timing still fits before the
  deploy: rerun it alone first.
- Release gate B (first results): nodead-home PASS; nodead-bell FAIL 1
  (employee bell list items without a link); nodead-dashboards FAIL 1
  (Decisions heading not focused after #/home/decisions). Reruns pending.
- Resume: `cd apps/web && node scripts/e2e-shard.mjs quick --resume`.
