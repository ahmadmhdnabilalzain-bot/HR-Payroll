# Gate run 7 (b2)

Commit tested: `25d47db30efde334521cd2d9ecb14dd38ac2039f` (origin/claude/stage1-candidate)
Flags: `--workers=2 -- --trace off`. No product code, tests or scanners edited.

| # | Shard | Result | Counts | Time |
|---|-------|--------|--------|------|
| 1 | verify | exit 0 | 3057 tests, 3057 in a shard (11 listed "in several": session-reminder x6 core+session, waiting-count x1 core+requests, devices x4 time+devices) | 72 s (1.2 min) |
| 2 | failopen-weak-graphics | PASS | 2 passed, 0 failed, 0 skipped | 9 s (0.15 min) |
| 3 | blank-ratchet | **FAIL** | 210 passed, 42 failed, 0 skipped | 1191 s (19.8 min) |
| 4 | blank-bank | PASS | 77 passed | 685 s (11.4 min) |
| 5 | blank-najma | PASS | 76 passed | 676 s (11.3 min) |
| 6 | blank-mirsal | PASS | 75 passed | 674 s (11.2 min) |
| 7 | blank-elnilein | PASS | 75 passed | 676 s (11.3 min) |

## Verdict: FAIL

blank-ratchet: 42 chunks of `e2e/blank-pages.spec.ts:56` ("blank pages: <role> [<routes>]") fail.

First error (hr [assets+assist+attpay+bankchan]):

```
Error: allow-list entries that are no longer blank
- Expected: []
+ Received: ["#/assets/register [Fully depreciated]", "#/assets/register [Disposed]"]
  at e2e/blank-pages.spec.ts:76
```

Other failing chunks hit the same assertion, e.g. hr [helpdesk], hr [people 2/2], gm [people 2/2],
manager [resign+review360+schedule+staffing], employee [fleet+helpdesk+home+intel], it [helpdesk+home],
finance_officer, accountant, pro_coordinator, office_admin, compliance_officer, fleet_manager,
recruiter, branch_manager, auditor_readonly chunks. Full list: `apps/web/e2e-progress/blank-ratchet.log`
on the gate runner.
