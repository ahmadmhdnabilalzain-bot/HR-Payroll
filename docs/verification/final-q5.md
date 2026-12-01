# final-q5 gate run

Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate).
Command per shard: `pnpm e2e:shard <name> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers). No product code, tests or scanners were changed.

| Shard | Listed | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|
| contracts | 14 | 12 | 2 | 0 | 25s (0.4 min) |
| pos | 8 | 7 | 0 | 1 | 13s (0.2 min) |
| security-platform | 20 | 18 | 0 | 2 | 31s (0.5 min) |
| people-core | 12 | 3 | 3 | 6 | 17s (0.3 min) |

Skips are `test.skip` in the specs (phone project, e.g. docgaps: "role menu is an avatar"), not caused by the failures.

## Failures

### contracts: `e2e/contracts.spec.ts:136` "a contract: add, send, sign off in order, obligation, renew" ([desktop] and [phone])
```
Error: expect(locator).toBeVisible() failed
Locator: getByRole('region', { name: 'Purchase orders' }).getByText('No match.')
Expected: visible   Timeout: 5000ms   Error: element(s) not found
> 218 |       .getByText("No match.")).toBeVisible();   (after .getByLabel("Find an order").fill("PO") at line 216)
```
Rerun of `e2e/contracts.spec.ts` once: same 2 failed, 12 passed, same error.

### people-core ([desktop] only; all three share one error)
- `e2e/docgaps.spec.ts:21` "docgaps: rules, list, reminder, waiver, seats" (assertion at spec line 63)
- `e2e/peopleterms.spec.ts:25` "peopleterms: policy, a change signed off, categories, seats"
- `e2e/suspension.spec.ts:23` "suspension: open, sign off, pay effect, lift"
```
Error: expect(locator).toBeVisible() failed
Locator: getByText('This page is not open to your role.')
Expected: visible   Timeout: 5000ms   Error: element(s) not found
```
Rerun of those three files once: same 3 failed, 3 skipped, same error.

## Verdict
Not green. 5 failing tests (2 contracts, 3 people-core), all reproduce on rerun, so they are not flakes. contracts and people-core fail; pos and security-platform pass.
Reruns were run with `E2E_BASE_URL=http://localhost:4173` against the same preview build (shards via `pnpm e2e:serve`).
