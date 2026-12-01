# Gate run 6 (u2) — stage1-candidate

Head: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
Install: `pnpm install --frozen-lockfile` ok (4.5s). No product code/tests changed.

**Result: FAIL — 1 failure in apps/web (deterministic, reproduced 2x in isolation).**

| Package | Files | Tests | Result | Time |
|---|---|---|---|---|
| packages/api | 293 pass | 2515 pass, 50 skipped | PASS | 14.8 min |
| packages/engine | 119 | 1718 | PASS | 12s |
| packages/contract | 30 | 288 | PASS | 5s |
| packages/demo-data | 79 | 822 | PASS | 15s |
| packages/ai | 2 | 25 | PASS | <1s |
| packages/mcp | 3 | 61 | PASS | 3s |
| packages/monitor | 6 | 54 | PASS | 2s |
| packages/tenant | 5 | 102 | PASS | 1s |
| packages/time-client | 5 | 75 | PASS | 2s |
| packages/wps | 13 | 183 | PASS | 6s |
| apps/mobile (vitest + smoke.mjs) | 12 | 87 | PASS | 3s |
| apps/web | 589 pass, 1 FAIL (590) | 7140 pass, 1 FAIL, 1 skipped | **FAIL** | ~10 min |

(packages/glossary has no test script.)

## Failure
`apps/web/tests/unit/demo-selectors.test.ts > demo selectors > counts-reconcile-with-the-rows`
```
AssertionError: expected 2 to be 1 // Object.is equality
 ❯ tests/unit/demo-selectors.test.ts:36:29
```
Fails identically when the file is run alone (2 of 2 runs), so not a
cross-test or load flake. Not triaged further (gate runner only).

## Other checks
- `pnpm lines`: ok (max 80).
- Migration duplicate check: prints nothing (PASS).
