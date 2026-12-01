# Gate run 7 — failopen-gm-desktop shard 1/3

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- Listing: 1/3 = 10, 2/3 = 9, 3/3 = 9; sum 28 = unsharded 28 (OK, my part non-empty)
- Run: pnpm e2e:shard failopen-gm-desktop --workers=2 -- --trace off --shard=1/3
- Result: **FAIL** — 9 passed, 1 failed, 493 s (~8.2 min)

## Failure
`[desktop] › e2e/failopen.spec.ts:409:7 › fail-open absent gm 1366x768 part 7 of 28`

First error (failopen.spec.ts:417, `expect(found).toEqual([])`), 8 "covered" findings:
```
gm 1366x768 #/entities [covered] a. "Home" under button._label_1fqw9_66 "Group view is off"
gm 1366x768 #/entities/profile [covered] (same)
gm 1366x768 #/entities/rates [covered] (same)
gm 1366x768 #/entities/pay [covered] (same)
gm 1366x768 #/entities/ledger [covered] (same)
gm 1366x768 #/entities/moves [covered] (same)
gm 1366x768 #/entities/recharges [covered] (same)
gm 1366x768 #/entities/setup [covered] a. "Home" under button._label_1fqw9_66 "Group view"
```
