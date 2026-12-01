# S3: the sales register into the ledger

Branch: `claude/s3-sales-ledger` (from `claude/integration-s2`, base 04efb9f3).
Status: **in progress.** Commits and gates are listed below; anything not
yet run is marked PENDING.

## Commits

| Commit | What |
|---|---|
| 54a3b5d1 | Post the sales register into the ledger (register journals, CT and VAT read the ledger, tests moved) |
| 464c2dde | Tax register wording and dead `netSales` read removed |
| d8742a0f | Typecheck: two test files the base cannot compile (taken from the integration branch) |
| 1d393473 | VAT page reads the books synchronously; demo-books figures moved |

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

## Counts

- Unit suite (full, `apps/web`, `npx vitest run tests/unit`, last full run
  before the VAT-page commit): **595 files passed; 7,203 tests passed,
  1 skipped, 0 failed.** The run after the VAT-page commit is PENDING.
- Typecheck `pnpm -r typecheck`: exit 0, 0 errors (after commit d8742a0f).
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- `pnpm i18n:ar-parity`: the script needs Vite's module loader and fails
  under plain `tsx` (pre-existing); the enforced check
  `tests/unit/arabic-parity.test.ts` passes in the unit suite.

## E2E gates

- `ledger` shard (includes `tax-returns`, `books`, `bank-feed`,
  `books-reversal`, `demo-claims`, `demo-books`): the VAT decline test
  failed on the branch (sign-off never reached) and passed on the baseline
  worktree; the cause was `VatPage` suspending on `useLedger`, fixed in
  1d393473, and the test passes alone (3.0 s). A full `ledger` shard rerun
  is PENDING.
- `reports` shard: running; PENDING.
- `leak-bank-hidden`: PENDING.
- Ports: 4411 for this checkout, 4412 used for a baseline worktree at
  /tmp/claude-0/base-s3 (base 04efb9f3). Both preview servers stopped at
  their runs' end; checked with `/proc/<pid>/cwd`.

## Golden files (not edited)

- `apps/web/e2e/golden/hr.golden.txt` and `gm.golden.txt`: **not
  regenerated.** Removed and added lines are to be listed from a run with
  `GOLDEN_DIR=<scratch> GOLDEN_WRITE=1` after the shards pass. PENDING.
- Known golden text that moves: CT register line label and input text
  (`from.registerLedger`), trial balance and statements (1310, 4010, 2310),
  VAT boxes 1, 4 and 12, budget line for 4010, and one Home to-do.

## Not done

- "Why this figure" text for the VAT output line (box 12). The CT line is
  done.
- Golden line lists (see above).
- Aged receivables (Sales module) do not show register rows: 1310 no longer
  ties to the aged total. This needs a controller decision (the register
  has no customers). Known gap.
- Budget: the new reason to-do for 4010 is a visible change in the default
  story and needs a controller decision.
- Engine tests, full e2e sweep beyond the three shards, and the parent
  report.
