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

## Web couplings (fixed in master, no kit edit needed)
- PRO desk: the money half (hand-off, bill, payment, bank statement)
  is apps/web/src/pro/payables/ and reaches the desk through
  pro/payport.ts. Deleted with Finance, the port says "no payables":
  no hand-off or payment step or close gap, HR and the General manager
  accept as Finance.
- Pay run Demo channel: the salary-file loop, match and status table
  are payrun/flow/channel.ts, StatusTable.tsx and channel-words.ts; the
  supplier half (batchSent) stays in bankchan/match.ts.
- Page is ui/Page.tsx (ledger/bits re-exports it), the shared page css
  is ui/panel.module.css, the run month is demo/run.ts.

## Checked on a copy (finance closes over inventory, procurement, sales)
Strict run, `pnpm lines`, `pnpm -r typecheck`, shard verify and the web
unit suite: only the master failures (i18n ar-files-flagged,
ui-conformance x3) plus `leak-routes.test.ts` x4, which belong to the
commercial kits: 60 files of e2e/leak-routes.d keep the sales_manager
and sales_rep seat keys, and e2e/leak-routes.t keep crm, sales, stock
and purchase routes. The catalogue's stock entries are cut here too, so
the JSON tail stays valid whichever group cuts last.

## Not run
Playwright; *.integration tests. Failing at HEAD, not from this group:
engine purity and proration, contract recent-mfa and examples, api
tenancy, delete-grants, conformance, second-step reviewed list.
