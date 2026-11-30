# Finance core (task 21, LEDGER 24dm): verification, 30 Nov 2026

Branch claude/build-finance-core. One new module `books`, all of it in
apps/web/src/books/** and packages/engine/src/books/** (own folders; it can
be deleted whole). Statements are "prepared from the ledger". No claim that
any authority, bank or provider accepts anything. Finance (ledger, payables)
never imports it: the only link is a posting port in ledger/sources.ts.

## What was built, route by route (HR, GM and finance seats; IT outside)
| Item | Route | Folder |
|---|---|---|
| FIN-006 statements: trial balance, income statement, balance sheet, cash flow (indirect, checked to the cash accounts), comparative = month before, account statement, supplier statement, CSV, Excel, PDF, print | #/books/statements[/income/balance/cash], /account/<code>, /supplier/<id> | statements |
| FIN-008 integrity check: unbalanced journals, series gaps and duplicates, orphan lines, orphan reversals, period-lock breaches, trial out, empty journals; run now; schedule setting with a due note (browser demo: no background worker, said on the page); history | #/books/integrity | integrity |
| FIN-009 month-end close: ordered checklist with owners, soft close then close through the ledger's own period request (second person signs on Periods), reopen with reason, computed opening-balance carry (no journal) | #/books/close[/<period>] | close |
| FIN-024 recurring journals (manual journals with sign-off already existed): templates, due runs once per period, each run is a ledger j-prepare that waits for a second person, closed month refuses, pause/resume/end; financial statements are in statements | #/books/recurring[/new] | recurring |
| FIN-007 e-invoice import: strict XML reader to a payables bill draft, supplier match by TRN, duplicate check, findings in plain words, totals tie-out, demo files; AED only (foreign currency points to payables extras) | #/books/import | einvoice |
| FIN-025 payables extras: foreign-currency bills with rate and working, realised exchange difference, credit notes (second person), payment file per bank layout behind a port with a labelled Demo layout | #/books/payables[/credit/files] | payx |

Every page: explain drawers, audit entries (never an amount), Hide amounts
masks (including exports), en and ar words with parity tests, shared
templates, no dead clicks. Rules and arithmetic are in
packages/engine/src/books/*.ts (bigint fils).

## Tests
- Engine: 73 tests (tests/books-*.test.ts). Web unit: books-* tests plus
  kernel-registry, leak-routes; whole suite 288 files, 3141 passed.
- `pnpm lines` clean; `pnpm -r typecheck` clean.
- e2e/books.spec.ts (in the `ledger` shard): every page opens, Hide amounts
  leaves no figure, IT outside; passes on desktop and phone (preview on
  port 4501). leak-scan hr and gm, hidden and after-action: pass.
  golden-text: only INSERTIONS (1518 lines, 0 removed): the six new areas in
  the Reports panel and the new pages in the walk; no existing line or
  figure changed. Goldens regenerated (GOLDEN_WRITE=1).
- `pnpm e2e:shard verify` exits 1 on the branch base as well (duplicate
  session-reminder entries in two shards); not caused by this task.

## Headline figures
Unchanged (the golden diff contains no removed or altered line). The books
log is empty in the default story, so nothing posts: the trial balance is
exactly what it was.

## Registrations to remove (removal kit)
- apps/web/src/books/ and packages/engine/src/books/ (whole folders);
  packages/engine/src/index.ts: `export * from "./books";`
- apps/web/src/ledger/sources.ts: the `addPostingHook` port (harmless to
  keep; the books module registers its payx postings there).
- apps/web/src/nav/seats.ts: six `books.*` area ids in finance_officer and
  accountant.
- apps/web/tests/unit/kernel-registry.test.ts: BOOKS_AREAS, section
  "books", reducer "books-log", state keys booksLog/nextBooks, slices count.
- apps/web/scripts/e2e-shards.mjs: "books" in the ledger shard; e2e/books.spec.ts.
- apps/web/e2e/leak-routes.d/books.json and the three leak-routes.t/*.json
  lines; golden files (regenerate after removal).
- tests/unit/books-*.test.ts(x), packages/engine/tests/books-*.test.ts.

## What remains / decisions
- Posting dated in a closed period from payx is not refused by its own rule
  (it cannot see periods): the FX and credit-note journals post through the
  ledger's hook and the integrity check reports a lock breach. Tighten when
  Finance A merges (derive.ts owns placement).
- Credit notes are not netted in the existing payables batch totals; the
  files tab warns. Foreign payments credit cash directly (no statement match).
- Finance B's bank layout registry does not exist yet: register it with
  payxAddLayoutSource when it does.
- Months closed before the demo began have no close date, so lock breaches
  are not tested for them.
- Arabic is Claude-authored, marked for native review.
- blank-pages: books routes pass; two empty-by-design lists (recurring, accountant payables) are in e2e/blank-allow.ts. The 50 other failures there (e.g. #/absence/person/emp-017) are on the base branch, not this task. no-dead-clicks not run.
- Master-feature status notes: FIN-006, FIN-007, FIN-008, FIN-009, FIN-024,
  FIN-025: built (demo, browser store); backend arithmetic in the engine; the
  existing API ledger (integrity, month-end, manual) is reused, no new
  endpoint added.
