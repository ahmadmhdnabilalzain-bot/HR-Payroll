# gate-run7-hrd1 — failopen-hr-desktop shard 1/3

Result: **FAIL**

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- Part counts (--list): 1/3 = 10, 2/3 = 9, 3/3 = 9, unsharded = 28. Sum 10+9+9 = 28 ✓. My part non-empty ✓.
- Run: `pnpm e2e:shard failopen-hr-desktop --workers=2 -- --trace off --shard=1/3`
- Counts: 9 passed, 1 failed (10 total)
- Duration: 502s (~8.4 min test time)

## Failure
`[desktop] › e2e/failopen.spec.ts:409:7 › fail-open absent hr 1366x768 part 7 of 28`

First error: `expect(found).toEqual([])` at failopen.spec.ts:417 — expected [], received 8 entries:
```
hr 1366x768 #/entities [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/profile [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/rates [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/pay [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/ledger [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/moves [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/recharges [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
hr 1366x768 #/entities/setup [covered] a. "Home" under button._label_1fqw9_66 "Group view"
```
(Nothing edited.)
