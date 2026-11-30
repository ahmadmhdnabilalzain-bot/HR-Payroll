# Removal kit: the Finance group (scripts/removal/finance.json)

Run on a COPY: `node scripts/remove-module.mjs finance --root <copy>`.
Checked on a copy of 2b69074.

## What goes
- Web: ledger, payables, recon, setup/erp (ERP connect, and the Teams
  card page that lives in it), gexport, with demo data, nav area files,
  e2e specs, leak-route files and unit tests.
- Backend: packages/api/src/{ledger,payables}, their routes (ledger,
  ledger-reports, month-end, payables), engine/src/{ledger,vat},
  contract ledger-*, routes/errors/examples/registry-(ledger|month-end|
  payables) and modules/finance, plus their tests and test helpers.
- Edits (data) cut every caller: payroll/chain.ts (a finance step can
  no longer be signed), pay-runs.ts (no posting queue, no NOT_POSTED
  note), deps.ts, expense-app.ts, contract index/errors/routes lists,
  web pay step, home tiles, nav seats, e2e shards, frozen test lists
  (kernel-registry and its today-set fixture, recent-mfa, pg list).
- The pay-chain e2e walk keeps its payroll steps; its books and
  statement steps are cut. The run close no longer waits for them.
- Deleted whole (entirely about finance): pay-run-chain.test.ts,
  posting-event-lists.test.ts, engine expense-map test.

## Kept on purpose
- Migrations: one ordered chain; finance tables stay in the schema,
  unused. Their seed helpers stay so the tenancy tests still pass.
- contract ledger-grants.ts and ledger-payables.ts: approvals and the
  document reader use them. Approval chains still know finance grants.
- demo-data recon.ts, recon-match.ts, wpe-erp.ts: intel-pay uses them.
- otherpay (payroll rectifications): only its ledger feed goes.
- pay/Ledger.tsx is deductions and off-cycle pay, not the ledger.

## Not run
Playwright (e2e edits unverified); *.integration tests (need PostgreSQL).
Failing at HEAD, not from this group: lines:test tenant-words baseline;
shard verify (waiting-count, session-reminder).
