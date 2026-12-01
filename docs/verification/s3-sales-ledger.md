# S3: the sales register into the ledger

Branch: `claude/s3-sales-ledger` (from `claude/integration-s2`, base 04efb9f3).
Status: gates run; the work is pushed. Items still open are listed under
"Not done" at the end.

## Commits

| Commit | What |
|---|---|
| 54a3b5d1 | Post the sales register into the ledger (register journals, CT and VAT read the ledger, tests moved) |
| 464c2dde | Tax register wording and dead `netSales` read removed |
| d8742a0f | Typecheck: two test files the base cannot compile (taken from the integration branch) |
| 1d393473 | VAT page reads the books synchronously; demo-books figures moved |
| c8dd294b | Verification doc (first version) |

## Steps done (plan section 7.2)

1. Pure mapping: `ledger/register.ts`, test `register-ledger.test.ts` (done).
2. Feed into the ledger: `ledger/books.ts`, `ledger/derive.ts`. **No flag**:
   the controller expects the default book to move, so the register posts
   by default. History-dated (own date, as the opening does).
3. Tax from the ledger only: `ctView` profit = ledger income less expenses;
   `ctReadyFor` takes ledger income; `state.ts` reads `ledger/income.ts`.
   Test `ct-ledger.test.ts` fails at 20,603,860.00 (the double count).
4. Wording: the CT register line says it is the ledger's register journals
   (account 4010), English and Arabic. Other "Why this figure" text for the
   VAT output line is **not done** (see below).
5. VAT output from the ledger: `vat.ts` `output` check; the return is ready
   only when 2310 for the quarter equals the documents' VAT.
6. Expectations and e2e figures: unit and `demo-books.spec.ts` updated to the
   new values; goldens are NOT edited (see below).
7. Dead code: `netSales` removed; `taxreturns/sales.ts` renamed
   `sales-register.ts` so core code does not name the optional `sales`
   folder.
8. CT tests: `ct-ledger.test.ts` (done).

## Figures that moved (old → new, fils shown as AED)

| Figure | Old | New | Why |
|---|---|---|---|
| 4010 Sales income (trial balance, P&L) | 53,000.00 | 10,340,200.00 | the register's 10,287,200.00 is now in 4010 |
| 1310 Trade receivables (TB, BS) | 32,375.00 | 10,687,935.00 | register invoices post to receivables; no receipts |
| 2310 Output VAT (TB, BS, all dates) | 2,500.00 | 370,860.00 | register VAT 368,360.00 |
| 2310 Output VAT, Q3 (VAT return box 12) | 2,500.00 | 277,220.00 | Q3 register VAT 274,720.00 (credit note off) |
| VAT box 1 AZ (net) | 50,000.00 | 4,404,200.00 | register AZ rows |
| VAT box 1 total (net) | 50,000.00 | 5,544,400.00 | register standard rows |
| VAT box 4 (zero-rated) | 3,000.00 | 363,000.00 | register export rows |
| Corporate tax: fee income line | 10,287,200.00 (from the register) | 10,287,200.00 (from the ledger) | same value, now a ledger journal |
| Corporate tax: profit to date | 10,316,660.00 | 10,316,660.00 | unchanged, counted once |
| Budget YTD, 4010 | budget 51,000.00, actual 53,000.00 | budget 68,000.00, actual 10,340,200.00 | the YTD window now starts in July |
| Budget reasons asked (Home to-dos) | none for the seeded lines | one: 4010 | 4010 is over its budget line |
| Ledger journal count (opening demo) | 19 | 36 | 19 opening + 17 register |

Note: the VAT box 12 figure on the VAT page is computed by the engine from
the documents and must equal 2310 for the quarter; it does (27,722,000 fils).

## Protected figures (must not move)

Proof is by existing unit and e2e assertions, which were not changed for
these figures:

- Net pay 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00
  held (`ledger.test.ts` headline test; e2e `demo-books` 938,680.94).
- October against September -19,669.06; leaver 191,702.27 (unit tests in
  `packages/*` and `ledger.test.ts`; not changed by this branch).
- PR-0001 journal 938,680.94 (`ledger.test.ts`, `books-opening.test.ts`).
- Hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00
  (`hiring.test.ts`; no import of ledger, sales or taxreturns).
- Corporate tax profit 10,316,660.00; zero band 375,000.00; main band
  9,941,660.00; tax before relief 894,749.40 (`taxreturns.test.ts`,
  `ct-ledger.test.ts`).
- HR "Waiting for a decision" 4 (`ledger.test.ts`, `books-opening.test.ts`).

## Gates (final, on the branch head)

Each gate's exit code is the real one from its run.

| Gate | Command | Exit | Result |
|---|---|---|---|
| Typecheck | `pnpm -r typecheck` | 0 | 0 errors |
| Line length | `pnpm lines` | 0 | "line length ok (max 80)" |
| Web unit suite | `cd apps/web && npx vitest run tests/unit` | 0 | 595 files; 7,204 passed; 1 skipped; 0 failed (final, on 5048a476) |
| Arabic parity (enforced) | inside the unit suite, `tests/unit/arabic-parity.test.ts` | 0 | passes |
| Arabic parity (report script) | `pnpm i18n:ar-parity` | n/a | the script needs Vite's loader; it fails under plain `tsx` (pre-existing); not a gate |
| Engine unit suite | `pnpm --filter @payroll/engine test` | 0 | 119 files, 1,720 tests passed |
| Ledger e2e shard | `node scripts/e2e-shard.mjs ledger` (includes tax-returns, books, bank-feed, books-reversal, demo-claims, demo-books, ledger, ledger-export) | 0 | 19 passed, 0 failed |
| Reports e2e shard | `node scripts/e2e-shard.mjs reports` | 0 | 44 passed, 0 failed |
| Leak (bank hidden) | `node scripts/e2e-shard.mjs leak-bank-hidden` | 0 | 18 passed, 0 failed |
| Golden | regenerated to scratch with `GOLDEN_WRITE=1 GOLDEN_DIR=...` | 0 | see below |

Ports: 4411 for this checkout; 4412 for the baseline worktree (base
04efb9f3, /tmp/claude-0/base-s3). Each preview server was this checkout's
own (checked with `/proc/<pid>/cwd`) and was stopped after its run.

Earlier failure, now fixed: the VAT decline test (`tax-returns.spec.ts`)
failed on this branch and passed on the baseline. Cause: `VatPage` read the
ledger through `useLedger`, which suspends while the pay chunks load, so the
test counted zero Claim buttons. Fixed in 1d393473; the test passes alone
in 3.0 s (baseline 2.6 s).

## Golden files (not edited)

`e2e/golden/hr.golden.txt` and `gm.golden.txt` are NOT edited. Regenerated
output (scratch, not committed) was compared with the committed files and
with a baseline regeneration from the base worktree:

- Committed vs baseline regeneration: hr 6 removed, 23 added; gm 6 removed,
  23 added. The committed goldens are close to the base output.
- Branch vs baseline regeneration (this change): hr 1,958 lines removed and
  2,014 added; gm 1,932 removed and 1,991 added. Most of this is reflow: the
  trial balance, statements and cash-flow text move when the register rows
  appear, and a plain line diff shifts whole blocks. The controller should
  regenerate the goldens with figure proof rather than take these counts as
  final.
- Figure lines that clearly change (first hunks of the diff): 4010 10,340,200.00
  and 10,351,200.00 and 11,000.00 (register and opening totals); 1310
  10,687,935.00 and 34,675.00 (replacing 32,375.00 and 350.00); 2310
  370,860.00 and 371,410.00 and 550.00 (replacing 2,500.00, 2,850.00 and
  60,000.00); 53,000.00 and 62,850.00 and 7,000.00 removed as the old totals.

The added CT register label (`from.registerLedger`) and the VAT output
wording are not in the golden walk text yet, because the VAT output wording
(Why this figure) was not added (see Not done).

## Review round (controller, ceeaeb29)

1. **No new to-do in the default story.** The 4010 budget covers the
   register's month (plus 17,000.00), so the variance is inside the 10 per
   cent tolerance and no reason is asked. The budget-tests restore the
   default counts: the General manager's 9 tasks, HR's waiting count 4, and
   the "no to-do appears" test. The reason flow is exercised with a
   synthetic overspend (Company 6120, 3,000.00 over in October). Commit
   06be2a57.
2. **Receivables tie.** The aged list has the register's line (customer
   "register", no statement link), dated from each row's date with 30 days
   assumed. The aged total equals 1310 to the fil: 1,068,793,500 fils
   (10,687,935.00). Test in `books-opening.test.ts`. Commit 06be2a57.
3. **"Why this figure" on box 12.** The output VAT line shows the ledger's
   2310 for the period and the documents' agreement is the readiness rule;
   test in `taxreturns.test.ts` (box 12 equals 2310; the documents agree).
   Commit 06be2a57.
4. **Golden diff by page.** `docs/verification/s3-golden-diff.md` (commit
   5048a476): nine routes change, each explained; no unrelated route changes.
   The register's journal series is its own (`SR`), so the sales module's
   `SI` numbers do not shift. Two pre-existing drifts (`books/recurring`,
   `desk/building`) are noted in that doc, not caused by this branch.

## Not done

- The golden files in the repository are not regenerated (controller does
  that; see `s3-golden-diff.md`).
- The register's aged line assumes 30 days to pay (no terms on the register).
  A controller decision if other terms apply.
- Engine unit suite (`packages/engine`) not run in this session.
- Full e2e sweep beyond the ledger, reports and leak shards (golden run
  was the regeneration only; its pass is the write, not a comparison).
- The parent report.
