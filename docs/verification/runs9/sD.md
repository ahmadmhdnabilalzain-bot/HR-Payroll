STATUS: INCOMPLETE: shards security-platform, setup, ui-conformance and intel still running (pos done)

Runner: sD
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from claude/design-joined-c; checked out detached)
Task: shards pos, security-platform, setup, ui-conformance, intel (in that order)

## pos
- Command: `node scripts/e2e-shard.mjs pos` (run detached with nohup, polled to completion)
- Exit code: 1
- Counts: passed 9, failed 1, skipped 4, did not run 0
- Duration: 38s (shard reported 32s of test time)

### Failed tests
1. spec: `e2e/pos.spec.ts:93` (test defined at `e2e/pos.spec.ts:35`)
   - Title: `pos: shift, search, barcode, discount, split payment, receipt, return, close with variance, journal`
   - Project: phone
   - First error line: `expect(received).toEqual(expected) // deep equality` — expected `[]`, received `["More"]`
   - Assertion: `expect(small).toEqual([])` (small-target check, the element "More" is below 43.5px height)

### Skipped
- 4 tests skipped (including the phone-project variants of `no-dead-w1b.spec.ts:58` and `pos.spec.ts:201`, which are desktop-only in their definition).
