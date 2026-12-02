STATUS: INCOMPLETE: shard intel still running (pos, security-platform, setup and ui-conformance done)

Runner: sD
Commit tested: af584af8f6d9a4339d307953dcc635f0e39a0503 (fetched from claude/design-joined-c; checked out detached)
Task: shards pos, security-platform, setup, ui-conformance, intel (in that order)

## pos
- Command: `node scripts/e2e-shard.mjs pos` (run detached with nohup, polled to completion)
- Exit code: 1
- Counts: passed 9, failed 1, skipped 4, did not run 0 (the shard itself reports skipped; not classed as NOT RUN)
- Duration: 38s (shard reported 32s of test time)

### Failed tests
1. spec: `e2e/pos.spec.ts:93` (test defined at `e2e/pos.spec.ts:35`)
   - Title: `pos: shift, search, barcode, discount, split payment, receipt, return, close with variance, journal`
   - Project: phone
   - First error line: `expect(received).toEqual(expected) // deep equality` — expected `[]`, received `["More"]`
   - Assertion: `expect(small).toEqual([])` (small-target check, the element "More" is below 43.5px height)

### Skipped (4, all phone project)
- `e2e/no-dead-w1b.spec.ts:30` pos: discounts-waiting says so when none wait, and does not sit dead
- `e2e/no-dead-w1b.spec.ts:45` intake: a scan from an unknown sender can be filed
- `e2e/no-dead-w1b.spec.ts:58` my requests: an air ticket row opens its facts, not itself
- `e2e/pos.spec.ts:201` pos: a manager signs off the cashier's discount (desktop)

## security-platform
- Command: `node scripts/e2e-shard.mjs security-platform` (detached, polled to completion)
- Exit code: 0
- Counts: passed 28, failed 0, skipped 2, did not run 0
- Duration: 129s (shard reports 2.1m)

### Skipped (2, phone project)
- `e2e/residency.spec.ts:50` residency-GM-books-a-proposal
- `e2e/second-step.spec.ts:9` second-step-setting-and-pay-run-sign-off

## setup
- Command: `node scripts/e2e-shard.mjs setup` (detached, polled to completion)
- Exit code: 0
- Counts: passed 34, failed 0, skipped 0, did not run 0
- Duration: 162s (shard reports 2.7m)

## ui-conformance
- Command: `node scripts/e2e-shard.mjs ui-conformance` (detached, polled to completion)
- Exit code: 0
- Counts: passed 9, failed 0, skipped 9, did not run 0
- Duration: 517s (8.6m)

### Skipped (9, phone project)
- `e2e/ui-conformance.spec.ts:56` "D template: <role> screens keep the checklist" for each of: hr, branch_manager, employee, it, gm, sales_manager, sales_rep, service_agent, service_manager
