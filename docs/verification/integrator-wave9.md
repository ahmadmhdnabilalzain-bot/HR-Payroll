# Integrator, wave 9 (30 Nov 2026)

Branch `claude/integration-wave9`, built from `integration-wave8`
(f9c6e97c). Pushed only to this branch; no pull request, no deploy, no
Render access.

## Merged (in brief order, last head taken)

| # | Branch | Head merged |
|---|---|---|
| 1 | fix-arabic-audits | ca931382 |
| 2 | fix-ui-tests | bc658b9d |
| 3 | build-ux-residuals | ae56bd22 |
| 4 | build-purchase-demo | 52c3a4bc (entities, settlement, warnings, expense claims, G2/G4/G5/G6/G10 books, recon) |
| 5 | build-time-extras | 1da89416 |
| 6 | build-pro-transaction | c0a591a1 |
| 7 | build-payroll-depth-2 | 6d409835 |
| 8 | build-insights-deep | 695aeaa2 |
| 9 | build-inventory-depth | 7fc96c5c |
| 10 | build-helpdesk | 3db0a94d |
| 11 | build-contracts-pos | already in wave 8 |

Not in this branch (as briefed): subscriptions, manufacturing, marketing,
ERP port.

## Decisions taken

1. Headed walls: where fix-ui-tests used the shared `Empty compact` and
   build-ux-residuals used `Guide` (title, why, steps), `Guide` won; the
   `Empty` import was kept where a file still uses it elsewhere.
2. build-ux-residuals' scratch spec `e2e/_dump-r.spec.ts` (writes files,
   over 80 columns) was removed.
3. Demo seeds chained in `demo/state.tsx`: history, then time, then PRO.
4. Stock: purchase-demo posts the stock opening as a journal (G2);
   inventory-depth fills 31 items with transit and posted nothing. Both
   kept: the opening journal now posts the whole opening value 12,120.00
   (transit included) as one line, so 1320 = valuation and the tie
   agrees. Tests follow (stock-valuation, stock-reflect).
5. Insights saved-view titles: the deep-demo Empty with its why text, but
   the plain-heading wording of the blank-wall rule.
6. Registries unioned per module (helpdesk, contracts, pos in shards,
   groups, kernel-registry); LEDGER.md keeps both sides; goldens: incoming
   side during merges, regenerated once at the end.
7. Stale tests fixed: `desk-cover` ("own signer"), contract
   `recent-mfa` (putPayLeaverSettings named sticky, behaviour unchanged),
   `crm-removal` list (duplicate key, moneyScan note), leak-route lists
   regenerated, four screens' empty wording, three Emirati empty lines
   (and the e2e text that matched one).
8. The UI conformance baseline was only lowered (never raised); the audit
   file was regenerated on the final tree and the ratchet passes.
9. Not taken, because outside the brief and asked only by a peer session:
   ux-implement, qa-hr, qa-finance, qa-crm, ux-overflow. Stage 2 work.
10. Migration numbers: checked, 122 files, no duplicate number (helpdesk
    is 2142). Nothing to renumber.
11. The advisor tool is not available in this session.

## Results on the final head

See the head SHA in the report. All numbers are from this tree.

- `pnpm lines`: ok (max 80). `pnpm -r typecheck`: clean.
- Web unit (`apps/web`, `vitest run tests/unit`): 588 files, 7,137
  passed, 1 skipped, 0 failed.
- engine 119 files / 1,718 passed; contract 30 / 288; wps 13 / 183;
  tenant 5 / 102; ai 2 / 25; mcp 3 / 61; all passed.
- demo-data: 1 failed of 822 (`content.test` "lists each engine flag
  and SIF finding"). Fails identically on wave 8. Owner: engine/api fix
  session.
- api: 10 failed of 2,563 (50 skipped): `conformance` happy path,
  `second-step-routes` (12 money routes to review), `tenancy` x2,
  `tenant-isolation` x3, `pg.integration` x3. The first four files fail
  the same 7 tests on wave 8; all trace to `other_payment_chain_versions`
  and the pay-correction routes (payroll depth). Owner: engine/api fix
  session. Not introduced by this wave.
- `pnpm e2e:shard verify`: 3,057 tests, 3,057 in a shard.
- Golden shard: passes (2 of 2) after the one regeneration; figure proof
  in `golden-regeneration-wave9.md`.
- Lean Render build in a clean clone (`pnpm install --frozen-lockfile
  --filter "@payroll/web..."` then `pnpm --filter @payroll/web build`):
  exit 0, built in about 5 s of build time (7 s with install).
- `apps/web/scripts/csp-check.mjs`: PASS, zero CSP violations (roles hr,
  gm, 17 routes each, 6 PDF downloads, opening film).
- `pnpm headers:check` and `pnpm secrets:bundle` do not exist on this
  branch.

## Not run here (state plainly)

- The leak shards, the blank-page shards and the failopen shards in full
  (hours on 4 CPUs): not run. The blank-wall, leak-route and amount-hidden
  unit suites pass.
- Run and passing: failopen-manager-desktop 10 of 10 (includes part 7 of
  9 style walls), failopen-employee-desktop 6 of 6.
- Independent reviewer on the hand-resolved conflicts (stock opening
  journal, seed chain, POS, insights, registries, stock tests): no bugs
  found. Not a review of the whole 698-file diff.
- Reviewer note, not a bug: the stock opening journal is dated 30 Sep but
  carries the end-of-October position, so a 1320 balance read between
  those dates will not equal the valuation on that date; the demo's own
  today agrees.

## Open items and owners

- demo-data content test and the api tenancy/pay-correction group:
  engine/api fix session.
- Helpdesk module cannot use the shared PageHead without a
  DemoProvider in its own unit tests; the helpdesk session moved its
  screens to a shape that passes the ratchet.
- Seeded insights rule and view names are English only (insights-deep).
- Arabic text authored by Claude across these branches still needs native
  review.
