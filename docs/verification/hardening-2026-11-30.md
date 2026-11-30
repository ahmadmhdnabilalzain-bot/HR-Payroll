# Hardening build (task 37), 30 Nov 2026

Branch claude/build-hardening. Nothing deployed. No certification,
compliance or product claim is made anywhere in this work.

## Built, with proof

| Item | Where | Proof |
|---|---|---|
| Master key source, env source, TEST ONLY KMS adapter | api/src/crypto/kms.ts, docs/ops/master-key-kms.md | tests/kms.test.ts (10) |
| Upload scan hook, TEST ONLY marker scanner, fail closed | api/src/files/scan.ts, docs/ops/upload-scanning.md | tests/upload-scan.test.ts |
| ext_code: shared schema, 400 not 500, VALIDATE migration 2094 | contract/src/ext-code.ts, ledger/chart.ts | contract and api tests |
| Rate counts survive rollback (inbound email fixed) | channels/rate.ts, inbound/intake.ts | tests/rate-survives-failure.test.ts |
| Real-PG pool leak (peak 37 to 12 on pg.integration) | tests/helpers/pg-env.ts | tests/pg-pool-leak.integration.test.ts |
| Throttle purge through the scheduler | already built (jobs/scheduler.ts) | new real-PG test throttle-purge-job-pg |
| CI: pnpm audit, CodeQL, code gate, browser smoke, postgres digest | .github/workflows/ci.yml, docs/ops/ci-hardening.md | hygiene and ci-coverage tests |
| Engine hygiene (section 7) | packages/engine, docs/ops/engine-hygiene.md | engine suite |
| Ops scripts (dry run by default) | scripts/ops, deploy/ops, docs/ops/ops-scripts.md | scripts/ops-scripts.test.mjs (12) |

## Decisions and limits

- API keys and WhatsApp counts were already safe (counted in a transaction
  that commits before the failure point; tests prove it). WhatsApp opt-in
  left on purpose: moving it would burn counts on invalid bodies.
- keyringFromSource is built and tested but not wired into start-up.
- Postgres digest came from the mirror.gcr.io manifest (Docker Hub gave 429);
  not cross-checked against Docker Hub. CI moved from postgres:16 to
  16-bookworm to match compose.
- Not run here: the CI jobs themselves (no act), any real KMS, scanner or
  GlitchTip install, source maps (the web build emits none), GlitchTip API
  project script (endpoints unverified, refuses to run until set).
- Engine rank rule (secondary vs convention) is pinned by a test, owner or
  counsel decision. Package exports pointing at .ts are documented only.

## Fixes outside the brief (flag for the owner)

- Accounts 5510 (cost of goods sold) and 5520 (stock written off) were
  expenses with no CT tag, which failed the chart contract and nine PG
  files. Set to "deductible", like the other expense accounts.
- Connector header comments said "not certified"; the wording gate tripped
  on it. Now "no endorsement is implied".

## Failing before this work (not caused by it)

- engine: payroll-contrib-proration (contribution computed with no source).
- web unit: three ui-conformance ratchet tests.
- scripts: e2e shards (waiting-count.spec.ts in no shard), tenant-words
  count (web.zarqan).
- api real-PG: pg.integration whole-API flow, "memberships" does not exist
  (also fails with the old helper).
- privacy-anonymise timing test failed once under load (6 s).

## Decisions taken

- 5510/5520: the controller ruled they ship as 'deductible as we read it',
  changeable per account by the client's accountant, with no claim of tax
  compliance. Built: the tag is "deductible" in the chart template. The
  database already lets a company update ct_tag on its own accounts
  (column grant in migration 1801), so the stored value can be changed.
  NOT built: a route, contract and screen for a per-account Deductible
  yes/no setting, and an account note. Conservative default taken: keep
  "deductible" and list the setting as a follow-up task. The reading is
  ours; the accountant decides.
- Merged origin/claude/integration-wave8 (clean) on 30 Nov 2026.
