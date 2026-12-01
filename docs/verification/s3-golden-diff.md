# S3 golden diff (hr and gm)

Golden text is grouped by route (`## <route>`), each route's lines sorted and
de-duplicated. Compared here: the **baseline** (base 04efb9f3, regenerated in
its own worktree) against the **branch** (ceeaeb29 plus the review commit
06be2a57; regenerated into scratch). The golden files in the repository are
**not edited** here. The controller regenerates them.

## 1. Branch against baseline: pages that change

Only these routes change, in both hr and gm. Every other route (547 for hr,
541 for gm) is identical to the baseline.

| Route | hr removed / added | gm removed / added | Why |
|---|---|---|---|
| `#/books/integrity` | 1 / 1 | 1 / 1 | "19 journals checked" becomes "36 journals checked": 17 register journals |
| `#/books/statements` | 20 / 21 | 20 / 21 | trial and statement figures move (4010, 1310, 2310, the opening totals); "July 2026" is a new period label (register) |
| `#/budgets/actual` | 2 / 2 | 2 / 2 | 4010 budget now covers the register's month: variance 960.00 becomes 16,040.00 (17,000.00 less the 960.00 actual) |
| `#/budgets/plan` | 2 / 2 | 2 / 2 | 4010 budget total: 12,297,100.00 becomes 22,584,300.00 (register month plus 17,000.00 each month) |
| `#/ledger/export` | 4 / 4 | 4 / 4 | journal count 12 becomes 22, 5 becomes 9 (the register journals and their lines), export total 29,865.00 becomes 2,726,305.00 |
| `#/ledger/journals` | 1 / 40 | 1 / 40 | journal count 19 becomes 36; 17 new `SR-` journals listed (one per register row), with their totals |
| `#/ledger/trial` | 20 / 20 | 20 / 20 | trial balance: 4010, 1310, 2310 and the totals move (table 2 below) |
| `#/sales/aging` | 2 / 17 | 2 / 17 | the register's line "Sales register (fee income, no customer)" (total 10,655,560.00) and the aged total 1310 10,687,935.00 (was 32,375.00) |
| `#/taxreturns/vat` | 6 / 14 | 6 / 14 | box 1 (AZ 4,404,200.00; a new Dubai line for the register's credit note and rows), box 4 (363,000.00 was 3,000.00), box 12 (output VAT 277,220.00 for the quarter, the 2310 figure) |

No other page changed. In particular: no Home, Pay, People, Reports or Setup
route changes, so the "2 stop pay and 6 to check" and the HR "Waiting for a
decision" 4 lines are unchanged.

## 2. Removed lines and their status

Every removed line on a changed page is either a moved figure (table 2) or a
count that moved with the journals.

- Moved figures: 2,500.00; 2,850.00; 283,415.00; 30,475.00; 32,375.00; 350.00;
  53,000.00; 60,000.00; 62,850.00; 7,000.00 (trial and statements, with the
  `AED ` form); 29,865.00 (export total); 960.00 and `+AED 960.00` (budget
  variance); 12,297,100.00 (budget plan); 3,000.00 and 50,000.00 (VAT boxes 4
  and 1).
- Counts: "19 journals checked" and "19" (journal count, integrity and
  journals); "12" and "5" (export counts).
- Unexplained removals: **none.**

## 3. Table 2: the figures that move

| Figure | Baseline | Branch | Where |
|---|---|---|---|
| 4010 Sales (trial, statements) | 53,000.00 | 10,340,200.00 | trial, statements |
| 4010 Sales, opening plus register rows (trial, lines above) | 53,000.00 | 10,351,200.00 and 11,000.00 | trial |
| 1310 Trade receivables | 32,375.00 | 10,687,935.00 | trial, statements, aged |
| 2310 Output VAT | 2,500.00 | 370,860.00 (whole ledger); 277,220.00 (Q3, box 12) | trial, VAT |
| VAT box 1 AZ | 50,000.00 | 4,404,200.00 | VAT |
| VAT box 4 | 3,000.00 | 363,000.00 | VAT |
| Budget 4010 plan | 12,297,100.00 | 22,584,300.00 | budgets plan |
| Budget 4010 variance (October) | 960.00 | 16,040.00 | budgets actual |

## 4. Routes not related to this change

None changed on the branch against the baseline. Two routes differ between the
**committed** golden files and the baseline, so they differ between the
committed files and the branch too. They are pre-existing drift, not caused
by S3:

- `#/books/recurring`: the committed text reads "No recurring journal yet.";
  the baseline (and branch) read "Runs so far: 0" and the recurring amounts.
- `#/desk/building`: the committed text shows "Why this figure" lines; the
  baseline and branch show the energy figures in kWh (the handover's known
  kWh item).

The controller regenerates the committed files, which takes both drifts;
neither is a change from this branch.

## 5. Re-run

- Baseline: `GOLDEN_WRITE=1 GOLDEN_DIR=<scratch> node scripts/e2e-shard.mjs golden`
  in the worktree at 04efb9f3 (its own install and build).
- Branch: same command at ceeaeb29 plus 06be2a57.
- The comparison script groups by `## ` headings and compares each route's
  sorted, de-duplicated lines.
