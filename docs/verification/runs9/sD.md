STATUS: COMPLETE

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

## intel
- Command: `node scripts/e2e-shard.mjs intel` (detached, polled to completion)
- Exit code: 0
- Counts: passed 181, failed 0, skipped 41, did not run 0
- Duration: 520s (shard reports 8.5m)

### Skipped (41, all phone project)
- e2e/intel-governance.spec.ts:241:1 › law watch: a quote is required, the redline shows, a second person signs
- e2e/intel-governance.spec.ts:57:1 › an employee, a manager and IT cannot open a check by link
- e2e/intel-governance.spec.ts:82:1 › step-up: maker cannot sign, the checker needs the second device
- e2e/intel-ops.spec.ts:112:1 › 1-on-1: private notes never reach the employee
- e2e/intel-ops.spec.ts:137:1 › role review prompt shows its basis and never touches a grade
- e2e/intel-ops.spec.ts:149:1 › time to productivity shows milestones against a median, no score
- e2e/intel-ops.spec.ts:160:1 › roll-call: start, test answers, escalate, close, report
- e2e/intel-ops.spec.ts:185:1 › roll-call: a person answers for themselves and sees no list of others
- e2e/intel-ops.spec.ts:201:1 › contractors: signals with their basis, no verdict, amounts mask
- e2e/intel-ops.spec.ts:222:1 › a bank hides kit and housing; a field business turns them on
- e2e/intel-ops.spec.ts:24:1 › the calendar check warns from the company's own entries
- e2e/intel-ops.spec.ts:257:1 › IT sees none of the people-insight pages
- e2e/intel-ops.spec.ts:267:1 › the dark theme and the page hold at a narrow width
- e2e/intel-ops.spec.ts:57:1 › bus factor: a single holder is listed and a plan becomes a task
- e2e/intel-ops.spec.ts:69:1 › HR's Waiting for a decision stays four through all of it
- e2e/intel-ops.spec.ts:81:1 › skills: the employee consents, the manager asks, only a yes joins
- e2e/intel-pay.spec.ts:137:1 › slider: consequences first, then agreement and sign-off
- e2e/intel-pay.spec.ts:165:1 › recurring charges: a finding, its steps become tasks, undo
- e2e/intel-pay.spec.ts:183:1 › dependants: a claim over the balance is refused; renewal starts early
- e2e/intel-pay.spec.ts:201:1 › travel: a rate is needed; the draft is a proposal
- e2e/intel-pay.spec.ts:20:1 › the liability ticker needs a method, then forecasts
- e2e/intel-pay.spec.ts:221:1 › lattice: a manager sees the team without pay; HR sees the estimate
- e2e/intel-pay.spec.ts:239:1 › an employee sees own pages and not the company ones
- e2e/intel-pay.spec.ts:257:1 › HR Waiting for a decision stays four after every step
- e2e/intel-pay.spec.ts:40:1 › an earmark is a proposal that moves no money
- e2e/intel-pay.spec.ts:59:1 › IT sees no pay intelligence
- e2e/intel-pay.spec.ts:70:1 › hold-back: record a payment, the GM signs the release
- e2e/intel-pay.spec.ts:97:1 › file check: no WPS wording when it does not apply; fixes and recheck
- e2e/intel-people.spec.ts:133:1 › a concern: raised without a name, answered, passed up
- e2e/intel-people.spec.ts:189:1 › retention prompts: HR sees the basis, a manager their reports only
- e2e/intel-people.spec.ts:204:1 › the pulse: opens on Friday, one answer, small groups hide
- e2e/intel-workforce.spec.ts:117:1 › pay equity hides small groups and explains its method
- e2e/intel-workforce.spec.ts:132:1 › IT reaches none of it; a module that is off says so
- e2e/intel-workforce.spec.ts:85:1 › the structure sandbox: move, mark, cost, share, totals only
- e2e/pay-benchmarks.spec.ts:110:1 › only HR and the General manager open it
- e2e/pay-benchmarks.spec.ts:26:1 › no survey, no figure; the sample loads and is labelled
- e2e/pay-benchmarks.spec.ts:47:1 › a bad paste lists every fault with its line and saves nothing
- e2e/pay-benchmarks.spec.ts:66:1 › a clean paste shows a preview first, then saves
- e2e/pay-benchmarks.spec.ts:82:1 › Hide amounts masks the bands, the compa-ratio and the position
- e2e/pay-benchmarks.spec.ts:99:1 › the gap check explains its figure
- e2e/pension-leak.spec.ts:89:1 › no amount shows while hidden on the pension screens
