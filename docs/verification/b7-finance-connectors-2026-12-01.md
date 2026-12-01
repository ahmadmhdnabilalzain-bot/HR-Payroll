# B7 finance connectors, verification, 1 Dec 2026

Branch `claude/b7-finance-connectors`. Partial build. No screens, routes,
Setup switches or e2e specs are wired yet. Nothing is deployed.

## Built (pure logic, unit tested, no UI)

### 1. Accounting connectors (`apps/web/src/connectors`)
- Existing module kept: registry of eight demo mappers (generic labels
  "Accounting package A-D" and "ERP system A-D"), chart mapping, Demo run,
  run log, error log. Not deleted.
- Added: `direction` field on every connector (all "both"); `journalIds`
  and `retryOf` on run records; `sentKey`, `sentKeys`, `isSent`; refusal
  reason "already-sent"; action `conn-retry` (a failed run may be retried,
  a retry of a sent run is refused); `reconcile.ts` counts sent and
  not-sent journals and flags any sent twice.
- Gaps still open: the six-mapper target in the brief (we have eight);
  refusals write no log event; retry applies in practice only to party
  checks, since failed journal runs are never logged; no supplier or
  customer import into the books (read and check only); SHA-256 is logged,
  not embedded in the file; the engine's target names and some route ids
  carry vendor names (`#/setup/connectors/xero`), which the brief asks us
  to keep off screen.

### 2. Reports by SFTP (`apps/web/src/filedrop`, new)
- Destination validation (host must end `.demo.invalid`, absolute path,
  key reference only, never a secret), file naming with tokens, delivery
  log, inbox note on failure, demo server listing (delivered files only).
- Tests: `apps/web/tests/unit/filedrop.test.ts` (23 pass).

### 3. E-invoice exchange through the Demo provider (`apps/web/src/einvx`, new)
- Send (duplicates and not-ready refused), status (accepted for exchange,
  or rejected with reasons, deterministic by invoice number), receive
  incoming invoices as draft supplier bills, retry (never re-sends), an
  append-only message log, and a switch that is OFF by default and refuses
  everything while off.
- Tests: `apps/web/tests/unit/einvx.test.ts` (17 pass).

## Checks run
- `npx vitest run` on connectors-gaps, connectors-rules, connectors-words:
  49 of 49 pass. filedrop: 23 of 23. einvx: 17 of 17.
- `npx tsc --noEmit -p .` in apps/web: exit 0.
- `pnpm lines`: line length ok (max 80).

## Not run
- Full unit batch (`tests/unit`), e2e shards, golden walk, leak walk,
  Arabic parity baseline, and `e2e-shard verify`. None of these are
  affected by unwired code yet, but none has been run against this branch.

## Remains (in order)
1. Module manifests for `filedrop` and `einvx` (`module.ts`,
   `kernel.expect.ts`, `module.state.reviewed.ts` per the plumbing map).
2. Nav areas under the Setup/Connections group, with roles HR and GM,
   no IT seat; Setup switches stored per tab, default OFF.
3. Screens: destination list, delivery log, demo file server panel;
   exchange page with the Demo provider label and message log.
4. Arabic twins for every new string in `src/i18n/ar`, reviewed natively.
5. e2e specs with `e2e/shards.d` entries; `leak-routes.d` entries for any
   new route; `node scripts/e2e-shard.mjs verify`.
6. Golden: do not edit; list any added visible lines for the controller.
7. Full `tests/unit` run and the e2e shards, run one at a time.

## Notes from the readers (unverified claims to check)
- An e-invoicing reader reported `new Date(` in about 100 lines across
  `apps/web/src` outside `main.tsx`. Not verified here; the brief's rule
  is that no new code does this.
