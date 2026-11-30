# Removal kit: the Finance group (scripts/removal/finance.json)

Run on a COPY: `node scripts/remove-module.mjs finance --root <copy>`.
Checked on a copy of edd6964d. `finance,payroll` together runs strict.

## What goes
- Web: ledger (but claims.ts stays), payables, recon, setup/erp, gexport,
  books, einvoice, bankchan, bankfeed, taxreturns, accountant,
  connectors, assets, budgets, desk/ctflags, with specs, leak-route and
  shard files and unit tests.
- Backend: api ledger, payables and their routes; engine vat, books,
  bankfeed and the ledger folder; contract ledger, payables, month-end,
  expense posting schemas, routes, errors, examples, registry.
- Edits cut every caller: pay chain (finance steps cannot be signed),
  pay-runs, other pay, file life, staff origination, expense claim
  posting, deps, expense-app, frozen test lists.

## Kept on purpose
- engine/src/ledger: accrual, gratuity-accrual, gratuity-liability,
  expense-map, journal, money, rules (gratuity report, loan limit and
  expense categories read them). Web gratacc stays, minus its posting.
- Migrations (one ordered chain): finance tables stay, unused.
- contract ledger-grants and ledger-payables; demo-data recon.

## BLOCKERS (web does not compile without Finance)
1. pro/money.ts, handoff.ts, MoneyPanel.tsx and demo/pro-state.ts read
   the payables slice (PRO quotations are handed to supplier payables).
   Refactor: move that money half into a `pro-finance` module.
2. payrun/flow DemoChannel.tsx and demo.ts import bankchan/match.ts and
   StatusTable.tsx, which read payables bills and the engine bill code.
   Refactor: move the salary-file half of bankchan/match into payrun.
Also: monitor, messaging-channel and setup/privacy used ledger/bits
Page; the kit inlines a plain Page (move it to ui/ in master).

## Not run
Playwright; *.integration tests. Failing at HEAD, not from this group:
engine purity and proration, contract recent-mfa and examples, api
tenancy, delete-grants, conformance, second-step reviewed list.
