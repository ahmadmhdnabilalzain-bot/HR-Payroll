# Gate run 6 (u1): FAIL

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- `pnpm install --frozen-lockfile`: ok
- Web unit suite (`pnpm exec vitest run --reporter=dot`, apps/web): **FAIL**
  - Test files: 590 (589 passed, 1 failed)
  - Tests: 7142 (7140 passed, 1 failed, 1 skipped)
  - Duration: 607.8 s (~10.1 min)
- `pnpm --filter @payroll/web typecheck`: pass
- `pnpm lines`: pass (max 80)

## Failure

`tests/unit/demo-selectors.test.ts > demo selectors > counts-reconcile-with-the-rows`

```
AssertionError: expected 2 to be 1 // Object.is equality
 ❯ tests/unit/demo-selectors.test.ts:36:29
     36|     expect(notes(d).length).toBe(1);
```

## Rerun (file alone)

Same failure, same assertion (1 failed | 8 passed). Deterministic, not a flake.
