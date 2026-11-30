# build-finance-a: sales, stock, fixed assets, budgets (30 Nov 2026)

Branch claude/build-finance-a. Four modules under apps/web/src, each a
kernel module (module.ts manifest, areas, words en and ar, audit, notes
and tasks where a person waits), all posting only through
ledger/books.ts (series SI, IM, FA). Budgets post nothing. Seeds post
nothing, so the headline figures are unchanged (net 933,730.94; gross
938,680.94; file 908,430.94 with 25,300.00 held; HR waiting 4).

## Routes (Finance, under Reports)
- Sales: #/sales (overview), customers (new, id, edit, statement),
  quotes (new, id, edit), invoices (new, id, edit), receipts (new, id,
  statement check), aging.
- Stock: #/stock, items (new, id, edit), movements (new), low, valuation.
- Assets: #/assets register, categories, run, report (asset pages, a
  disposal form, the depreciation schedule).
- Budgets: #/budgets, plan (id), actual (cost centre, reason), approval.

## What each does
- Sales: customers with terms and TRN; quotes to a draft invoice once;
  an invoice has no number until a second person signs it off (gapless
  INV series, take-back only of the latest); VAT from the engine's rule
  pack at the date with the rule source shown, rounded once per
  document; credit note on void; receipts split over open invoices (never
  more than owed); statement check matches amount and reference; aged
  receivables with a PDF; invoice and customer statement PDFs.
- Stock: items, units, in/out/adjust with counter-movement void;
  weighted average cost shown; low-stock list with notes and tasks;
  valuation bridged to ledger 1320 (opening stock is the stated gap).
- Assets: register, categories, straight-line schedule, monthly run
  posting one journal, disposal, register report.
- Budgets: per cost centre, account and month; draft, send, a different
  person signs off; budget against actual from the ledger with variance
  reasons; the hiring budget is untouched.
- Every action writes one audit line without amounts or TRNs; the period
  lock (ledger periods) applies to every date; Hide amounts masks every
  figure and the IT seat sees nothing.

## Tests
- Unit: tests/unit/{sales,stock,assets,budgets}-{rules,reflect,render}
  (rules: refusals in words, numbering, VAT, aging, take-backs;
  reflect: journals once, trial balance balances, books equal reports,
  headline and counts unchanged, audit, notes; render: every page, Hide
  amounts, seats). kernel-registry and module-state list all four.
- E2E: e2e/{sales,stock,assets,budgets}.spec.ts in the payables shard,
  desktop walks plus phone page sweeps (a phone cannot switch seats or
  press Hide amounts, which live in the top bar and role menu).
- Leak-route lists regenerated (LEAK_ROUTES_WRITE=1).

## Fixed on the combined tree
Test typing (MoveAction/StockAction), render tests now await the lazy
ledger chunk inside act, a seed cheque reference that read as a figure
(now "CHQ-004417"), a stock-rules date case, the budgets audit check
(searches the audit page as the GM; the IT seat cannot read pay lines).

## Remains
- Arabic wording is machine-authored, not native reviewed (marked).
- No e-invoicing claim (out of scope by the brief).
- Golden text unchanged; not regenerated.

## Registrations to remove (outside the four module folders)
- apps/web/src/ledger/books.ts: the asset, sales and stock postings
  imports (the only link from the ledger; budgets post nothing).
- apps/web/src/shell/records.ts: the salesRecords import (palette rows).
- apps/web/src/nav/seats.ts: the stock, assets, budgets and sales area
  ids in the finance seat grants.
- apps/web/src/ledger/accounts.ts and packages/api accounts.json: the
  chart accounts 1230, 1235, 1310, 1320, 4010, 5510, 5520.
- Tests: kernel-registry and module-state lists, drift test, and the
  e2e shard entry (payables shard), leak-routes.d/*.json.
No other file outside the four folders imports them (checked by grep).
