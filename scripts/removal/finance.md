# Removal kit: the Finance group (scripts/removal/finance.json)

Run on a COPY: `node scripts/remove-module.mjs finance --root <copy>`.

## What goes
- Web modules ledger, payables, recon, setup/erp (ERP connect and the
  Teams card page that lives in it) and gexport (journal export, the
  Accounting page), with their demo data, nav area files, e2e specs,
  leak-route files and unit tests.
- Edits (data): claim account cards, pay-run Recon area, pay step
  ledger and statement cards, reports blurbs, command palette records,
  Setup ERP route, home reconciliation tile, nav seat and phone area
  ids, e2e shards, golden and leak-routes.t entries.
- The run close no longer waits for the books or a statement match
  (closeCtx answers paid and matched): payroll posts nothing.
- Deleted as master-only snapshots: kernel-registry.test.ts and
  e2e/pay-chain.spec.ts (its walk goes through the books and recon).

## Kept on purpose
otherpay (payroll rectifications; leaveadv shares its css) loses only
its ledger feed (events.ts), and two imports are replaced by constants.
pay/Ledger.tsx is deductions and off-cycle pay, not the ledger.

## Not removed: the backend
packages/api/src/{ledger,payables} and the contract routes stay: the
payroll chain (payroll/chain.ts, pay-runs.ts), deps.ts and expense-app.ts
import them (finance grant holders, posting queue). Smallest master
refactor: a ports file the payroll code calls, with a no-op default.

## Engine notes
pruneBroken also deletes tests whose string fixtures contain
`from "../x"` (module-boundary, tenant-say, packages/api purity tests,
packages/tenant tooling.test). Match only real import lines.
Pre-existing failures in master, not from this group: lines:test
(tenant-words baseline, waiting-count spec not in a shard) and
e2e:shard verify (same spec, session-reminder in two shards).
